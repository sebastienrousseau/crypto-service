// SPDX-License-Identifier: Apache-2.0 OR MIT

// crypto_audit_cbom returns a CycloneDX 1.6 BOM whose components are
// cryptographic assets, and rates each algorithm by what a quantum
// computer does to it: Shor's algorithm breaks RSA and elliptic-curve
// schemes, Grover's only halves symmetric and hash security.

import { expect } from "chai";
import { SERVER_VERSION } from "../src";
import { call } from "./helpers";

/** CycloneDX 1.6 `cryptoProperties.algorithmProperties.primitive` values. */
const PRIMITIVES = [
  "drbg",
  "mac",
  "block-cipher",
  "stream-cipher",
  "signature",
  "hash",
  "pke",
  "xof",
  "kdf",
  "key-agree",
  "kem",
  "ae",
  "combiner",
  "other",
  "unknown",
];

interface Component {
  type: string;
  name: string;
  cryptoProperties: {
    assetType: string;
    algorithmProperties: {
      primitive: string;
      parameterSetIdentifier?: string;
      nistQuantumSecurityLevel?: number;
    };
  };
  properties: Array<{ name: string; value: string }>;
}

const audit = (algorithms: string) => call("crypto_audit_cbom", { algorithms });

/** The one component a single-name audit returns. */
async function only(algorithm: string): Promise<Component> {
  const bom = await audit(algorithm);
  expect(bom.components).to.have.length(1);
  return bom.components[0];
}

const quantumClass = (c: Component) =>
  c.properties.find((p) => p.name === "crypto-service:quantum-class")?.value;

describe("crypto_audit_cbom", () => {
  it("returns a CycloneDX 1.6 BOM", async () => {
    const bom = await audit("ML-KEM-768, RSA-2048");
    expect(bom.bomFormat).to.equal("CycloneDX");
    expect(bom.specVersion).to.equal("1.6");
    expect(bom.serialNumber).to.match(
      /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(bom.version).to.equal(1);
    expect(Date.parse(bom.metadata.timestamp)).to.not.be.NaN;
    expect(bom.metadata.tools).to.deep.equal({
      components: [
        { type: "application", name: "crypto-mcp", version: SERVER_VERSION },
      ],
    });
    for (const c of bom.components as Component[]) {
      expect(c.type).to.equal("cryptographic-asset");
      expect(c.cryptoProperties.assetType).to.equal("algorithm");
      expect(PRIMITIVES).to.include(
        c.cryptoProperties.algorithmProperties.primitive,
      );
      for (const p of c.properties) {
        expect(p.name).to.be.a("string");
        expect(p.value).to.be.a("string");
      }
    }
    const second = await audit("ML-KEM-768");
    expect(second.serialNumber).to.not.equal(bom.serialNumber);
  });

  it("keeps the summary counts in BOM properties", async () => {
    const bom = await audit(
      "ML-KEM-768, RSA-2048, MD5, AES-256-GCM, AES-128, FOO",
    );
    expect(bom.properties).to.deep.equal([
      { name: "crypto-service:total", value: "6" },
      { name: "crypto-service:quantum-resistant", value: "1" },
      { name: "crypto-service:not-vulnerable", value: "1" },
      { name: "crypto-service:reduced", value: "1" },
      { name: "crypto-service:vulnerable", value: "1" },
      { name: "crypto-service:broken", value: "1" },
      { name: "crypto-service:unknown", value: "1" },
    ]);
    const empty = await audit(" , ");
    expect(empty.components).to.deep.equal([]);
    expect(empty.properties[0]).to.deep.equal({
      name: "crypto-service:total",
      value: "0",
    });
  });

  it("rates ML-KEM, ML-DSA, SLH-DSA and Kyber as quantum-resistant", async () => {
    const cases: Array<[string, string, string | undefined, number]> = [
      ["ML-KEM-512", "kem", "512", 1],
      ["ml-kem-768", "kem", "768", 3],
      ["ML-KEM-1024", "kem", "1024", 5],
      ["X25519-ML-KEM-768", "kem", "768", 3],
      ["KYBER768", "kem", "768", 3],
      ["ML-DSA-44", "signature", "44", 2],
      ["ML-DSA-65", "signature", "65", 3],
      ["ML-DSA-87", "signature", "87", 5],
      ["SLH-DSA-SHA2-128S", "signature", "128", 1],
      ["SLH-DSA-SHAKE-192F", "signature", "192", 3],
      ["SLH-DSA-SHA2-256S", "signature", "256", 5],
    ];
    for (const [name, primitive, parameterSet, level] of cases) {
      const c = await only(name);
      expect(c.name, name).to.equal(name.toUpperCase());
      expect(quantumClass(c), name).to.equal("quantum-resistant");
      expect(c.cryptoProperties.algorithmProperties, name).to.deep.equal({
        primitive,
        parameterSetIdentifier: parameterSet,
        nistQuantumSecurityLevel: level,
      });
    }
    const bare = await only("ML-KEM");
    expect(quantumClass(bare)).to.equal("quantum-resistant");
    expect(bare.cryptoProperties.algorithmProperties).to.deep.equal({
      primitive: "kem",
    });
  });

  it("rates RSA, ECDSA, ECDH, Ed25519, X25519 and DH as vulnerable (Shor)", async () => {
    const cases: Array<[string, string, string?]> = [
      ["RSA-2048", "pke", "2048"],
      ["RSA-PSS-3072", "signature", "3072"],
      ["RSA", "pke"],
      ["ECDSA-P256", "signature"],
      ["ECDH", "key-agree"],
      ["ECDHE", "key-agree"],
      ["ED25519", "signature"],
      ["X25519", "key-agree"],
      ["DH-2048", "key-agree", "2048"],
      ["FFDHE2048", "key-agree", "2048"],
    ];
    for (const [name, primitive, parameterSet] of cases) {
      const c = await only(name);
      expect(quantumClass(c), name).to.equal("vulnerable");
      expect(c.cryptoProperties.algorithmProperties, name).to.deep.equal({
        primitive,
        ...(parameterSet ? { parameterSetIdentifier: parameterSet } : {}),
        nistQuantumSecurityLevel: 0,
      });
    }
  });

  it("rates AES-256, AES-192 and SHA-2/SHA-3 as not vulnerable (Grover)", async () => {
    const cases: Array<[string, string, string?, number?]> = [
      ["AES-256-GCM", "ae", "256", 5],
      ["AES-256", "block-cipher", "256", 5],
      ["AES192-CBC", "block-cipher", "192", 3],
      ["CHACHA20-POLY1305", "ae"],
      ["SHA-256", "hash", "256", 2],
      ["SHA384", "hash", "384", 4],
      ["SHA-512", "hash", "512"],
      ["SHA3-256", "hash", "256", 2],
      ["SHA3-384", "hash", "384", 4],
      ["HMAC-SHA256", "mac", "256"],
    ];
    for (const [name, primitive, parameterSet, level] of cases) {
      const c = await only(name);
      expect(quantumClass(c), name).to.equal("not-vulnerable");
      expect(c.cryptoProperties.algorithmProperties, name).to.deep.equal({
        primitive,
        ...(parameterSet ? { parameterSetIdentifier: parameterSet } : {}),
        ...(level === undefined ? {} : { nistQuantumSecurityLevel: level }),
      });
    }
  });

  it("rates AES-128 as reduced (Grover halves its key strength)", async () => {
    const c = await only("AES-128-GCM");
    expect(quantumClass(c)).to.equal("reduced");
    expect(c.cryptoProperties.algorithmProperties).to.deep.equal({
      primitive: "ae",
      parameterSetIdentifier: "128",
      nistQuantumSecurityLevel: 1,
    });
  });

  it("rates MD5, SHA-1, DES, 3DES and RC4 as broken", async () => {
    const cases: Array<[string, string]> = [
      ["MD5", "hash"],
      ["SHA-1", "hash"],
      ["DES", "block-cipher"],
      ["3DES", "block-cipher"],
      ["RC4", "stream-cipher"],
    ];
    for (const [name, primitive] of cases) {
      const c = await only(name);
      expect(quantumClass(c), name).to.equal("broken");
      expect(c.cryptoProperties.algorithmProperties, name).to.deep.equal({
        primitive,
        nistQuantumSecurityLevel: 0,
      });
    }
  });

  it("rates names it does not recognise as unknown", async () => {
    for (const name of ["FOO", "SHA-224", "BLOWFISH", "DESX"]) {
      const c = await only(name);
      expect(quantumClass(c), name).to.equal("unknown");
      expect(c.cryptoProperties.algorithmProperties, name).to.deep.equal({
        primitive: "unknown",
      });
    }
  });
});
