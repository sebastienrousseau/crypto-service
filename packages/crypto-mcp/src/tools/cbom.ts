// SPDX-License-Identifier: Apache-2.0 OR MIT

import crypto from "node:crypto";
import { SERVER_VERSION } from "../version";
import { ToolHandler, jsonResult } from "./result";

/*
 * What a cryptographically relevant quantum computer does to an
 * algorithm. Shor's algorithm breaks RSA, finite-field and
 * elliptic-curve schemes ("vulnerable"). Grover's algorithm only halves
 * the security of symmetric ciphers and hashes: AES-128 is "reduced",
 * AES-192/256 and SHA-2/SHA-3 at 256 bits or more are "not-vulnerable".
 * ML-KEM, ML-DSA and SLH-DSA are "quantum-resistant". "broken" names are
 * insecure today, quantum computer or not.
 */
type QuantumClass =
  | "quantum-resistant"
  | "not-vulnerable"
  | "reduced"
  | "vulnerable"
  | "broken"
  | "unknown";

const CLASSES: QuantumClass[] = [
  "quantum-resistant",
  "not-vulnerable",
  "reduced",
  "vulnerable",
  "broken",
  "unknown",
];

/**
 * One recognised family. The first capture group of `pattern`, when it
 * matches, is the parameter set (key size, security level). `levels` is
 * the NIST quantum security category: a fixed value, or one per
 * parameter set; absent where no category is defined.
 */
interface Rule {
  pattern: RegExp;
  quantum: QuantumClass;
  primitive: string | ((name: string) => string);
  levels?: number | Record<string, number>;
}

/** AES in an authenticated mode is "ae", otherwise a block cipher. */
const aesPrimitive = (name: string) =>
  /GCM|CCM|OCB|SIV/.test(name) ? "ae" : "block-cipher";

const shor = (pattern: RegExp, primitive: string): Rule => ({
  pattern,
  quantum: "vulnerable",
  primitive,
  levels: 0,
});

const broken = (pattern: RegExp, primitive: string): Rule => ({
  pattern,
  quantum: "broken",
  primitive,
  levels: 0,
});

/** First match wins: post-quantum names first, so hybrids rate as such. */
const RULES: Rule[] = [
  {
    pattern: /(?:ML-KEM|KYBER)-?(512|768|1024)?/,
    quantum: "quantum-resistant",
    primitive: "kem",
    levels: { 512: 1, 768: 3, 1024: 5 },
  },
  {
    pattern: /ML-DSA-?(44|65|87)?/,
    quantum: "quantum-resistant",
    primitive: "signature",
    levels: { 44: 2, 65: 3, 87: 5 },
  },
  {
    pattern: /SLH-DSA(?:-(?:SHA2|SHAKE)-(128|192|256)[SF])?/,
    quantum: "quantum-resistant",
    primitive: "signature",
    levels: { 128: 1, 192: 3, 256: 5 },
  },
  broken(/^(?:MD5|SHA-1)$/, "hash"),
  broken(/^3?DES$/, "block-cipher"),
  broken(/^RC4$/, "stream-cipher"),
  shor(/RSA-PSS-?(\d+)?/, "signature"),
  shor(/RSA-?(\d+)?/, "pke"),
  shor(/ECDSA|ED25519/, "signature"),
  shor(/ECDH|X25519/, "key-agree"),
  shor(/(?:^|[^A-Z])(?:FF)?DHE?-?(\d+)?(?![A-Z])/, "key-agree"),
  {
    pattern: /^AES-?(128)/,
    quantum: "reduced",
    primitive: aesPrimitive,
    levels: { 128: 1 },
  },
  {
    pattern: /^AES-?(192|256)/,
    quantum: "not-vulnerable",
    primitive: aesPrimitive,
    levels: { 192: 3, 256: 5 },
  },
  {
    pattern: /^CHACHA20-POLY1305$/,
    quantum: "not-vulnerable",
    primitive: "ae",
  },
  {
    pattern: /^SHA3?-?(256|384|512)$/,
    quantum: "not-vulnerable",
    primitive: "hash",
    levels: { 256: 2, 384: 4 },
  },
  {
    pattern: /^HMAC-SHA-?(256|384|512)$/,
    quantum: "not-vulnerable",
    primitive: "mac",
  },
];

interface AlgorithmProperties {
  primitive: string;
  parameterSetIdentifier?: string;
  nistQuantumSecurityLevel?: number;
}

interface Rated {
  quantum: QuantumClass;
  algorithmProperties: AlgorithmProperties;
}

function levelOf(rule: Rule, parameterSet?: string): number | undefined {
  if (typeof rule.levels === "number") return rule.levels;
  return parameterSet === undefined ? undefined : rule.levels?.[parameterSet];
}

/** Rate one upper-cased name against the first rule it matches. */
function rate(name: string): Rated {
  for (const rule of RULES) {
    const match = rule.pattern.exec(name);
    if (!match) continue;
    const parameterSet = match[1];
    const level = levelOf(rule, parameterSet);
    const primitive =
      typeof rule.primitive === "string"
        ? rule.primitive
        : rule.primitive(name);
    return {
      quantum: rule.quantum,
      algorithmProperties: {
        primitive,
        ...(parameterSet === undefined
          ? {}
          : { parameterSetIdentifier: parameterSet }),
        ...(level === undefined ? {} : { nistQuantumSecurityLevel: level }),
      },
    };
  }
  return { quantum: "unknown", algorithmProperties: { primitive: "unknown" } };
}

const property = (name: string, value: string | number) => ({
  name: `crypto-service:${name}`,
  value: String(value),
});

/** A CycloneDX 1.6 `cryptographic-asset` component for one rated name. */
function component(name: string, rated: Rated) {
  return {
    type: "cryptographic-asset",
    name,
    cryptoProperties: {
      assetType: "algorithm",
      algorithmProperties: rated.algorithmProperties,
    },
    properties: [property("quantum-class", rated.quantum)],
  };
}

/**
 * `crypto_audit_cbom`: rate algorithm names by quantum risk and return
 * them as a CycloneDX 1.6 CBOM. The counts per class are BOM properties.
 */
export const auditCbom: ToolHandler = async (args) => {
  const names = String(args.algorithms)
    .split(",")
    .map((a) => a.trim().toUpperCase())
    .filter(Boolean);
  const rated = names.map(rate);
  const count = (c: QuantumClass) =>
    rated.filter((r) => r.quantum === c).length;
  return jsonResult({
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    serialNumber: `urn:uuid:${crypto.randomUUID()}`,
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      tools: {
        components: [
          { type: "application", name: "crypto-mcp", version: SERVER_VERSION },
        ],
      },
    },
    components: names.map((name, i) => component(name, rated[i])),
    properties: [
      property("total", names.length),
      ...CLASSES.map((c) => property(c, count(c))),
    ],
  });
};
