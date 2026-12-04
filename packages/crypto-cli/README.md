<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->

<p align="center">
  <img src="https://raw.githubusercontent.com/sebastienrousseau/crypto-service/main/assets/crypto-cli-logo.svg" alt="crypto-cli logo" width="360" />
</p>

<h1 align="center">@sebastienrousseau/crypto-cli</h1>

<p align="center">
  Post-quantum cryptography from the terminal: hash files, generate ML-KEM, ML-DSA and Ed25519 keys, encrypt, sign and verify, HPKE, Argon2id and CBOM scans, or pick from an interactive menu.
</p>

<p align="center">
  <a href="https://github.com/sebastienrousseau/crypto-service/actions"><img src="https://img.shields.io/github/actions/workflow/status/sebastienrousseau/crypto-service/ci.yml?branch=main&style=for-the-badge&logo=github" alt="Build" /></a>
  <a href="https://coveralls.io/github/sebastienrousseau/crypto-service?branch=main"><img src="https://img.shields.io/coveralls/github/sebastienrousseau/crypto-service?branch=main&style=for-the-badge" alt="Coverage" /></a>
  <a href="https://www.npmjs.com/package/@sebastienrousseau/crypto-cli"><img src="https://img.shields.io/npm/v/@sebastienrousseau/crypto-cli.svg?style=for-the-badge&color=f14041&logo=npm" alt="Registry" /></a>
  <a href="https://sebastienrousseau.github.io/crypto-service/"><img src="https://img.shields.io/badge/docs-TypeDoc-blue.svg?style=for-the-badge&labelColor=555555&logo=typescript" alt="Docs" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/sebastienrousseau/crypto-service" title="ossf-scorecard"><img src="https://img.shields.io/badge/OpenSSF-Scorecard-blue?style=for-the-badge&logo=openssf" alt="OpenSSF Scorecard" /></a>
  <a href="https://github.com/sebastienrousseau/crypto-service/blob/main/LICENSE-APACHE"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg?style=for-the-badge" alt="License: Apache-2.0 OR MIT" /></a>
  <a href="https://github.com/sebastienrousseau/crypto-service/blob/main/docs/POLICIES.md"><img src="https://img.shields.io/badge/Node.js-%3E%3D22-93450a.svg?style=for-the-badge&logo=node.js" alt="Node.js 22 or newer" /></a>
</p>

---

## Contents

**Getting started**

- [Install](#install) — installation via pnpm, npm, or yarn
- [Requirements](#requirements) — runtime floor and environment prerequisites
- [Quick Start](#quick-start) — minimal working usage sample

**The Crypto Service ecosystem**

- [The Crypto Service ecosystem](#the-crypto-service-ecosystem) — full 18-package suite overview

**Package reference**

- [Reference & Usage](#overview) — features, configuration, and capabilities
- [Examples](#examples) — runnable sample code

**Operational**

- [Development](#development) — build, lint, format, and test targets
- [Security](#security) — vulnerability disclosure and cryptographic invariants
- [Documentation](#documentation) — TypeDoc API docs and ecosystem guides
- [Stability guarantees](#stability-guarantees) — SemVer axis and release policy
- [License](#license)

---

## Install

```bash
pnpm add @sebastienrousseau/crypto-cli
# or
npm install @sebastienrousseau/crypto-cli
# or
yarn add @sebastienrousseau/crypto-cli
```

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Requirements

- **Node.js**: `^22.0.0` or `>=24.0.0` (active and maintenance LTS releases)
- **Package Manager**: `pnpm >=9` (recommended) or `npm >=10`
- **TypeScript**: `>=5.0` (when compiling with TypeScript)

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Quick Start

Run a subcommand, for scripts and CI:

```bash
crypto-cli hash --json < file.txt
crypto-cli hash --algorithm blake3 file.txt
crypto-cli cbom scan src --output cbom.json

openssl rand -hex 32 > secret.key && chmod 600 secret.key
crypto-cli encrypt --key-file secret.key file.txt > file.txt.sealed
crypto-cli decrypt --key-file secret.key file.txt.sealed > file.txt.out

crypto-cli keygen --algorithm ed25519 --json > signer.json && chmod 600 signer.json
crypto-cli sign --key-file signer.json file.txt > file.txt.sig
crypto-cli verify --key-file signer.json --signature-file file.txt.sig file.txt
```

Run it with no arguments in a terminal for the interactive menu:

```bash
cryptocli
```

You will be presented with a selection prompt:

```
? Select a function to execute.

  Generate         -- Generate a new OpenPGP key pair
  Encrypt          -- Encrypt a message (OpenPGP)
  Decrypt          -- Decrypt a message (OpenPGP)
  Modern Keygen    -- Generate keys (Ed25519, ML-DSA, ML-KEM, etc.)
  Modern Hash      -- Hash data (SHA-2, SHA-3, BLAKE2b, BLAKE3)
  Modern Encrypt   -- Encrypt (XChaCha20, AES-GCM, AES-GCM-SIV)
  Modern Sign      -- Sign/verify (Ed25519, ECDSA, Schnorr, ML-DSA)
  Password Hash    -- Hash/verify passwords (Argon2id/i/d)
  Help             -- Get help on a command
```

Use arrow keys to navigate, then press Enter to select a command.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## The Crypto Service ecosystem

Crypto Service provides a complete cryptography stack across 14 specialized packages:

| Package                                                                                                                                   | Role             | Description                                                                                                                        |
| :---------------------------------------------------------------------------------------------------------------------------------------- | :--------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| [`@sebastienrousseau/crypto-api`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-api)                      | API docs         | Postman collection types and a Postman-to-Markdown converter; the server's API contract is its OpenAPI document.                   |
| [`@sebastienrousseau/crypto-benchmarks`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-benchmarks)        | Benchmarks       | Benchmarks comparing classical and post-quantum cryptography: ops/sec, latency and throughput.                                     |
| [`@sebastienrousseau/crypto-cbom`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-cbom)                    | CBOM             | Cryptographic Bill of Materials generator and auditor (CycloneDX 1.6, SPDX 3.0).                                                   |
| **[`@sebastienrousseau/crypto-cli`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-cli)** _(this package)_ | **Terminal CLI** | **Command-line interface: hashing, key generation, encryption, signing, HPKE, Argon2id and CBOM scans, with an interactive menu.** |
| [`@sebastienrousseau/crypto-edge`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-edge)                    | Edge Runtime     | Edge-runtime cryptographic operations using the Web Crypto API, optimized for Cloudflare Workers, Vercel Edge, and Deno.           |
| [`@sebastienrousseau/crypto-kms`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-kms)                      | Cloud KMS        | Unified KMS interface: AWS KMS, Google Cloud KMS, Vault Transit and local providers; Azure is a stub.                              |
| [`@sebastienrousseau/crypto-lib`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-lib)                      | Core Library     | Core library: post-quantum ML-KEM, ML-DSA and SLH-DSA, plus classical, modern and OpenPGP cryptography for TypeScript.             |
| [`@sebastienrousseau/crypto-lsp`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-lsp)                      | IDE Analysis     | Language server that flags weak and quantum-vulnerable cryptography in the editor, with quick fixes.                               |
| [`@sebastienrousseau/crypto-mcp`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-mcp)                      | AI Agents        | Model Context Protocol server exposing cryptography tools to AI assistants and agents.                                             |
| [`@sebastienrousseau/crypto-middleware`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-middleware)        | Middleware       | Cryptographic middleware for Express and Fastify: decrypt requests, encrypt responses, verify HMAC signatures and JWTs.            |
| [`@sebastienrousseau/crypto-prisma`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-prisma)                | ORM Adapter      | Transparent field-level encryption extension for Prisma Client, using XChaCha20-Poly1305.                                          |
| [`@sebastienrousseau/crypto-react`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-react)                  | React Hooks      | React hooks and context provider for client-side cryptographic operations with zero boilerplate.                                   |
| [`@sebastienrousseau/crypto-sdk`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-sdk)                      | Client SDK       | A zero-dependency, typed HTTP client for the Crypto Service REST API, with full post-quantum support.                              |
| [`@sebastienrousseau/crypto-server`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-server)                | HTTP API         | A hardened Fastify REST API for cryptographic operations, with rate limiting, OpenAPI schemas, and post-quantum endpoints.         |
| [`@sebastienrousseau/crypto-testing`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-testing)              | Test Support     | Deterministic keys, fast mocks, and test fixtures for crypto-lib                                                                   |
| [`@sebastienrousseau/crypto-typeorm`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-typeorm)              | ORM Adapter      | TypeORM column-level encryption with a single decorator, powered by crypto-lib.                                                    |
| [`@sebastienrousseau/crypto-vue`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-vue)                      | Vue Composables  | Vue 3 composables for client-side cryptography                                                                                     |
| [`@sebastienrousseau/crypto-wasm`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-wasm)                    | Acceleration     | Placeholder for a WebAssembly accelerator; no WebAssembly module ships yet.                                                        |

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Overview

crypto-cli is the command-line interface for the Crypto Service
Suite. It offers both legacy OpenPGP commands (key generation,
encryption, decryption, signing, verification, revocation) and
modern v2 commands using `@noble/*` primitives with post-quantum
algorithm support. Hashing, key generation, symmetric encryption,
signing, password hashing and CBOM scan and audit also run as
non-interactive subcommands with JSON output; every operation is
available from the interactive menu.

<p align="right"><a href="#contents">Back to Top</a></p>

## Commands Reference

### Legacy Commands (OpenPGP)

| Command    | Description                                                    |
| :--------- | :------------------------------------------------------------- |
| `Generate` | Generate a new OpenPGP key pair (RSA or ECC)                   |
| `Encrypt`  | Encrypt a message using public keys, passwords, or both        |
| `Decrypt`  | Decrypt a message with a private key, session key, or password |
| `Sign`     | Sign a message with an OpenPGP private key                     |
| `Verify`   | Verify signatures of a cleartext signed message                |
| `Revoke`   | Revoke an OpenPGP key with a reason                            |
| `Reformat` | Reformat signature packets and rewrap a key object             |
| `Session`  | Generate a new session key object from public key preferences  |

### Modern Commands (v2)

| Command          | Description                                                 |
| :--------------- | :---------------------------------------------------------- |
| `Modern Keygen`  | Generate key pairs for 12 algorithms including post-quantum |
| `Modern Hash`    | Hash data with 7 algorithms (SHA-2, SHA-3, BLAKE)           |
| `Modern Encrypt` | Encrypt/decrypt with 5 AEAD ciphers                         |
| `Modern Sign`    | Sign and verify with 8 algorithms including ML-DSA          |
| `Password Hash`  | Hash and verify passwords with 3 Argon2 variants            |

### Non-interactive commands

With arguments, `crypto-cli` runs a subcommand instead of the menu:

- `--json` prints the result as one line of JSON on stdout, and
  nothing else goes to stdout.
- A command that takes a file reads standard input when the file is
  omitted or `-`.
- Errors, usage and notes go to stderr.
- Exit codes: `0` success, `1` the operation failed (unreadable input,
  a cryptographic error, a wrong key or modified ciphertext, a
  signature or password that does not verify, an invalid CBOM, a CBOM
  audit with status `FAIL`), `2` usage error (unknown command or
  option, missing or invalid argument, no key or password source, key
  and data both on standard input).
- With no arguments, the interactive menu starts only when stdin and
  stdout are both terminals; otherwise usage goes to stderr and the
  exit code is `2`.

Keys and passwords are never command-line values, which other users
can see in the process list and shells keep in their history:

- `encrypt`, `decrypt`, `sign` and `verify` read the key from
  `--key-file <path>`, or from standard input with `--key-stdin`, in
  which case the data must be a file argument (a run with both on
  standard input exits `2`). `password hash` and `password verify`
  take `--password-file <path>` or `--password-stdin` in the same way
  (one trailing line break is ignored), and otherwise ask for the
  password with a hidden prompt when standard input is a terminal
  (twice for `password hash`).
- `encrypt` and `decrypt` use XChaCha20-Poly1305 (crypto-lib's
  secretbox). The key is 32 bytes, written as 64 hexadecimal
  characters or raw. `encrypt` prints base64 of the 24-byte nonce,
  the ciphertext and the 16-byte tag; `decrypt` reads that or the
  `encrypt --json` line and writes the plaintext bytes unchanged
  (base64 in its `--json` output).
- `sign` reads a key pair saved from `keygen --json` (Ed25519,
  Ed448, P-256, P-384 or ML-DSA) and prints the signature in hex.
  `verify` reads the same file, or JSON with only `algorithm` and
  `publicKey`, and prints `valid` or `invalid` (`{"valid": ...}` with
  `--json`), exiting `1` when the signature does not verify.
- `password hash` uses Argon2id with crypto-lib's defaults (t=3,
  m=64 MiB, p=4) and prints a PHC string; `password verify` reads it
  from a file or standard input.
- On Linux and macOS, a secret file that its group or other users can
  read gets a warning on stderr (`chmod 600` it); the command still
  runs, because secrets mounted by container platforms are often
  group- or world-readable. Windows has no such mode bits, so nothing
  is checked there.

The reference below is generated from the command definitions
(`pnpm run readme:usage`); a test fails when it is out of date.

<!-- cli-usage:start (generated: pnpm run readme:usage) -->

#### `crypto-cli`

```text
Usage: crypto-cli [options] [command]

Cryptographic operations from the command line. Run without arguments in a
terminal for the interactive menu.

Options:
  -V, --version             print the version
  -h, --help                print help

Commands:
  hash [options] [file]     Hash a file, or standard input when no file is given
  keygen [options]          Generate a key pair (the private key is printed to
                            stdout)
  encrypt [options] [file]  Encrypt with XChaCha20-Poly1305 and print the sealed
                            box as base64
  decrypt [options] [file]  Decrypt the output of encrypt; exits 1 on a wrong
                            key or modified input
  sign [options] [file]     Sign a file with a key pair from keygen --json and
                            print the signature in hex
  verify [options] [file]   Verify a signature from sign; exits 1 when it is not
                            valid
  password                  Hash or verify a password (Argon2id)
  cbom                      Generate or audit a Cryptographic Bill of Materials
  stream                    Post-quantum hybrid streaming AEAD operations
  opaque                    OPAQUE zero-knowledge password authentication (RFC
                            9807)
  hpke                      Hybrid Public Key Encryption (HPKE RFC 9180 and PQ
                            hybrid)
  kms                       Key Management Service (KMS) operations across
                            native cloud providers
```

#### `crypto-cli hash`

```text
Usage: crypto-cli hash [options] [file]

Hash a file, or standard input when no file is given

Arguments:
  file                    file to hash; '-' or omitted reads standard input

Options:
  -a, --algorithm <name>  hash algorithm (choices: "sha256", "sha384", "sha512",
                          "sha3-256", "sha3-512", "blake2b", "blake3", default:
                          "sha256")
  --json                  print the result as one line of JSON
  -h, --help              print help
```

#### `crypto-cli keygen`

```text
Usage: crypto-cli keygen [options]

Generate a key pair (the private key is printed to stdout)

Options:
  -a, --algorithm <name>  key algorithm (choices: "ed25519", "x25519", "ed448",
                          "x448", "p256", "p384", "ml-kem-512", "ml-kem-768",
                          "ml-kem-1024", "ml-dsa-44", "ml-dsa-65", "ml-dsa-87")
  --kid <id>              key ID (default: thumbprint of the public key)
  --use <use>             intended key usage (choices: "sig", "enc")
  --json                  print the key pair as one line of JSON
  -h, --help              print help
```

#### `crypto-cli encrypt`

```text
Usage: crypto-cli encrypt [options] [file]

Encrypt with XChaCha20-Poly1305 and print the sealed box as base64

Arguments:
  file               file to encrypt; '-' or omitted reads standard input

Options:
  --key-file <path>  read the key from a file: 32 bytes, as 64 hex characters or
                     raw
  --key-stdin        read the key from standard input (the data must then be a
                     file argument)
  --json             print the result as one line of JSON
  -h, --help         print help
```

#### `crypto-cli decrypt`

```text
Usage: crypto-cli decrypt [options] [file]

Decrypt the output of encrypt; exits 1 on a wrong key or modified input

Arguments:
  file               output of encrypt (base64 or its --json line); '-' or
                     omitted reads standard input

Options:
  --key-file <path>  read the key from a file: 32 bytes, as 64 hex characters or
                     raw
  --key-stdin        read the key from standard input (the data must then be a
                     file argument)
  --json             print the result as one line of JSON
  -h, --help         print help
```

#### `crypto-cli sign`

```text
Usage: crypto-cli sign [options] [file]

Sign a file with a key pair from keygen --json and print the signature in hex

Arguments:
  file               file to sign; '-' or omitted reads standard input

Options:
  --key-file <path>  read the key pair from a file: keygen --json output
                     (ed25519, ed448, p256, p384, ml-dsa-44, ml-dsa-65,
                     ml-dsa-87)
  --key-stdin        read the key pair from standard input (the data must then
                     be a file argument)
  --json             print the result as one line of JSON
  -h, --help         print help
```

#### `crypto-cli verify`

```text
Usage: crypto-cli verify [options] [file]

Verify a signature from sign; exits 1 when it is not valid

Arguments:
  file                     file to verify; '-' or omitted reads standard input

Options:
  --key-file <path>        read the public key from a file: keygen --json
                           output, or JSON with algorithm and publicKey
  --key-stdin              read the public key from standard input (the data
                           must then be a file argument)
  --signature <hex>        the signature, in hex
  --signature-file <path>  read the signature from a file (sign output or its
                           --json line)
  --json                   print the result as one line of JSON
  -h, --help               print help
```

#### `crypto-cli password`

```text
Usage: crypto-cli password [options] [command]

Hash or verify a password (Argon2id)

Options:
  -h, --help               print help

Commands:
  hash [options]           Hash a password with Argon2id (crypto-lib defaults:
                           t=3, m=64 MiB, p=4) and print its PHC string
  verify [options] [file]  Check a password against a PHC string; exits 1 when
                           it does not match
```

#### `crypto-cli password hash`

```text
Usage: crypto-cli password hash [options]

Hash a password with Argon2id (crypto-lib defaults: t=3, m=64 MiB, p=4) and
print its PHC string

Options:
  --password-file <path>  read the password from a file: one trailing line break
                          is ignored
  --password-stdin        read the password from standard input
  --json                  print the result as one line of JSON
  -h, --help              print help
```

#### `crypto-cli password verify`

```text
Usage: crypto-cli password verify [options] [file]

Check a password against a PHC string; exits 1 when it does not match

Arguments:
  file                    PHC string (password hash output or its --json line);
                          '-' or omitted reads standard input

Options:
  --password-file <path>  read the password from a file: one trailing line break
                          is ignored
  --password-stdin        read the password from standard input (the data must
                          then be a file argument)
  --json                  print the result as one line of JSON
  -h, --help              print help
```

#### `crypto-cli cbom`

```text
Usage: crypto-cli cbom [options] [command]

Generate or audit a Cryptographic Bill of Materials

Options:
  -h, --help                  print help

Commands:
  scan [options] [directory]  Scan source code and print its CBOM
  audit [options] [file]      Validate and audit a CBOM; exits 1 when the audit
                              status is FAIL
```

#### `crypto-cli cbom scan`

```text
Usage: crypto-cli cbom scan [options] [directory]

Scan source code and print its CBOM

Arguments:
  directory              directory or file to scan (default: ".")

Options:
  -f, --format <format>  CBOM standard (choices: "cyclonedx", "spdx", default:
                         "cyclonedx")
  -o, --output <file>    write the CBOM to a file, not stdout
  --json                 print the CBOM as one line of JSON
  -h, --help             print help
```

#### `crypto-cli cbom audit`

```text
Usage: crypto-cli cbom audit [options] [file]

Validate and audit a CBOM; exits 1 when the audit status is FAIL

Arguments:
  file                 CBOM JSON file; '-' or omitted reads standard input

Options:
  -o, --output <file>  write the audit report to a file, not stdout
  --json               print the audit report as one line of JSON
  -h, --help           print help
```

#### `crypto-cli stream`

```text
Usage: crypto-cli stream [options] [command]

Post-quantum hybrid streaming AEAD operations

Options:
  -h, --help                      print help

Commands:
  encrypt [options] [file]        Encrypt with post-quantum hybrid STREAM AEAD
                                  (X25519 + ML-KEM-768)
  decrypt [options] [file]        Decrypt post-quantum hybrid STREAM ciphertext;
                                  exits 1 on error
  multi-encrypt [options] [file]  Encrypt for multiple recipients with
                                  post-quantum hybrid STREAM AEAD
  multi-decrypt [options] [file]  Decrypt multi-recipient post-quantum hybrid
                                  STREAM ciphertext; exits 1 on error
  help [command]                  display help for command
```

#### `crypto-cli stream encrypt`

```text
Usage: crypto-cli stream encrypt [options] [file]

Encrypt with post-quantum hybrid STREAM AEAD (X25519 + ML-KEM-768)

Arguments:
  file                       file to encrypt; '-' or omitted reads standard
                             input

Options:
  -x, --x25519-public <hex>  recipient X25519 public key (hex)
  -m, --ml-kem-public <hex>  recipient ML-KEM-768 public key (hex)
  -c, --chunk-size <bytes>   chunk size in bytes (minimum 64, default 65536)
  --json                     print the result as one line of JSON
  -h, --help                 print help
```

#### `crypto-cli stream decrypt`

```text
Usage: crypto-cli stream decrypt [options] [file]

Decrypt post-quantum hybrid STREAM ciphertext; exits 1 on error

Arguments:
  file                       output of stream encrypt (base64 or its --json
                             line)

Options:
  -x, --x25519-secret <hex>  recipient X25519 secret key (hex)
  -m, --ml-kem-secret <hex>  recipient ML-KEM-768 secret key (hex)
  -c, --chunk-size <bytes>   chunk size in bytes
  --json                     print the result as one line of JSON
  -h, --help                 print help
```

#### `crypto-cli stream multi-encrypt`

```text
Usage: crypto-cli stream multi-encrypt [options] [file]

Encrypt for multiple recipients with post-quantum hybrid STREAM AEAD

Arguments:
  file                             file to encrypt; '-' or omitted reads
                                   standard input

Options:
  -r, --recipients <json-or-path>  JSON array string or file path containing
                                   recipient public key descriptors
  -c, --chunk-size <bytes>         chunk size in bytes (minimum 1024, default
                                   65536)
  --json                           print the result as one line of JSON
  -h, --help                       print help
```

#### `crypto-cli stream multi-decrypt`

```text
Usage: crypto-cli stream multi-decrypt [options] [file]

Decrypt multi-recipient post-quantum hybrid STREAM ciphertext; exits 1 on error

Arguments:
  file                       output of stream multi-encrypt (base64 or its
                             --json line)

Options:
  -x, --x25519-secret <hex>  recipient X25519 secret key (hex)
  -m, --ml-kem-secret <hex>  recipient ML-KEM-768 secret key (hex)
  -i, --recipient-id <id>    optional recipient identifier for direct slot
                             lookup
  -c, --chunk-size <bytes>   chunk size in bytes
  --json                     print the result as one line of JSON
  -h, --help                 print help
```

#### `crypto-cli opaque`

```text
Usage: crypto-cli opaque [options] [command]

OPAQUE zero-knowledge password authentication (RFC 9807)

Options:
  -h, --help               print help

Commands:
  setup [options]          Generate server long-term keys and fake record
  register [options] <id>  Register a password with an OPAQUE server
  login [options] <id>     Authenticate against an OPAQUE server
```

#### `crypto-cli opaque setup`

```text
Usage: crypto-cli opaque setup [options]

Generate server long-term keys and fake record

Options:
  -s, --suite <name>  ciphersuite (choices: "P256-SHA256",
                      "ristretto255-SHA512", default: "P256-SHA256")
  --json              print result as JSON
  -h, --help          print help
```

#### `crypto-cli opaque register`

```text
Usage: crypto-cli opaque register [options] <id>

Register a password with an OPAQUE server

Options:
  -u, --server-url <url>  server base URL
  -s, --suite <name>      ciphersuite (choices: "P256-SHA256",
                          "ristretto255-SHA512", default: "P256-SHA256")
  --json                  print result as JSON
  --password-file <path>  read the password from a file: one trailing line break
                          is ignored
  --password-stdin        read the password from standard input
  -h, --help              print help
```

#### `crypto-cli opaque login`

```text
Usage: crypto-cli opaque login [options] <id>

Authenticate against an OPAQUE server

Options:
  -u, --server-url <url>  server base URL
  -s, --suite <name>      ciphersuite (choices: "P256-SHA256",
                          "ristretto255-SHA512", default: "P256-SHA256")
  --json                  print result as JSON
  --password-file <path>  read the password from a file: one trailing line break
                          is ignored
  --password-stdin        read the password from standard input
  -h, --help              print help
```

#### `crypto-cli hpke`

```text
Usage: crypto-cli hpke [options] [command]

Hybrid Public Key Encryption (HPKE RFC 9180 and PQ hybrid)

Options:
  -h, --help             print help

Commands:
  keygen [options]       Generate an HPKE key pair
  seal [options] [file]  Encrypt a message using HPKE
  open [options] [file]  Decrypt an HPKE ciphertext
  help [command]         display help for command
```

#### `crypto-cli hpke keygen`

```text
Usage: crypto-cli hpke keygen [options]

Generate an HPKE key pair

Options:
  -k, --kem <kem>  key encapsulation mechanism (choices: "x-wing",
                   "x25519-ml-kem-768", "x25519", "p256", default: "x-wing")
  --json           print key pair as JSON
  -h, --help       print help
```

#### `crypto-cli hpke seal`

```text
Usage: crypto-cli hpke seal [options] [file]

Encrypt a message using HPKE

Options:
  -p, --public-key <hex>  recipient public key (hex)
  -k, --kem <kem>         key encapsulation mechanism (choices: "x-wing",
                          "x25519-ml-kem-768", "x25519", "p256", default:
                          "x-wing")
  -a, --aead <aead>       authenticated encryption algorithm (choices:
                          "chacha20-poly1305", "aes-128-gcm", default:
                          "chacha20-poly1305")
  --info <info>           application-supplied info string
  --aad <aad>             additional authenticated data
  --json                  print ciphertext and encapsulated key as JSON
  -h, --help              print help
```

#### `crypto-cli hpke open`

```text
Usage: crypto-cli hpke open [options] [file]

Decrypt an HPKE ciphertext

Options:
  -s, --secret-key <hex>        recipient private key (hex)
  -e, --encapsulated-key <hex>  encapsulated key (hex)
  -k, --kem <kem>               key encapsulation mechanism (choices: "x-wing",
                                "x25519-ml-kem-768", "x25519", "p256", default:
                                "x-wing")
  -a, --aead <aead>             authenticated encryption algorithm (choices:
                                "chacha20-poly1305", "aes-128-gcm", default:
                                "chacha20-poly1305")
  --info <info>                 application-supplied info string
  --aad <aad>                   additional authenticated data
  --json                        print plaintext and hex as JSON
  -h, --help                    print help
```

#### `crypto-cli kms`

```text
Usage: crypto-cli kms [options] [command]

Key Management Service (KMS) operations across native cloud providers

Options:
  -h, --help                   print help

Commands:
  create-key [options]         Create a new managed key in KMS
  generate-data-key [options]  Generate a Data Encryption Key (DEK) via KMS
  wrap [options] [file]        Wrap (encrypt) a key using a KMS key
  unwrap [options] [file]      Unwrap a wrapped key using a KMS key
  encrypt [options] [file]     Encrypt data using a KMS key
  decrypt [options] [file]     Decrypt ciphertext using a KMS key
  help [command]               display help for command
```

#### `crypto-cli kms create-key`

```text
Usage: crypto-cli kms create-key [options]

Create a new managed key in KMS

Options:
  -a, --algorithm <alg>  Key algorithm (default: "aes-256-gcm")
  -u, --usage <usage>    Key usage (choices: "encrypt", "sign", "wrap", default:
                         "encrypt")
  -p, --provider <name>  KMS provider (local, aws, gcp, vault, azure) (default:
                         "local")
  --json                 Emit output as JSON
  -h, --help             print help
```

#### `crypto-cli kms generate-data-key`

```text
Usage: crypto-cli kms generate-data-key [options]

Generate a Data Encryption Key (DEK) via KMS

Options:
  -k, --key-id <id>      Key ID
  -s, --key-spec <spec>  Key spec (e.g. AES_256) (default: "AES_256")
  -p, --provider <name>  KMS provider (default: "local")
  --json                 Emit output as JSON
  -h, --help             print help
```

#### `crypto-cli kms wrap`

```text
Usage: crypto-cli kms wrap [options] [file]

Wrap (encrypt) a key using a KMS key

Options:
  -k, --key-id <id>      Wrapping Key ID
  -w, --key <hex>        Raw key material to wrap
  -p, --provider <name>  KMS provider (default: "local")
  --json                 Emit output as JSON
  -h, --help             print help
```

#### `crypto-cli kms unwrap`

```text
Usage: crypto-cli kms unwrap [options] [file]

Unwrap a wrapped key using a KMS key

Options:
  -k, --key-id <id>        Wrapping Key ID
  -w, --wrapped-key <str>  Wrapped key string
  -p, --provider <name>    KMS provider (default: "local")
  --json                   Emit output as JSON
  -h, --help               print help
```

#### `crypto-cli kms encrypt`

```text
Usage: crypto-cli kms encrypt [options] [file]

Encrypt data using a KMS key

Options:
  -k, --key-id <id>      Key ID
  -d, --data <text>      Plaintext data to encrypt
  -p, --provider <name>  KMS provider (default: "local")
  --json                 Emit output as JSON
  -h, --help             print help
```

#### `crypto-cli kms decrypt`

```text
Usage: crypto-cli kms decrypt [options] [file]

Decrypt ciphertext using a KMS key

Options:
  -k, --key-id <id>       Key ID
  -c, --ciphertext <str>  Ciphertext to decrypt
  -p, --provider <name>   KMS provider (default: "local")
  --json                  Emit output as JSON
  -h, --help              print help
```

<!-- cli-usage:end -->

<p align="right"><a href="#contents">Back to Top</a></p>

## Configuration

The CLI respects the following environment variables:

| Variable             | Default      | Description                               |
| :------------------- | :----------- | :---------------------------------------- |
| `CRYPTO_KEY_DIR`     | `./keys`     | Directory for reading key files           |
| `CRYPTO_DATA_DIR`    | `./data`     | Directory for reading data files          |
| `CRYPTO_KEY_OUT_DIR` | `./keys/out` | Directory for writing generated key files |

```bash
export CRYPTO_KEY_DIR="$HOME/.crypto/keys"
export CRYPTO_DATA_DIR="$HOME/.crypto/data"
export CRYPTO_KEY_OUT_DIR="$HOME/.crypto/keys/out"
cryptocli
```

<p align="right"><a href="#contents">Back to Top</a></p>

## Examples

Runnable shell scripts are provided in the [`examples/`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-cli/examples)
directory:

| Category   | Example                             | Purpose                                   |
| :--------- | :---------------------------------- | :---------------------------------------- |
| Keygen     | [keygen.sh](examples/keygen.sh)     | Generate Ed25519, P-256, and ML-KEM keys  |
| Hashing    | [hash.sh](examples/hash.sh)         | Hash data with various algorithms         |
| Encryption | [encrypt.sh](examples/encrypt.sh)   | Encrypt and decrypt with modern ciphers   |
| Signing    | [sign.sh](examples/sign.sh)         | Sign and verify with modern algorithms    |
| Passwords  | [password.sh](examples/password.sh) | Hash and verify passwords with Argon2     |
| Legacy     | [legacy.sh](examples/legacy.sh)     | Legacy OpenPGP key generation and signing |

Run any example:

```bash
bash examples/keygen.sh
```

<p align="right"><a href="#contents">Back to Top</a></p>

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Development

```bash
pnpm --filter @sebastienrousseau/crypto-cli run build
pnpm --filter @sebastienrousseau/crypto-cli run test
pnpm --filter @sebastienrousseau/crypto-cli run lint
pnpm --filter @sebastienrousseau/crypto-cli run format
```

All 18 packages in the Crypto Service workspace maintain a **100% coverage floor** across statements, branches, functions, and lines.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Security

Report vulnerabilities privately via [GitHub Security Advisories](https://github.com/sebastienrousseau/crypto-service/security/advisories) or according to [`SECURITY.md`](../../SECURITY.md). Never report security issues publicly.

Cryptographic operations use the `@noble/*` libraries, Node.js `crypto` and OpenPGP.js. `@noble/post-quantum` has not been independently audited and does not guarantee constant-time execution, and no module in this suite is FIPS 140-3 validated. Key zeroization is limited: JavaScript strings and garbage-collected buffers cannot be reliably wiped. See [`SECURITY.md`](../../SECURITY.md).

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Documentation

- [Full Suite Documentation](https://sebastienrousseau.github.io/crypto-service/)
- [API Reference (TypeDoc)](https://sebastienrousseau.github.io/crypto-service/)
- [Developer Guide](../../DEVELOPMENT.md)
- [Security Policy](../../SECURITY.md)
- [Architecture & Design](../../ARCHITECTURE.md)

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Stability guarantees

Versions advance strictly one step at a time on the `0.0.x` line (`v0.0.1` → `v0.0.2` → `v0.0.3` ... → `v0.0.999` → `v0.1.0`). Work for every release iteration begins on a dedicated `feat/v<version>` branch.

All 18 packages in the workspace move in lockstep. Public API signatures, cipher output formats, and serialization schemas are strictly versioned. Breaking changes to serialized formats or algorithm defaults are considered major breaking changes. Minimum toolchain upgrades (e.g. Node.js LTS floor) are governed by [POLICIES.md](../../docs/POLICIES.md).

<p align="right"><a href="#contents">Back to Top</a></p>

---

## License

Dual-licensed under [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) or [MIT](https://opensource.org/licenses/MIT), at your option.

Copyright (c) 2022-2026 Sebastien Rousseau and The Crypto Service Suite contributors.

<p align="right"><a href="#contents">Back to Top</a></p>
