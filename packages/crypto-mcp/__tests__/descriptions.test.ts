// SPDX-License-Identifier: Apache-2.0 OR MIT

// A tool has no output schema, so its description is the only place a
// client learns what a call returns. Each tool is called once for real,
// and every top-level field of the result must be named in the tool's
// description. Each description also names a sibling tool, so a client
// can tell when to use another one instead.

import { expect } from "chai";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { TOOLS } from "../src/tools";
import { KEY_DIR_ENV } from "../src/tools/definitions";
import { call, newKey } from "./helpers";

type Sample = () => Promise<Record<string, unknown>>;

/** Whether `text` names `word` as a whole word. */
const names = (text: string, word: string) =>
  new RegExp(`\\b${word}\\b`).test(text);

/** Recipient keys and one result of every tool, called with valid arguments. */
async function samples(keyDir: string): Promise<Record<string, Sample>> {
  const x = await newKey("x25519");
  const kem = await newKey("ml-kem-768");
  const ed = await newKey("ed25519");
  const sym = await newKey("symmetric-256");
  const recipient = {
    x25519PublicKey: x.publicKey,
    mlKemPublicKey: kem.publicKey,
  };
  const handles = {
    x25519KeyHandle: x.keyHandle,
    mlKemKeyHandle: kem.keyHandle,
  };
  const streamRecipients = JSON.stringify([
    {
      recipientId: "a",
      recipientX25519Public: x.publicKey,
      recipientMlKemPublic: kem.publicKey,
    },
  ]);
  const wrap = { provider: "local", keyId: "k", keyHandle: sym.keyHandle };
  fs.writeFileSync(path.join(keyDir, "key.bin"), crypto.randomBytes(32));
  return {
    crypto_generate_key: () => newKey("ed25519"),
    crypto_key_list: () => call("crypto_key_list", {}),
    crypto_key_destroy: async () =>
      call("crypto_key_destroy", {
        keyHandle: (await newKey("hmac-sha256")).keyHandle,
      }),
    crypto_key_import: () => call("crypto_key_import", { path: "key.bin" }),
    crypto_inspect_key: () =>
      call("crypto_inspect_key", { keyData: ed.publicKey }),
    crypto_encrypt: () => call("crypto_encrypt", { plaintext: "p" }),
    crypto_decrypt: async () => {
      const { ciphertext, iv, authTag } = await call("crypto_encrypt", {
        plaintext: "p",
        keyHandle: sym.keyHandle,
      });
      return call("crypto_decrypt", {
        ciphertext,
        iv,
        authTag,
        keyHandle: sym.keyHandle,
      });
    },
    crypto_kem_encapsulate: () =>
      call("crypto_kem_encapsulate", { publicKey: kem.publicKey }),
    crypto_kem_decapsulate: async () => {
      const { ciphertext } = await call("crypto_kem_encapsulate", {
        publicKey: kem.publicKey,
      });
      return call("crypto_kem_decapsulate", {
        keyHandle: kem.keyHandle,
        ciphertext,
      });
    },
    crypto_hybrid_kem_encapsulate: () =>
      call("crypto_hybrid_kem_encapsulate", recipient),
    crypto_hybrid_kem_decapsulate: async () => {
      const sent = await call("crypto_hybrid_kem_encapsulate", recipient);
      return call("crypto_hybrid_kem_decapsulate", {
        ...handles,
        x25519EphemeralPublic: sent.x25519EphemeralPublic,
        mlKemCiphertext: sent.mlKemCiphertext,
      });
    },
    crypto_hybrid_kem_multi_encapsulate: () =>
      call("crypto_hybrid_kem_multi_encapsulate", {
        recipients: JSON.stringify([recipient]),
      }),
    crypto_hybrid_kem_multi_decapsulate: async () => {
      const sent = await call("crypto_hybrid_kem_multi_encapsulate", {
        recipients: JSON.stringify([recipient]),
      });
      return call("crypto_hybrid_kem_multi_decapsulate", {
        ...handles,
        recipients: JSON.stringify(sent.recipients),
      });
    },
    crypto_stream_encrypt: () =>
      call("crypto_stream_encrypt", { plaintext: "p", ...recipient }),
    crypto_stream_decrypt: async () => {
      const { ciphertext } = await call("crypto_stream_encrypt", {
        plaintext: "p",
        ...recipient,
      });
      return call("crypto_stream_decrypt", { ciphertext, ...handles });
    },
    crypto_stream_multi_encrypt: () =>
      call("crypto_stream_multi_encrypt", {
        plaintext: "p",
        recipients: streamRecipients,
      }),
    crypto_stream_multi_decrypt: async () => {
      const { ciphertext } = await call("crypto_stream_multi_encrypt", {
        plaintext: "p",
        recipients: streamRecipients,
      });
      return call("crypto_stream_multi_decrypt", { ciphertext, ...handles });
    },
    crypto_sign: () =>
      call("crypto_sign", { data: "d", keyHandle: ed.keyHandle }),
    crypto_verify: async () => {
      const { signature } = await call("crypto_sign", {
        data: "d",
        keyHandle: ed.keyHandle,
      });
      return call("crypto_verify", {
        data: "d",
        signature,
        publicKey: ed.publicKey,
      });
    },
    crypto_hash: () => call("crypto_hash", { data: "d" }),
    crypto_kms_wrap: () => call("crypto_kms_wrap", wrap),
    crypto_kms_unwrap: async () => {
      const { wrappedKey } = await call("crypto_kms_wrap", wrap);
      return call("crypto_kms_unwrap", {
        provider: "local",
        keyId: "k",
        wrappedKey,
      });
    },
    crypto_audit_cbom: () =>
      call("crypto_audit_cbom", { algorithms: "RSA-2048,ML-KEM-768" }),
  };
}

describe("tool descriptions", () => {
  const savedDir = process.env[KEY_DIR_ENV];
  let keyDir: string;
  let sample: Record<string, Sample>;

  before(async () => {
    keyDir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-desc-"));
    process.env[KEY_DIR_ENV] = keyDir;
    sample = await samples(keyDir);
  });

  after(() => {
    if (savedDir === undefined) delete process.env[KEY_DIR_ENV];
    else process.env[KEY_DIR_ENV] = savedDir;
    fs.rmSync(keyDir, { recursive: true, force: true });
  });

  it("has a sample call for every tool", () => {
    expect(Object.keys(sample).sort()).to.deep.equal(
      TOOLS.map((t) => t.name).sort(),
    );
  });

  for (const tool of TOOLS) {
    it(`${tool.name} names every field its result returns`, async () => {
      const fields = Object.keys(await sample[tool.name]());
      const missing = fields.filter((field) => !names(tool.description, field));
      expect(missing, tool.description).to.deep.equal([]);
    });

    it(`${tool.name} names a sibling tool to route between them`, () => {
      const siblings = TOOLS.filter(
        (t) => t.name !== tool.name && names(tool.description, t.name),
      );
      expect(siblings, tool.description).to.not.be.empty;
    });

    it(`${tool.name} describes every parameter`, () => {
      for (const [name, property] of Object.entries(
        tool.inputSchema.properties,
      )) {
        expect(property.description, `${tool.name}.${name}`).to.be.a("string")
          .that.is.not.empty;
      }
    });
  }
});
