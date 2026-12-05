// SPDX-License-Identifier: Apache-2.0 OR MIT

import { MCPTool } from "../types";
import {
  HANDLE_NOTE,
  ML_KEM_768_PUBLIC_KEY_HEX,
  X25519_PUBLIC_KEY_HEX,
  hex,
  keyHandle,
  text,
} from "./schema-helpers";

export const STREAM_TOOLS: MCPTool[] = [
  {
    name: "crypto_stream_encrypt",
    description:
      "Encrypt a text string to one recipient's public keys: X25519 + ML-KEM-768 hybrid key agreement, then XChaCha20-Poly1305 over fixed-size chunks, so a truncated ciphertext fails to decrypt. Needs no key handle and stores nothing: use it when you have only the recipient's public keys (from crypto_generate_key types 'x25519' and 'ml-kem-768', or elsewhere). Use crypto_stream_multi_encrypt for several recipients and crypto_encrypt with a key you hold. Returns JSON {algorithm, ciphertext (base64, the whole message), chunkSize}; the chunk size is not stored in the ciphertext, so give crypto_stream_decrypt the same chunkSize.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        plaintext: text("Plaintext string to encrypt."),
        x25519PublicKey: hex(
          "Hex-encoded X25519 public key (64 hex characters).",
          X25519_PUBLIC_KEY_HEX,
        ),
        mlKemPublicKey: hex(
          "Hex-encoded ML-KEM-768 public key (2368 hex characters).",
          ML_KEM_768_PUBLIC_KEY_HEX,
        ),
        chunkSize: {
          type: "integer",
          description:
            "Plaintext bytes per chunk; default 65536. The ciphertext does not record it: give crypto_stream_decrypt the same value.",
          minimum: 64,
        },
      },
      required: ["plaintext", "x25519PublicKey", "mlKemPublicKey"],
    },
  },
  {
    name: "crypto_stream_decrypt",
    description:
      "Decrypt a crypto_stream_encrypt ciphertext with the recipient's private keys held as an 'x25519' key handle and an 'ml-kem-768' key handle. The ciphertext does not record its chunk size, so pass the chunkSize used to encrypt unless it was the default. Wrong keys or a truncated or altered ciphertext return an error and no plaintext. Use crypto_stream_multi_decrypt for a multi-recipient ciphertext and crypto_decrypt for crypto_encrypt output. Reads the keys only and stores nothing; the plaintext buffer is zeroed once decoded. Returns JSON {algorithm, plaintext}, plaintext as UTF-8 text.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        ciphertext: text(
          "Base64 ciphertext: the ciphertext field of the crypto_stream_encrypt result.",
        ),
        x25519KeyHandle: keyHandle(
          "Handle of the recipient X25519 key (or 32-byte symmetric-256 key).",
        ),
        mlKemKeyHandle: keyHandle("Handle of the recipient ML-KEM-768 key."),
        chunkSize: {
          type: "integer",
          description:
            "The chunkSize given to crypto_stream_encrypt; default 65536.",
          minimum: 64,
        },
      },
      required: ["ciphertext", "x25519KeyHandle", "mlKemKeyHandle"],
    },
  },
  {
    name: "crypto_stream_multi_encrypt",
    description:
      "Encrypt a text string once for several recipients, each given by X25519 and ML-KEM-768 public keys; each gets a key slot, and any one can decrypt with crypto_stream_multi_decrypt. Chunks are sealed with XChaCha20-Poly1305, so a truncated ciphertext fails to decrypt. Needs no key handle and stores nothing. Recipient IDs are written unencrypted into the ciphertext header. Use crypto_stream_encrypt for a single recipient. Returns JSON {algorithm, ciphertext (base64, the whole message, chunk size included), recipientCount, chunkSize}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        plaintext: text("Plaintext string to encrypt."),
        recipients: text(
          "A JSON string (not an array) of [{ recipientId, recipientX25519Public, recipientMlKemPublic }], at least one entry: recipientId is 1 to 255 UTF-8 bytes and is stored unencrypted in the header; the keys are hex X25519 (64 characters) and ML-KEM-768 (2368 characters) public keys.",
        ),
        chunkSize: {
          type: "integer",
          description:
            "Plaintext bytes per chunk; default 65536. It is recorded in the ciphertext header, so the recipients need not be told.",
          minimum: 1024,
          maximum: 16777216,
        },
      },
      required: ["plaintext", "recipients"],
    },
  },
  {
    name: "crypto_stream_multi_decrypt",
    description:
      "Decrypt a crypto_stream_multi_encrypt ciphertext as one of its recipients, with that recipient's 'x25519' and 'ml-kem-768' key handles. With recipientId only that recipient's slot is opened; without it every slot is tried. The chunk size is read from the ciphertext header, so leave chunkSize unset. Wrong keys, an unknown recipientId or a truncated or altered ciphertext return an error and no plaintext. Use crypto_stream_decrypt for single-recipient ciphertexts. Reads the keys only and stores nothing; the plaintext buffer is zeroed once decoded. Returns JSON {algorithm, recipientId (the slot that opened), plaintext (UTF-8 text)}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        ciphertext: text(
          "Base64 ciphertext: the ciphertext field of the crypto_stream_multi_encrypt result.",
        ),
        x25519KeyHandle: keyHandle(
          "Handle of the recipient X25519 key (or 32-byte symmetric-256 key).",
        ),
        mlKemKeyHandle: keyHandle("Handle of the recipient ML-KEM-768 key."),
        recipientId: text(
          "Your recipientId as given to crypto_stream_multi_encrypt. Without it every slot is tried with your keys.",
        ),
        chunkSize: {
          type: "integer",
          description:
            "Overrides the chunk size recorded in the ciphertext header; leave unset.",
          minimum: 1024,
          maximum: 16777216,
        },
      },
      required: ["ciphertext", "x25519KeyHandle", "mlKemKeyHandle"],
    },
  },
  {
    name: "crypto_hybrid_kem_multi_encapsulate",
    description:
      "Create a fresh 256-bit data key, store it as a new symmetric-256 key handle, and wrap it separately for each recipient's X25519 + ML-KEM-768 public keys (AES key wrap under a per-recipient hybrid KEM key). Each recipient recovers it with crypto_hybrid_kem_multi_decapsulate; encrypt the data under keyHandle with crypto_encrypt. Wrapping an existing keyHandle is refused unless the server sets MCP_ALLOW_KEY_EXPORT=1. Use crypto_hybrid_kem_encapsulate for one recipient. Returns JSON {algorithm ('multi-hybrid-kem-768-aes-256-kw'), keyHandle, recipients: [{id (if given), ephemeralPublicKey (hex), mlKemCiphertext (hex), wrappedKey (base64), encryptedKey (same value as wrappedKey)}]}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        recipients: text(
          "A JSON string (not an array) of [{ id?, x25519PublicKey, mlKemPublicKey }], at least one entry, keys in hex (X25519 and ML-KEM-768). Each id is copied to the matching entry of the result.",
        ),
        keyHandle: keyHandle(
          "Optional handle of an existing symmetric-256 key to encapsulate. Refused unless the server sets MCP_ALLOW_KEY_EXPORT=1, since it sends the key to the recipients. If omitted, a fresh 256-bit DEK is generated.",
        ),
      },
      required: ["recipients"],
    },
  },
  {
    name: "crypto_hybrid_kem_multi_decapsulate",
    description: `Recover the data key from crypto_hybrid_kem_multi_encapsulate as one recipient, with that recipient's 'x25519' and 'ml-kem-768' key handles. Either pass the whole recipients array and pick an entry with recipientId or recipientIndex (default 0), or pass one entry's ephemeralPublicKey, mlKemCiphertext and wrappedKey directly, which take precedence. The key is stored as a new symmetric-256 handle on every call, ready for crypto_decrypt. Returns JSON {algorithm ('multi-hybrid-kem-768-aes-256-kw'), keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        x25519KeyHandle: keyHandle("Handle of recipient X25519 key."),
        mlKemKeyHandle: keyHandle("Handle of recipient ML-KEM-768 key."),
        ephemeralPublicKey: hex(
          "ephemeralPublicKey of one entry of the crypto_hybrid_kem_multi_encapsulate result (hex, 64 characters). Use with mlKemCiphertext and wrappedKey instead of recipients.",
          X25519_PUBLIC_KEY_HEX,
        ),
        mlKemCiphertext: hex(
          "mlKemCiphertext of the same entry (hex ML-KEM-768 ciphertext, 2176 characters).",
          2176,
          true,
        ),
        wrappedKey: text(
          "wrappedKey of the same entry: the data key under RFC 3394 AES Key Wrap, base64.",
        ),
        encryptedKey: text("Alias for wrappedKey."),
        recipients: text(
          "The recipients array of the crypto_hybrid_kem_multi_encapsulate result, as a JSON string. Pick your entry with recipientId or recipientIndex.",
        ),
        recipientId: text(
          "The id of your entry in recipients; takes precedence over recipientIndex.",
        ),
        recipientIndex: {
          type: "integer",
          description:
            "Optional index to select from recipients array (default 0).",
          minimum: 0,
        },
      },
      required: ["x25519KeyHandle", "mlKemKeyHandle"],
    },
  },
];
