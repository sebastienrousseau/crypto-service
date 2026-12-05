// SPDX-License-Identifier: Apache-2.0 OR MIT

export type CryptographicAssetType =
  | "algorithm"
  | "cipher"
  | "signature"
  | "kem"
  | "hash"
  | "key"
  | "certificate"
  | "protocol";

export type QuantumResistanceLevel =
  | "QUANTUM_SAFE"
  | "TRANSITIONAL_HYBRID"
  | "VULNERABLE_CRQC"
  | "DEPRECATED_BROKEN";

export interface CryptoAsset {
  name: string;
  algorithm: string;
  type: CryptographicAssetType;
  keySize?: number | undefined;
  mode?: string | undefined;
  padding?: string | undefined;
  quantumResistant: boolean;
  resistanceLevel: QuantumResistanceLevel;
  standard?: string | undefined;
  file?: string | undefined;
  line?: number | undefined;
}

// CycloneDX 1.6 enumerations (bom-1.6.schema.json, cryptoProperties).
export type CycloneDxAssetType =
  "algorithm" | "certificate" | "protocol" | "related-crypto-material";

export type CycloneDxPrimitive =
  | "drbg"
  | "mac"
  | "block-cipher"
  | "stream-cipher"
  | "signature"
  | "hash"
  | "pke"
  | "xof"
  | "kdf"
  | "key-agree"
  | "kem"
  | "ae"
  | "combiner"
  | "other"
  | "unknown";

export type CycloneDxMode =
  "cbc" | "ecb" | "ccm" | "gcm" | "cfb" | "ofb" | "ctr" | "other" | "unknown";

export type CycloneDxCryptoFunction =
  | "generate"
  | "keygen"
  | "encrypt"
  | "decrypt"
  | "digest"
  | "tag"
  | "keyderive"
  | "sign"
  | "verify"
  | "encapsulate"
  | "decapsulate"
  | "other"
  | "unknown";

export interface CycloneDxAlgorithmProperties {
  primitive: CycloneDxPrimitive;
  parameterSetIdentifier?: string | undefined;
  curve?: string | undefined;
  mode?: CycloneDxMode | undefined;
  cryptoFunctions?: CycloneDxCryptoFunction[] | undefined;
  /** Classical security in bits. */
  classicalSecurityLevel?: number | undefined;
  /** NIST post-quantum security category, 0 (none met) to 6. */
  nistQuantumSecurityLevel?: number | undefined;
}

export interface CycloneDxCryptoProperties {
  assetType: CycloneDxAssetType;
  algorithmProperties?: CycloneDxAlgorithmProperties | undefined;
  oid?: string | undefined;
}

export interface CycloneDxProperty {
  name: string;
  value: string;
}

export interface CycloneDxComponent {
  type: "cryptographic-asset";
  name: string;
  version?: string | undefined;
  purl?: string | undefined;
  cryptoProperties?: CycloneDxCryptoProperties | undefined;
  properties?: CycloneDxProperty[] | undefined;
}

export interface CycloneDxCbom {
  bomFormat: "CycloneDX";
  specVersion: "1.6";
  serialNumber: string;
  version: number;
  metadata: {
    timestamp: string;
    tools: {
      components: Array<{
        type: "application";
        publisher: string;
        name: string;
        version: string;
      }>;
    };
    component?:
      | {
          name: string;
          version?: string | undefined;
          type: string;
        }
      | undefined;
  };
  components: CycloneDxComponent[];
}

export interface SpdxElement {
  spdxId: string;
  name: string;
  type: string;
  algorithm: string;
  quantumSafe: boolean;
  /** The scanner's classification, which auditCbom reads back. */
  resistanceLevel?: QuantumResistanceLevel | undefined;
  standard?: string | undefined;
}

export interface SpdxCbom {
  spdxVersion: "SPDX-3.0.0";
  spdxId: string;
  creationInfo: {
    created: string;
    creators: string[];
  };
  name: string;
  elements: SpdxElement[];
}

export interface AuditFinding {
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  asset: string;
  rule: string;
  /** Standard or guidance the finding draws on (not a legal verdict). */
  reference: "NIST_SP_800_131A" | "NIST_IR_8547" | "CNSA_2_0";
  description: string;
  remediation: string;
}

/** Result of `auditCbom`: a heuristic posture score, not a compliance verdict. */
export interface CbomAuditResult {
  score: number; // 0 - 100
  /** FAIL: broken primitives or score < 50; REVIEW: quantum-vulnerable assets or score < 85. */
  status: "PASS" | "REVIEW" | "FAIL";
  /** States that the result is not a DORA or CRA compliance assessment. */
  disclaimer: string;
  totalAssets: number;
  quantumSafeCount: number;
  vulnerableCount: number;
  deprecatedCount: number;
  quantumSafeRatio: number;
  findings: AuditFinding[];
  migrationRoadmap: string[];
}

/** @deprecated Use {@link CbomAuditResult}. */
export type DoraAuditResult = CbomAuditResult;
