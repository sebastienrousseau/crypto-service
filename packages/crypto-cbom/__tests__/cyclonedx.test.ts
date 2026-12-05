// SPDX-License-Identifier: Apache-2.0 OR MIT

import { expect } from "chai";
import {
  auditCbom,
  generateCycloneDxCbom,
  generateSpdxCbom,
  scanCode,
} from "../src";

// Allowed values from CycloneDX bom-1.6.schema.json
// (definitions.cryptoProperties), copied so the test needs no validator.
const SCHEMA = {
  assetType: [
    "algorithm",
    "certificate",
    "protocol",
    "related-crypto-material",
  ],
  primitive: [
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
  ],
  mode: ["cbc", "ecb", "ccm", "gcm", "cfb", "ofb", "ctr", "other", "unknown"],
  cryptoFunctions: [
    "generate",
    "keygen",
    "encrypt",
    "decrypt",
    "digest",
    "tag",
    "keyderive",
    "sign",
    "verify",
    "encapsulate",
    "decapsulate",
    "other",
    "unknown",
  ],
};

// One line per scanner rule.
const EVERY_RULE = [
  "ml-kem-512",
  "ml-kem-768",
  "ml-kem-1024",
  "ml-dsa-44",
  "ml-dsa-65",
  "ml-dsa-87",
  "slh-dsa",
  "fn-dsa",
  "x25519-ml-kem-768",
  "aes-256-gcm",
  "aes-128-gcm",
  "aes-256-cbc",
  "aes-128-ecb",
  "chacha20-poly1305",
  "3des",
  "rc4",
  "ed25519",
  "x25519",
  "ecdsa",
  "rsa",
  "sha256",
  "sha512",
  "sha3-256",
  "md5",
  "sha1",
  "-----BEGIN CERTIFICATE-----",
  "-----BEGIN EC PRIVATE KEY-----",
].join("\n");

const cbomOf = (text: string) => generateCycloneDxCbom(scanCode(text));
const componentOf = (text: string) => {
  const [component] = cbomOf(text).components;
  return component;
};

describe("CycloneDX 1.6 cryptoProperties", () => {
  it("covers every scanner rule", () => {
    const names = new Set(cbomOf(EVERY_RULE).components.map((c) => c.name));
    expect(names.size).to.equal(27);
  });

  it("names the field cryptoProperties and uses only schema values", () => {
    for (const c of cbomOf(EVERY_RULE).components) {
      expect(c).to.not.have.property("crypto-properties");
      const props = c.cryptoProperties!;
      expect(SCHEMA.assetType, c.name).to.include(props.assetType);
      const algo = props.algorithmProperties;
      if (props.assetType !== "algorithm") {
        expect(algo, c.name).to.equal(undefined);
        continue;
      }
      expect(SCHEMA.primitive, c.name).to.include(algo?.primitive);
      if (algo?.mode !== undefined)
        expect(SCHEMA.mode, c.name).to.include(algo.mode);
      for (const f of algo?.cryptoFunctions ?? [])
        expect(SCHEMA.cryptoFunctions, c.name).to.include(f);
      const level = algo?.nistQuantumSecurityLevel;
      if (level !== undefined) expect(level, c.name).to.be.within(0, 6);
    }
  });

  it("maps each asset to its primitive, mode and functions", () => {
    const algo = (text: string) =>
      componentOf(text).cryptoProperties?.algorithmProperties;
    expect(algo("aes-256-gcm")).to.deep.equal({
      primitive: "ae",
      mode: "gcm",
      cryptoFunctions: ["encrypt", "decrypt"],
      classicalSecurityLevel: 256,
    });
    expect(algo("aes-256-cbc")).to.include({
      primitive: "block-cipher",
      mode: "cbc",
    });
    expect(algo("chacha20-poly1305")).to.include({ primitive: "ae" });
    expect(algo("chacha20-poly1305")).to.not.have.property("mode");
    expect(algo("rsa")).to.include({
      primitive: "pke",
      nistQuantumSecurityLevel: 0,
    });
    expect(algo("x25519")).to.deep.equal({
      primitive: "key-agree",
      cryptoFunctions: ["keygen", "keyderive"],
      nistQuantumSecurityLevel: 0,
    });
    expect(algo("ed25519")).to.deep.include({
      primitive: "signature",
      cryptoFunctions: ["sign", "verify"],
    });
    expect(algo("sha256")).to.deep.equal({
      primitive: "hash",
      cryptoFunctions: ["digest"],
    });
    expect(algo("rc4")).to.include({ primitive: "unknown" });
    const [custom] = generateCycloneDxCbom([
      {
        name: "Custom",
        algorithm: "Custom",
        type: "algorithm",
        quantumResistant: false,
        resistanceLevel: "QUANTUM_SAFE",
      },
    ]).components;
    expect(custom.cryptoProperties?.algorithmProperties).to.deep.equal({
      primitive: "unknown",
    });
  });

  it("takes NIST categories for ML-KEM and ML-DSA from FIPS 203 and 204", () => {
    const level = (text: string) =>
      componentOf(text).cryptoProperties?.algorithmProperties
        ?.nistQuantumSecurityLevel;
    expect(level("ml-kem-512")).to.equal(1);
    expect(level("ml-kem-768")).to.equal(3);
    expect(level("ml-kem-1024")).to.equal(5);
    expect(level("ml-dsa-44")).to.equal(2);
    expect(level("ml-dsa-65")).to.equal(3);
    expect(level("ml-dsa-87")).to.equal(5);
    expect(level("x25519-ml-kem-768")).to.equal(3);
    // No parameter set is detected, so no category is claimed.
    expect(level("slh-dsa")).to.equal(undefined);
    expect(level("aes-256-gcm")).to.equal(undefined);
  });

  it("types certificates and keys outside algorithmProperties", () => {
    expect(
      componentOf("-----BEGIN CERTIFICATE-----").cryptoProperties,
    ).to.deep.equal({
      assetType: "certificate",
    });
    expect(
      componentOf("-----BEGIN EC PRIVATE KEY-----").cryptoProperties,
    ).to.deep.equal({
      assetType: "related-crypto-material",
    });
  });

  it("records the scanner's quantum classification as a property", () => {
    expect(componentOf("aes-128-ecb").properties).to.deep.include({
      name: "crypto-cbom:resistance-level",
      value: "DEPRECATED_BROKEN",
    });
  });

  it("records the defining standard as a property, not as a version", () => {
    const component = componentOf("ml-kem-768");
    expect(component).to.not.have.property("version");
    expect(component.properties).to.deep.equal([
      { name: "crypto-cbom:resistance-level", value: "QUANTUM_SAFE" },
      { name: "crypto-cbom:standard", value: "NIST FIPS 203" },
    ]);
    const [bare] = generateCycloneDxCbom([
      {
        name: "Custom",
        algorithm: "Custom",
        type: "algorithm",
        quantumResistant: false,
        resistanceLevel: "QUANTUM_SAFE",
      },
    ]).components;
    expect(bare.properties).to.deep.equal([
      { name: "crypto-cbom:resistance-level", value: "QUANTUM_SAFE" },
    ]);
  });
});

describe("auditCbom on a generated CycloneDX CBOM", () => {
  it("keeps the scanner's classification", () => {
    // Re-classifying by algorithm name called these quantum-safe.
    const audit = auditCbom(
      cbomOf("aes-128-ecb\nrc4\naes-128-gcm\naes-256-cbc"),
    );
    expect(audit.deprecatedCount).to.equal(2);
    expect(audit.quantumSafeCount).to.equal(0);
    expect(audit.findings.map((f) => f.asset)).to.have.members([
      "AES-ECB",
      "Legacy Cipher",
      "AES-128-GCM",
      "AES-CBC",
    ]);
  });

  it("keeps it in SPDX output too", () => {
    const assets = scanCode("aes-128-ecb\nrc4\naes-128-gcm\naes-256-cbc");
    const fromSpdx = auditCbom(generateSpdxCbom(assets));
    expect(fromSpdx.deprecatedCount).to.equal(2);
    expect(fromSpdx).to.deep.equal(auditCbom(generateCycloneDxCbom(assets)));
  });

  it("ignores a recorded value that is not a resistance level", () => {
    const cbom = cbomOf("rsa");
    cbom.components[0].properties = [
      { name: "crypto-cbom:resistance-level", value: "toString" },
    ];
    expect(auditCbom(cbom).vulnerableCount).to.equal(1);
  });

  it("classifies a component from another tool by its name", () => {
    const audit = auditCbom({
      bomFormat: "CycloneDX",
      specVersion: "1.6",
      serialNumber: "urn:uuid:00000000-0000-0000-0000-000000000000",
      version: 1,
      metadata: {
        timestamp: "2026-01-01T00:00:00Z",
        tools: { components: [] },
      },
      components: [
        {
          type: "cryptographic-asset",
          name: "RSA-2048",
          cryptoProperties: { assetType: "algorithm" },
        },
        {
          type: "cryptographic-asset",
          name: "AES-128-CBC",
          cryptoProperties: { assetType: "algorithm" },
        },
        {
          type: "cryptographic-asset",
          name: "AES-256-GCM",
          cryptoProperties: { assetType: "algorithm" },
        },
      ],
    });
    expect(audit.vulnerableCount).to.equal(1);
    expect(audit.quantumSafeCount).to.equal(1);
    expect(audit.findings.map((f) => f.rule)).to.include(
      "TRANSITIONAL_CRYPTOGRAPHY",
    );
  });
});
