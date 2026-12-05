// SPDX-License-Identifier: Apache-2.0 OR MIT

import crypto from "node:crypto";
import { ToolHandler, errorResult, jsonResult } from "./result";

/*
 * crypto_inspect_key parses its input with Node's crypto: a PEM
 * certificate, public key or private key, or a hex ML-KEM / ML-DSA
 * public key as crypto_generate_key returns it. The fingerprint is
 * SHA-256 over the DER SubjectPublicKeyInfo of the public key (derived
 * from a private key), so the same key gets the same fingerprint in
 * every encoding. Nothing secret is returned or stored.
 */

/** DER of the NIST algorithm OIDs 2.16.840.1.101.3.4.{4.1-3, 3.17-19}. */
const NIST_OID_PREFIX = [0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04];

/** Raw public-key length in bytes (FIPS 203, FIPS 204) to type and OID arc. */
const RAW_PQC_KEYS: Record<number, [string, number, number]> = {
  800: ["ml-kem-512", 0x04, 0x01],
  1184: ["ml-kem-768", 0x04, 0x02],
  1568: ["ml-kem-1024", 0x04, 0x03],
  1312: ["ml-dsa-44", 0x03, 0x11],
  1952: ["ml-dsa-65", 0x03, 0x12],
  2592: ["ml-dsa-87", 0x03, 0x13],
};

/**
 * A DER TLV. Lengths here are 9 (the OID) or 800 to 2600 bytes (a key),
 * so the short form and the two-byte long form are the only ones needed.
 */
function der(tag: number, body: Buffer): Buffer {
  const n = body.length;
  const length = n < 0x80 ? [n] : [0x82, n >> 8, n & 0xff];
  return Buffer.concat([Buffer.from([tag, ...length]), body]);
}

/** SubjectPublicKeyInfo for a raw ML-KEM / ML-DSA key (RFC 5280 4.1). */
function pqcSpki(raw: Buffer, arc: number, id: number): Buffer {
  const oid = der(0x06, Buffer.from([...NIST_OID_PREFIX, arc, id]));
  const algorithm = der(0x30, oid);
  const bits = der(0x03, Buffer.concat([Buffer.from([0]), raw]));
  return der(0x30, Buffer.concat([algorithm, bits]));
}

const sha256 = (data: Buffer) =>
  crypto.createHash("sha256").update(data).digest("hex");

/** The fields every successful result carries for a parsed KeyObject. */
function describe(publicKey: crypto.KeyObject) {
  // Set on every asymmetric KeyObject, and these keys are all asymmetric.
  const details = publicKey.asymmetricKeyDetails as crypto.AsymmetricKeyDetails;
  return {
    asymmetricKeyType: publicKey.asymmetricKeyType,
    ...(details.modulusLength === undefined
      ? {}
      : { modulusLength: details.modulusLength }),
    ...(details.namedCurve === undefined
      ? {}
      : { namedCurve: details.namedCurve }),
    spkiSha256: sha256(publicKey.export({ type: "spki", format: "der" })),
  };
}

function inspectCertificate(pem: string) {
  const cert = new crypto.X509Certificate(pem);
  return {
    format: "PEM",
    kind: "certificate",
    ...describe(cert.publicKey),
    certificate: {
      subject: cert.subject,
      issuer: cert.issuer,
      validFrom: new Date(cert.validFrom).toISOString(),
      validTo: new Date(cert.validTo).toISOString(),
      serialNumber: cert.serialNumber,
    },
  };
}

function inspectPem(pem: string) {
  const label = /^-----BEGIN ([A-Z0-9 ]+)-----/.exec(pem)?.[1] ?? "";
  if (label.startsWith("PGP")) {
    throw new Error(
      "OpenPGP armored keys are not parsed; pass the key as PEM instead",
    );
  }
  if (label === "CERTIFICATE") return inspectCertificate(pem);
  if (label.endsWith("PRIVATE KEY")) {
    const privateKey = crypto.createPrivateKey(pem);
    return {
      format: "PEM",
      kind: "private-key",
      ...describe(crypto.createPublicKey(privateKey)),
    };
  }
  return {
    format: "PEM",
    kind: "public-key",
    ...describe(crypto.createPublicKey(pem)),
  };
}

function inspectHex(hex: string) {
  const raw = Buffer.from(hex, "hex");
  const known = RAW_PQC_KEYS[raw.length];
  if (!known) {
    throw new Error(
      `a ${raw.length} bytes hex key is not an ML-KEM or ML-DSA public key; pass other keys as PEM`,
    );
  }
  const [type, arc, id] = known;
  return {
    format: "hex",
    kind: "public-key",
    asymmetricKeyType: type,
    spkiSha256: sha256(pqcSpki(raw, arc, id)),
  };
}

function inspect(keyData: string) {
  if (keyData === "") throw new Error("keyData is empty");
  if (keyData.startsWith("-----BEGIN ")) return inspectPem(keyData);
  if (/^(?:[0-9a-fA-F]{2})+$/.test(keyData)) return inspectHex(keyData);
  throw new Error("keyData is not a PEM block or a hex ML-KEM/ML-DSA key");
}

/** `crypto_inspect_key`: parse a certificate or key and fingerprint it. */
export const inspectKey: ToolHandler = async (args) => {
  try {
    return jsonResult(inspect(String(args.keyData).trim()));
  } catch (err: unknown) {
    // Node's parse errors name the problem, never the key material.
    return errorResult(
      `crypto_inspect_key could not parse keyData: ${(err as Error).message}`,
    );
  }
};
