// SPDX-License-Identifier: Apache-2.0 OR MIT

import crypto from "node:crypto";
import {
  CryptoAsset,
  CryptographicAssetType,
  CycloneDxAlgorithmProperties,
  CycloneDxAssetType,
  CycloneDxCbom,
  CycloneDxComponent,
  CycloneDxCryptoFunction,
  CycloneDxCryptoProperties,
  CycloneDxMode,
  CycloneDxPrimitive,
} from "./types";
import { VERSION } from "./version";

export interface CycloneDxOptions {
  componentName?: string;
  componentVersion?: string;
  componentType?: string;
}

/** Scanner asset types that are not algorithms; the rest are. */
const ASSET_TYPES: Partial<Record<CryptographicAssetType, CycloneDxAssetType>> =
  {
    certificate: "certificate",
    protocol: "protocol",
    key: "related-crypto-material",
  };

/** The primitive for each scanner type, unless the algorithm sets one. */
const TYPE_PRIMITIVES: Record<string, CycloneDxPrimitive> = {
  kem: "kem",
  signature: "signature",
  hash: "hash",
  cipher: "block-cipher",
};

const ALGORITHM_PRIMITIVES: Record<string, CycloneDxPrimitive> = {
  RSA: "pke",
  X25519: "key-agree",
  ChaCha20: "ae",
  // DES, RC4 and Blowfish share one rule: a block or a stream cipher.
  Legacy: "unknown",
};

const FUNCTIONS: Partial<
  Record<CycloneDxPrimitive, CycloneDxCryptoFunction[]>
> = {
  kem: ["encapsulate", "decapsulate"],
  signature: ["sign", "verify"],
  hash: ["digest"],
  ae: ["encrypt", "decrypt"],
  "block-cipher": ["encrypt", "decrypt"],
  pke: ["encrypt", "decrypt"],
  "key-agree": ["keygen", "keyderive"],
};

const MODES = new Set<string>([
  "cbc",
  "ecb",
  "ccm",
  "gcm",
  "cfb",
  "ofb",
  "ctr",
]);

/**
 * NIST post-quantum security categories stated by FIPS 203 (ML-KEM) and
 * FIPS 204 (ML-DSA); the hybrid is at least its ML-KEM-768 half.
 */
const NIST_CATEGORIES: Record<string, number> = {
  "ML-KEM-512": 1,
  "ML-KEM-768": 3,
  "ML-KEM-1024": 5,
  "ML-DSA-44": 2,
  "ML-DSA-65": 3,
  "ML-DSA-87": 5,
  "X25519 + ML-KEM-768": 3,
};

function primitiveOf(asset: CryptoAsset): CycloneDxPrimitive {
  if (asset.mode === "GCM") return "ae";
  return (
    ALGORITHM_PRIMITIVES[asset.algorithm] ??
    TYPE_PRIMITIVES[asset.type] ??
    "unknown"
  );
}

/**
 * The category NIST defines for the asset; 0 when Shor's algorithm breaks
 * it; none when no category is known (no parameter set, or symmetric).
 */
function nistCategoryOf(asset: CryptoAsset): number | undefined {
  if (asset.name in NIST_CATEGORIES) return NIST_CATEGORIES[asset.name];
  return asset.resistanceLevel === "VULNERABLE_CRQC" ? 0 : undefined;
}

/** algorithmProperties with only the fields known for the asset. */
function algorithmPropertiesOf(
  asset: CryptoAsset,
): CycloneDxAlgorithmProperties {
  const primitive = primitiveOf(asset);
  const mode = asset.mode?.toLowerCase();
  const properties: CycloneDxAlgorithmProperties = { primitive };
  if (mode && MODES.has(mode)) properties.mode = mode as CycloneDxMode;
  if (FUNCTIONS[primitive]) properties.cryptoFunctions = FUNCTIONS[primitive];
  // A symmetric cipher's key size is its classical security in bits.
  if (asset.type === "cipher" && asset.keySize)
    properties.classicalSecurityLevel = asset.keySize;
  const category = nistCategoryOf(asset);
  if (category !== undefined) properties.nistQuantumSecurityLevel = category;
  return properties;
}

function cryptoPropertiesOf(asset: CryptoAsset): CycloneDxCryptoProperties {
  const assetType = ASSET_TYPES[asset.type];
  if (assetType) return { assetType };
  return {
    assetType: "algorithm",
    algorithmProperties: algorithmPropertiesOf(asset),
  };
}

/** The scanner's classification, which auditCbom reads back. */
export const RESISTANCE_PROPERTY = "crypto-cbom:resistance-level";

/**
 * Generates a CycloneDX 1.6 Cryptographic Bill of Materials (CBOM).
 */
export function generateCycloneDxCbom(
  assets: CryptoAsset[],
  options: CycloneDxOptions = {},
): CycloneDxCbom {
  const serialNumber = `urn:uuid:${crypto.randomUUID()}`;
  const timestamp = new Date().toISOString();

  const components: CycloneDxComponent[] = assets.map((asset) => ({
    type: "cryptographic-asset",
    name: asset.name,
    version: asset.standard,
    cryptoProperties: cryptoPropertiesOf(asset),
    properties: [{ name: RESISTANCE_PROPERTY, value: asset.resistanceLevel }],
  }));

  return {
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    serialNumber,
    version: 1,
    metadata: {
      timestamp,
      tools: [
        {
          vendor: "Sebastien Rousseau",
          name: "@sebastienrousseau/crypto-cbom",
          version: VERSION,
        },
      ],
      component: {
        name: options.componentName || "cryptographic-application",
        // CycloneDX 1.6 makes component.version optional: omit it rather
        // than invent a version for an application we did not analyse.
        ...(options.componentVersion
          ? { version: options.componentVersion }
          : {}),
        type: options.componentType || "application",
      },
    },
    components,
  };
}
