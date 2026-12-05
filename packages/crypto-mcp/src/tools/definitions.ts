// SPDX-License-Identifier: Apache-2.0 OR MIT

import { MCPTool, MCPToolParameterProperty } from "../types";
import { MAX_KEYS } from "./keystore";
import { annotationsFor } from "./annotations";
import { MAX_KEK_LABELS } from "./kms";
import { STREAM_TOOLS } from "./stream-definitions";
import {
  HANDLE_NOTE,
  MAX_KEY_LENGTH,
  MAX_TEXT_LENGTH,
  X25519_PUBLIC_KEY_HEX,
  hex,
  keyHandle,
  oneOf,
  text,
} from "./schema-helpers";

/** Key types accepted by `crypto_generate_key`. */
export const KEY_TYPES = [
  "rsa",
  "ecc",
  "ed25519",
  "x25519",
  "ml-kem-512",
  "ml-kem-768",
  "ml-kem-1024",
  "ml-dsa-44",
  "ml-dsa-65",
  "ml-dsa-87",
  "symmetric-256",
  "hmac-sha256",
];

/** ML-KEM security levels accepted by KEM tools. */
export const ML_KEM_LEVELS = [512, 768, 1024];

/** RSA modulus lengths accepted by `crypto_generate_key`. */
export const RSA_MODULUS_LENGTHS = [2048, 3072, 4096];

/** Elliptic curves accepted by `crypto_generate_key`. */
export const EC_CURVES = ["prime256v1", "secp384r1", "secp256k1"];

/** Environment variable naming the directory `crypto_key_import` reads. */
export const KEY_DIR_ENV = "CRYPTO_MCP_KEY_DIR";

/** Largest key file `crypto_key_import` reads, in bytes. */
export const MAX_KEY_FILE_BYTES = 65_536;

/** Longest `path` `crypto_key_import` accepts. */
const MAX_KEY_PATH_LENGTH = 512;

/** Kinds a raw 32-byte key file can be imported as. */
const RAW_KEY_KINDS = ["symmetric-256", "hmac-sha256"];

/** Digest algorithms accepted by `crypto_hash`. */
export const HASH_ALGORITHMS = [
  "sha256",
  "sha384",
  "sha512",
  "sha3-256",
  "blake2b512",
];

/** AEAD algorithms accepted by `crypto_encrypt` and `crypto_decrypt`. */
const AEAD_ALGORITHMS = ["aes-256-gcm", "chacha20-poly1305"];

/** KMS providers named by the KMS tools; only "local" is configured. */
const KMS_PROVIDERS = ["aws", "gcp", "azure", "vault", "local"];

const KMS_PROVIDER = oneOf(
  "KMS provider ('aws', 'gcp', 'azure', 'vault', or 'local'). Only 'local' (random, in-process key material that does not survive a restart) is configured; the others return an error.",
  KMS_PROVIDERS,
);

const KEK_LABEL: MCPToolParameterProperty = {
  type: "string",
  description:
    "Label of the Key Encryption Key (KEK). It names the key; it is never used to derive it.",
  minLength: 1,
  maxLength: 256,
};

const KEY_TOOLS: MCPTool[] = [
  {
    name: "crypto_generate_key",
    description: `Generate a new key inside the server and store it under a new handle. Pick the type by use: 'ed25519', 'rsa', 'ecc', 'ml-dsa-44/65/87' (FIPS 204) or 'hmac-sha256' for crypto_sign; 'symmetric-256' for crypto_encrypt and crypto_kms_wrap; 'x25519' and 'ml-kem-512/768/1024' (FIPS 203) as recipient keys for the KEM tools, and 'ml-kem-768' for the stream tools. Use crypto_key_import for a key that already exists. The store holds ${MAX_KEYS} keys; one more destroys the least recently used. Returns JSON {keyHandle, type, createdAt (ISO 8601)} plus public metadata as it applies: publicKey (SPKI PEM for rsa, ecc and ed25519; hex for x25519, ml-kem and ml-dsa), bits, curve, standard, securityCategory, quantumSafe, encoding, usage, source. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        type: oneOf(
          "Key type: 'rsa', 'ecc', 'ed25519', 'x25519', 'ml-kem-512', 'ml-kem-768', 'ml-kem-1024', 'ml-dsa-44', 'ml-dsa-65', 'ml-dsa-87', 'symmetric-256', or 'hmac-sha256'.",
          KEY_TYPES,
        ),
        modulusLength: {
          type: "integer",
          description:
            "Modulus length for RSA (2048, 3072, 4096). Default is 2048.",
          enum: RSA_MODULUS_LENGTHS,
        },
        curve: oneOf(
          "Elliptic curve for 'ecc': 'prime256v1' (P-256), 'secp384r1' (P-384), or 'secp256k1'. Default is 'prime256v1'.",
          EC_CURVES,
        ),
      },
      required: ["type"],
    },
  },
  {
    name: "crypto_key_list",
    description: `List every key this server process holds, least recently used first, with public metadata only. Use it to find a lost handle or check a key's type before another call; it changes nothing. Handles exist only while the server runs, and once ${MAX_KEYS} keys are held, adding one destroys the least recently used; crypto_key_destroy removes one now. Returns JSON {keys (the objects crypto_generate_key returns: keyHandle, type, createdAt, public metadata), capacity (${MAX_KEYS})}.`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "crypto_key_destroy",
    description:
      "Destroy a key at once: raw secret bytes (symmetric, HMAC, X25519, ML-KEM, ML-DSA) are overwritten with zeros, RSA, ECC and Ed25519 private keys are dropped (the runtime cannot wipe them), and the handle stops working. Irreversible: data encrypted only under that key can no longer be decrypted. Find handles with crypto_key_list. Returns JSON {keyHandle, destroyed (true)}; an unknown or already destroyed handle returns an error.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: { keyHandle: keyHandle("Handle of the key to destroy.") },
      required: ["keyHandle"],
    },
  },
  {
    name: "crypto_key_import",
    description: `Import an existing key from a file in the directory the server operator set in ${KEY_DIR_ENV} (disabled when it is unset); use crypto_generate_key for a new key. Reads an unencrypted PKCS#8 PEM private key (Ed25519, RSA 2048/3072/4096, ECDSA P-256/P-384/secp256k1; the type comes from the key) or a raw 32-byte key, as 32 binary bytes or 64 hex digits, imported as 'symmetric-256' (default) or 'hmac-sha256'. Files over ${MAX_KEY_FILE_BYTES} bytes are refused. The key bytes never pass through the conversation. Returns JSON {keyHandle, type, createdAt, source ('crypto_key_import')} plus public metadata as it applies: publicKey (SPKI PEM), bits, curve, quantumSafe, usage. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        path: {
          type: "string",
          description: `Path of the key file, relative to ${KEY_DIR_ENV}. Absolute paths, '..' segments and symlinks that lead outside the directory are refused.`,
          minLength: 1,
          maxLength: MAX_KEY_PATH_LENGTH,
        },
        kind: oneOf(
          "For a raw 32-byte key only: 'symmetric-256' (crypto_encrypt, crypto_decrypt, crypto_kms_wrap; default) or 'hmac-sha256' (crypto_sign, crypto_verify).",
          RAW_KEY_KINDS,
        ),
      },
      required: ["path"],
    },
  },
  {
    name: "crypto_inspect_key",
    description:
      "Parse a certificate or key and fingerprint its public key. Accepts a PEM certificate, a PEM public key (SPKI or PKCS#1), a PEM private key (PKCS#8, PKCS#1 or SEC1, unencrypted), or a hex ML-KEM or ML-DSA public key as crypto_generate_key returns it; OpenPGP armored keys, encrypted private keys and other raw keys are refused with an error. Nothing is stored and no key material is returned. Pass public material only, since the text travels through the conversation: load a private key with crypto_key_import, and check signatures with crypto_verify. Returns JSON {format ('PEM' or 'hex'), kind ('certificate', 'public-key' or 'private-key'), asymmetricKeyType (Node.js name, e.g. 'rsa', 'ec', 'ed25519', 'ml-kem-768'), modulusLength (RSA and DSA bits, when present), namedCurve (EC only), spkiSha256 (lowercase hex SHA-256 of the DER SubjectPublicKeyInfo, as openssl pkey -pubin -outform DER prints it; for a private key, of its public key), certificate (certificates only: {subject, issuer, validFrom, validTo (ISO 8601), serialNumber (hex)})}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        keyData: {
          type: "string",
          description:
            "A PEM block (-----BEGIN ...) or a hex ML-KEM / ML-DSA public key. Surrounding whitespace is ignored.",
          maxLength: MAX_KEY_LENGTH,
        },
      },
      required: ["keyData"],
    },
  },
];

const CIPHER_TOOLS: MCPTool[] = [
  {
    name: "crypto_encrypt",
    description: `Encrypt a text string with AES-256-GCM (default) or ChaCha20-Poly1305 under a symmetric-256 key handle, with a fresh random 12-byte nonce on every call. Without keyHandle a new symmetric-256 key is generated and stored: keep its handle, since crypto_decrypt needs it. Use crypto_stream_encrypt or crypto_stream_multi_encrypt when the recipient holds only public keys. Returns JSON {algorithm, keyHandle, generatedKey (true when a key was created), ciphertext, iv, authTag}, the last three in hex. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        plaintext: text("Text to encrypt; its UTF-8 bytes are encrypted."),
        algorithm: oneOf(
          "Encryption algorithm ('aes-256-gcm' or 'chacha20-poly1305'). Default is 'aes-256-gcm'.",
          AEAD_ALGORITHMS,
        ),
        keyHandle: keyHandle(
          "Handle of a symmetric-256 key. If omitted, a new key is generated.",
        ),
      },
      required: ["plaintext"],
    },
  },
  {
    name: "crypto_decrypt",
    description:
      "Authenticate and decrypt crypto_encrypt output: pass its ciphertext, iv and authTag unchanged, with the same symmetric-256 keyHandle and algorithm. If the key, nonce, tag, algorithm or ciphertext do not match, it returns an error and no plaintext. Use crypto_stream_decrypt or crypto_stream_multi_decrypt for STREAM ciphertexts; a key from a KEM or crypto_kms_unwrap is a symmetric-256 handle and works here. Reads the key only and stores nothing; the plaintext buffer is zeroed once decoded. Returns JSON {algorithm, plaintext}, plaintext as UTF-8 text.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        ciphertext: hex(
          "Hex ciphertext: the ciphertext field of the crypto_encrypt result.",
          2 * MAX_TEXT_LENGTH,
          true,
        ),
        algorithm: oneOf(
          "The algorithm crypto_encrypt used (its algorithm field). Default is 'aes-256-gcm'.",
          AEAD_ALGORITHMS,
        ),
        keyHandle: keyHandle("Handle of the symmetric-256 key."),
        iv: hex(
          "Hex nonce: the iv field of the crypto_encrypt result (12 bytes, 24 hex characters).",
          24,
        ),
        authTag: hex(
          "Hex tag: the authTag field of the crypto_encrypt result (16 bytes, 32 hex characters).",
          32,
        ),
      },
      required: ["ciphertext", "keyHandle", "iv", "authTag"],
    },
  },
  {
    name: "crypto_kem_encapsulate",
    description: `Establish a 256-bit shared key with the holder of an ML-KEM (FIPS 203) public key. The shared secret is stored as a new symmetric-256 key handle, for crypto_encrypt or crypto_kms_wrap; send the ciphertext to the recipient, who recovers the same key with crypto_kem_decapsulate. level must match the public key's size. Use crypto_hybrid_kem_encapsulate to combine it with X25519. Returns JSON {algorithm ('ml-kem-512', 'ml-kem-768' or 'ml-kem-1024'), ciphertext (hex), keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        publicKey: hex(
          "Hex-encoded ML-KEM public key (1600, 2368, or 3136 hex characters).",
          3136,
          true,
        ),
        level: {
          type: "integer",
          description:
            "ML-KEM security level (512, 768, or 1024). Default is 768.",
          enum: ML_KEM_LEVELS,
        },
      },
      required: ["publicKey"],
    },
  },
  {
    name: "crypto_kem_decapsulate",
    description: `Recipient side of crypto_kem_encapsulate: recover the 256-bit shared key from the sender's ciphertext with your 'ml-kem-512/768/1024' key handle. The key is stored as a new symmetric-256 handle on every call, ready for crypto_decrypt; level defaults to the key's own. Use crypto_hybrid_kem_decapsulate for hybrid ciphertexts. Returns JSON {algorithm, keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        keyHandle: keyHandle("Handle of the ml-kem key."),
        ciphertext: hex(
          "Hex ciphertext from the crypto_kem_encapsulate result (1536, 2176, or 3136 hex characters for ML-KEM-512, 768, 1024).",
          3136,
          true,
        ),
        level: {
          type: "integer",
          description:
            "ML-KEM security level (512, 768, or 1024). Default is the level of the key behind keyHandle.",
          enum: ML_KEM_LEVELS,
        },
      },
      required: ["keyHandle", "ciphertext"],
    },
  },
  {
    name: "crypto_hybrid_kem_encapsulate",
    description: `Establish a 256-bit shared key with a recipient's X25519 and ML-KEM public keys, combining both key exchanges (RFC 9180/10024 style hybrid). The key is stored as a new symmetric-256 handle for crypto_encrypt; send x25519EphemeralPublic and mlKemCiphertext to the recipient, who recovers it with crypto_hybrid_kem_decapsulate. Use crypto_kem_encapsulate for ML-KEM alone, crypto_hybrid_kem_multi_encapsulate for several recipients. Returns JSON {algorithm (e.g. 'x25519-ml-kem-768'), x25519EphemeralPublic (hex), mlKemCiphertext (hex), keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        x25519PublicKey: hex(
          "Hex-encoded recipient X25519 public key (64 hex characters).",
          X25519_PUBLIC_KEY_HEX,
        ),
        mlKemPublicKey: hex(
          "Hex-encoded recipient ML-KEM public key (1600, 2368, or 3136 hex characters).",
          3136,
          true,
        ),
        level: {
          type: "integer",
          description:
            "ML-KEM security level (512, 768, or 1024). Default is 768.",
          enum: ML_KEM_LEVELS,
        },
      },
      required: ["x25519PublicKey", "mlKemPublicKey"],
    },
  },
  {
    name: "crypto_hybrid_kem_decapsulate",
    description: `Recipient side of crypto_hybrid_kem_encapsulate: combine the sender's x25519EphemeralPublic and mlKemCiphertext with your own 'x25519' and 'ml-kem-512/768/1024' key handles to recover the same 256-bit shared key the sender holds. The key is stored as a new symmetric-256 handle on every call, ready for crypto_decrypt; the level defaults to the ML-KEM key's own. Use crypto_kem_decapsulate for ML-KEM alone and crypto_hybrid_kem_multi_decapsulate for a multi-recipient key. Returns JSON {algorithm (e.g. 'x25519-ml-kem-768'), keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        x25519KeyHandle: keyHandle("Handle of the recipient X25519 key."),
        mlKemKeyHandle: keyHandle("Handle of the recipient ML-KEM key."),
        x25519EphemeralPublic: hex(
          "The x25519EphemeralPublic field of the crypto_hybrid_kem_encapsulate result (hex, 64 characters).",
          X25519_PUBLIC_KEY_HEX,
        ),
        mlKemCiphertext: hex(
          "The mlKemCiphertext field of the crypto_hybrid_kem_encapsulate result (hex; 1536, 2176, or 3136 characters).",
          3136,
          true,
        ),
        level: {
          type: "integer",
          description:
            "ML-KEM security level (512, 768, or 1024). Default is the level of the key behind mlKemKeyHandle.",
          enum: ML_KEM_LEVELS,
        },
      },
      required: [
        "x25519KeyHandle",
        "mlKemKeyHandle",
        "x25519EphemeralPublic",
        "mlKemCiphertext",
      ],
    },
  },
];

const SIGNATURE_TOOLS: MCPTool[] = [
  {
    name: "crypto_sign",
    description:
      "Sign a text string (its UTF-8 bytes) with a key handle; the scheme follows the key: ed25519 gives 'ed25519', rsa 'rsa-pss' (SHA-256, MGF1, digest-length salt), ecc 'ecdsa-sha256' ('ecdsa-sha384' on secp384r1, DER-encoded), ml-dsa-44/65/87 'ml-dsa-44/65/87', and hmac-sha256 an HMAC tag. Reads the key only and stores nothing. Check the result with crypto_verify; for an unkeyed digest use crypto_hash. Returns JSON {algorithm, signature (hex)}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        data: text("Text to sign; its UTF-8 bytes are signed."),
        keyHandle: keyHandle(
          "Handle of an ed25519, rsa, ecc, ml-dsa, or hmac-sha256 key.",
        ),
      },
      required: ["data", "keyHandle"],
    },
  },
  {
    name: "crypto_verify",
    description:
      "Check a hex signature from crypto_sign over the same text. Pass exactly one of publicKey (SPKI PEM for Ed25519, RSA or ECDSA, or the ML-DSA hex public key crypto_generate_key returns) or keyHandle (needed for HMAC); the scheme follows the key, as in crypto_sign. Private key PEMs are refused. Reads only and stores nothing. A signature that does not match is a normal result, not an error: Returns JSON {algorithm, valid (true or false)}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        data: text("The exact text that was signed."),
        signature: hex(
          "Hex signature: the signature field of the crypto_sign result.",
          MAX_KEY_LENGTH,
          true,
        ),
        publicKey: {
          type: "string",
          description:
            "Public key in SPKI PEM format or ML-DSA hex format. Private keys are refused.",
          minLength: 1,
          maxLength: MAX_KEY_LENGTH,
        },
        keyHandle: keyHandle(
          "Handle of an ed25519, rsa, ecc, ml-dsa, or hmac-sha256 key.",
        ),
      },
      required: ["data", "signature"],
    },
  },
  {
    name: "crypto_hash",
    description:
      "Compute an unkeyed digest of a text string with SHA-256 (default), SHA-384, SHA-512, SHA3-256 or BLAKE2b-512, for integrity checks and fingerprints. A digest proves nothing about who made the data: use crypto_sign and crypto_verify for that, or crypto_sign with an hmac-sha256 key for a keyed MAC. Reads and stores nothing on the server. Returns JSON {algorithm, digest, bytes}: digest is the lowercase hex of the digest, bytes its length in bytes (32 for sha256 and sha3-256, 48 for sha384, 64 for sha512 and blake2b512).",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        data: text(
          "Text to hash; its UTF-8 bytes are digested. To hash binary data, the caller must encode it as text first (the digest is then of that text).",
        ),
        algorithm: oneOf(
          "Digest algorithm. Default is 'sha256'.",
          HASH_ALGORITHMS,
        ),
      },
      required: ["data"],
    },
  },
];

const KMS_AND_AUDIT_TOOLS: MCPTool[] = [
  {
    name: "crypto_kms_wrap",
    description: `Wrap (encrypt) the symmetric-256 key behind keyHandle under a key-encryption key (KEK) named by keyId, so it can be kept outside the server; crypto_kms_unwrap reverses it. Only provider 'local' works: an in-process KEK created on the first wrap for each keyId (at most ${MAX_KEK_LABELS} keyIds), never exported and lost on restart, so a wrapped key cannot be unwrapped after the server restarts. No network call. Returns JSON {provider, keyId, status ('wrapped'), wrappedKey (hex)}.`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        provider: KMS_PROVIDER,
        keyId: KEK_LABEL,
        keyHandle: keyHandle("Handle of the symmetric-256 DEK to wrap."),
      },
      required: ["provider", "keyId", "keyHandle"],
    },
  },
  {
    name: "crypto_kms_unwrap",
    description: `Reverse crypto_kms_wrap: decrypt wrappedKey with the KEK named by keyId in this server process and store the recovered key as a new symmetric-256 handle (the key itself is never returned), ready for crypto_decrypt. Fails if keyId was never used to wrap in this process (KEKs do not survive a restart) or the key was wrapped under another keyId. Only provider 'local' works; no network call. Returns JSON {provider, keyId, status ('unwrapped'), keyHandle}. ${HANDLE_NOTE}`,
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        provider: KMS_PROVIDER,
        keyId: KEK_LABEL,
        wrappedKey: hex(
          "The wrappedKey field (hex) of a crypto_kms_wrap result made with the same keyId.",
          1024,
          true,
        ),
      },
      required: ["provider", "keyId", "wrappedKey"],
    },
  },
  {
    name: "crypto_audit_cbom",
    description:
      "Rate a comma-separated list of algorithm names by what a quantum computer does to them, and return the result as a CycloneDX 1.6 Cryptographic Bill of Materials (CBOM). It matches the names you pass, trimmed and uppercased; it does not scan code, keys or this server, and changes nothing. Use crypto_inspect_key to examine a key instead. Each name gets a quantum class: 'quantum-resistant' (ML-KEM, ML-DSA, SLH-DSA, Kyber), 'vulnerable' to Shor's algorithm (RSA, ECDSA, ECDH, Ed25519, X25519, DH), 'reduced' by Grover's algorithm (AES-128), 'not-vulnerable' (AES-192, AES-256, ChaCha20-Poly1305, SHA-256/384/512, SHA3-256/384/512, HMAC-SHA256/384/512), 'broken' (exactly MD5, SHA-1, DES, 3DES or RC4), or 'unknown'. Returns a CycloneDX JSON document {bomFormat ('CycloneDX'), specVersion ('1.6'), serialNumber (urn:uuid, new on every call), version (1), metadata {timestamp, tools}, components: [{type ('cryptographic-asset'), name, cryptoProperties {assetType ('algorithm'), algorithmProperties {primitive, parameterSetIdentifier (when the name carries one), nistQuantumSecurityLevel (0 to 5, when known)}}, properties [{name 'crypto-service:quantum-class', value}]}], properties: [{name, value}] (counts as strings: 'crypto-service:total' and one 'crypto-service:<class>' per class)}.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        algorithms: {
          type: "string",
          description:
            "Comma-separated algorithm names, matched case-insensitively, e.g. 'RSA-2048,AES-256-GCM,ML-KEM-768,SHA-1'. Empty entries are skipped.",
          maxLength: 4096,
        },
      },
      required: ["algorithms"],
    },
  },
];

/**
 * JSON-schema definitions of every tool exposed by the MCP server, with
 * their titles and behaviour annotations (see annotations.ts).
 */
export const TOOLS: MCPTool[] = [
  ...KEY_TOOLS,
  ...CIPHER_TOOLS,
  ...STREAM_TOOLS,
  ...SIGNATURE_TOOLS,
  ...KMS_AND_AUDIT_TOOLS,
].map((tool) => ({ ...tool, ...annotationsFor(tool.name) }));
