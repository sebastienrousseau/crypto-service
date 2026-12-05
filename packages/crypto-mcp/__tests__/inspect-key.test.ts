// SPDX-License-Identifier: Apache-2.0 OR MIT

// crypto_inspect_key parses what it is given with Node's crypto, and
// fingerprints the public key as SHA-256 over its DER
// SubjectPublicKeyInfo, the same value `openssl pkey -pubin -outform
// DER | sha256sum` prints.

import { expect } from "chai";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { call, callError, newKey } from "./helpers";

const inspect = (keyData: string) => call("crypto_inspect_key", { keyData });

const spkiSha256 = (key: crypto.KeyObject) =>
  crypto
    .createHash("sha256")
    .update(key.export({ type: "spki", format: "der" }))
    .digest("hex");

/** Whether this Node.js has ML-KEM / ML-DSA key objects (24.7 and later). */
function nodeSupports(type: string): boolean {
  try {
    crypto.generateKeyPairSync(type as "ed25519");
    return true;
  } catch {
    return false;
  }
}

describe("crypto_inspect_key", () => {
  it("parses a certificate and fingerprints its public key", async () => {
    const pem = readFileSync(
      join(__dirname, "fixtures", "test-cert.pem"),
      "utf8",
    );
    expect(await inspect(pem)).to.deep.equal({
      format: "PEM",
      kind: "certificate",
      asymmetricKeyType: "ec",
      namedCurve: "prime256v1",
      // openssl x509 -pubkey -noout | openssl pkey -pubin -outform DER | shasum -a 256
      spkiSha256:
        "4e9206129cbc56c0f32c7f2cbea6952726a2a5a043f033538aef4ccab8c2505d",
      certificate: {
        subject: "CN=crypto-mcp test certificate",
        issuer: "CN=crypto-mcp test certificate",
        validFrom: "2026-01-01T00:00:00.000Z",
        validTo: "2036-01-01T00:00:00.000Z",
        serialNumber: "0102030405",
      },
    });
  });

  it("parses RSA, EC and Ed25519 public keys in SPKI and PKCS#1 PEM", async () => {
    const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    expect(
      await inspect(
        rsa.publicKey.export({ type: "pkcs1", format: "pem" }) as string,
      ),
    ).to.deep.equal({
      format: "PEM",
      kind: "public-key",
      asymmetricKeyType: "rsa",
      modulusLength: 2048,
      spkiSha256: spkiSha256(rsa.publicKey),
    });
    const ec = crypto.generateKeyPairSync("ec", { namedCurve: "secp384r1" });
    expect(
      await inspect(
        ec.publicKey.export({ type: "spki", format: "pem" }) as string,
      ),
    ).to.deep.equal({
      format: "PEM",
      kind: "public-key",
      asymmetricKeyType: "ec",
      namedCurve: "secp384r1",
      spkiSha256: spkiSha256(ec.publicKey),
    });
    const ed = await newKey("ed25519");
    expect(await inspect(`\n  ${ed.publicKey}\n`)).to.deep.equal({
      format: "PEM",
      kind: "public-key",
      asymmetricKeyType: "ed25519",
      spkiSha256: spkiSha256(crypto.createPublicKey(ed.publicKey)),
    });
  });

  it("fingerprints a private key by its public key and never echoes it", async () => {
    const ec = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const pkcs8 = ec.privateKey.export({ type: "pkcs8", format: "pem" });
    const sec1 = ec.privateKey.export({ type: "sec1", format: "pem" });
    for (const pem of [pkcs8, sec1] as string[]) {
      const result = await inspect(pem);
      expect(result).to.deep.equal({
        format: "PEM",
        kind: "private-key",
        asymmetricKeyType: "ec",
        namedCurve: "prime256v1",
        spkiSha256: spkiSha256(ec.publicKey),
      });
      const body = pem.split("\n")[1];
      expect(JSON.stringify(result)).to.not.include(body);
    }
    const rsa = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pkcs1 = rsa.privateKey.export({ type: "pkcs1", format: "pem" });
    expect(await inspect(pkcs1 as string)).to.deep.equal({
      format: "PEM",
      kind: "private-key",
      asymmetricKeyType: "rsa",
      modulusLength: 2048,
      spkiSha256: spkiSha256(rsa.publicKey),
    });
  });

  it("wraps the server's hex ML-KEM and ML-DSA public keys as SPKI", async () => {
    const cases: Array<[string, number]> = [
      ["ml-kem-512", 800],
      ["ml-kem-768", 1184],
      ["ml-kem-1024", 1568],
      ["ml-dsa-44", 1312],
      ["ml-dsa-65", 1952],
      ["ml-dsa-87", 2592],
    ];
    for (const [type, bytes] of cases) {
      const key = await newKey(type);
      expect(key.publicKey).to.have.length(bytes * 2);
      const result = await inspect(key.publicKey);
      expect(result.format, type).to.equal("hex");
      expect(result.kind, type).to.equal("public-key");
      expect(result.asymmetricKeyType, type).to.equal(type);
      expect(result.spkiSha256, type).to.match(/^[0-9a-f]{64}$/);
      expect(Object.keys(result).sort(), type).to.deep.equal([
        "asymmetricKeyType",
        "format",
        "kind",
        "spkiSha256",
      ]);
    }
  });

  it("gives a hex PQC key the fingerprint Node gives its SPKI", async function () {
    if (!nodeSupports("ml-kem-768")) this.skip();
    for (const type of ["ml-kem-768", "ml-dsa-65"]) {
      const { publicKey } = crypto.generateKeyPairSync(type as "ed25519");
      const der = publicKey.export({ type: "spki", format: "der" });
      const raw = der.subarray(
        der.length - (type === "ml-kem-768" ? 1184 : 1952),
      );
      const fromHex = await inspect(raw.toString("hex").toUpperCase());
      const fromPem = await inspect(
        publicKey.export({ type: "spki", format: "pem" }) as string,
      );
      expect(fromHex.spkiSha256, type).to.equal(spkiSha256(publicKey));
      expect(fromPem).to.deep.equal({
        format: "PEM",
        kind: "public-key",
        asymmetricKeyType: type,
        spkiSha256: spkiSha256(publicKey),
      });
    }
  });

  it("refuses what it cannot parse, with the tool error shape", async () => {
    const refused: Array<[string, string]> = [
      ["", "empty"],
      ["random-binary-key-bytes", "not a PEM block or a hex"],
      ["abc", "not a PEM block or a hex"],
      ["-----BEGIN junk", "parse"],
      ["00".repeat(32), "32 bytes"],
      ["00".repeat(33), "33 bytes"],
      [
        "-----BEGIN PGP PUBLIC KEY BLOCK-----\n\nxx\n-----END PGP PUBLIC KEY BLOCK-----",
        "OpenPGP",
      ],
      ["-----BEGIN PUBLIC KEY-----\nAAAA\n-----END PUBLIC KEY-----", "parse"],
      ["-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----", "parse"],
      ["-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----", "parse"],
    ];
    for (const [keyData, reason] of refused) {
      const text = await callError("crypto_inspect_key", { keyData });
      expect(text, keyData).to.include(reason);
      if (keyData.includes("PRIVATE")) expect(text).to.not.include("AAAA");
    }
    const { privateKey } = crypto.generateKeyPairSync("ed25519");
    const encrypted = privateKey.export({
      type: "pkcs8",
      format: "pem",
      cipher: "aes-256-cbc",
      passphrase: "test passphrase",
    }) as string;
    const text = await callError("crypto_inspect_key", { keyData: encrypted });
    expect(text).to.include("could not parse keyData");
    expect(text).to.not.include(encrypted.split("\n")[1]);
  });
});
