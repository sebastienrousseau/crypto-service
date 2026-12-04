<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->

<p align="center">
  <img src="https://raw.githubusercontent.com/sebastienrousseau/crypto-service/main/assets/crypto-typeorm-logo.svg" alt="crypto-typeorm logo" width="360" />
</p>

<h1 align="center">@sebastienrousseau/crypto-typeorm</h1>

<p align="center">
  TypeORM column-level encryption with a single decorator, powered by crypto-lib.
</p>

<p align="center">
  <a href="https://github.com/sebastienrousseau/crypto-service/actions"><img src="https://img.shields.io/github/actions/workflow/status/sebastienrousseau/crypto-service/ci.yml?branch=main&style=for-the-badge&logo=github" alt="Build" /></a>
  <a href="https://coveralls.io/github/sebastienrousseau/crypto-service?branch=main"><img src="https://img.shields.io/coveralls/github/sebastienrousseau/crypto-service?branch=main&style=for-the-badge" alt="Coverage" /></a>
  <a href="https://www.npmjs.com/package/@sebastienrousseau/crypto-typeorm"><img src="https://img.shields.io/npm/v/@sebastienrousseau/crypto-typeorm.svg?style=for-the-badge&color=f14041&logo=npm" alt="Registry" /></a>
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
pnpm add @sebastienrousseau/crypto-typeorm
# or
npm install @sebastienrousseau/crypto-typeorm
# or
yarn add @sebastienrousseau/crypto-typeorm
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

```ts
import { Entity, PrimaryGeneratedColumn } from "typeorm";
import { EncryptedColumn } from "@sebastienrousseau/crypto-typeorm";

@Entity()
class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @EncryptedColumn({
    encrypt: { key: process.env.COLUMN_ENCRYPTION_KEY! },
  })
  ssn!: string;
}
```

That is it. The `ssn` column is stored as an XChaCha20-Poly1305
sealed box (Base64) and decrypted transparently on every read.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## The Crypto Service ecosystem

Crypto Service provides a complete cryptography stack across 14 specialized packages:

| Package                                                                                                                                           | Role            | Description                                                                                                                    |
| :------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| [`@sebastienrousseau/crypto-api`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-api)                              | API docs        | Postman collection types and a Postman-to-Markdown converter; the server's API contract is its OpenAPI document.               |
| [`@sebastienrousseau/crypto-benchmarks`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-benchmarks)                | Benchmarks      | Benchmarks comparing classical and post-quantum cryptography: ops/sec, latency and throughput.                                 |
| [`@sebastienrousseau/crypto-cbom`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-cbom)                            | CBOM            | Cryptographic Bill of Materials generator and auditor (CycloneDX 1.6, SPDX 3.0).                                               |
| [`@sebastienrousseau/crypto-cli`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-cli)                              | Terminal CLI    | Command-line interface: hashing, key generation, encryption, signing, HPKE, Argon2id and CBOM scans, with an interactive menu. |
| [`@sebastienrousseau/crypto-edge`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-edge)                            | Edge Runtime    | Edge-runtime cryptographic operations using the Web Crypto API, optimized for Cloudflare Workers, Vercel Edge, and Deno.       |
| [`@sebastienrousseau/crypto-kms`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-kms)                              | Cloud KMS       | Unified KMS interface: AWS KMS, Google Cloud KMS, Vault Transit and local providers; Azure is a stub.                          |
| [`@sebastienrousseau/crypto-lib`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-lib)                              | Core Library    | Core library: post-quantum ML-KEM, ML-DSA and SLH-DSA, plus classical, modern and OpenPGP cryptography for TypeScript.         |
| [`@sebastienrousseau/crypto-lsp`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-lsp)                              | IDE Analysis    | Language server that flags weak and quantum-vulnerable cryptography in the editor, with quick fixes.                           |
| [`@sebastienrousseau/crypto-mcp`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-mcp)                              | AI Agents       | Model Context Protocol server exposing cryptography tools to AI assistants and agents.                                         |
| [`@sebastienrousseau/crypto-middleware`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-middleware)                | Middleware      | Cryptographic middleware for Express and Fastify: decrypt requests, encrypt responses, verify HMAC signatures and JWTs.        |
| [`@sebastienrousseau/crypto-prisma`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-prisma)                        | ORM Adapter     | Transparent field-level encryption extension for Prisma Client, powered by XChaCha20-Poly1305.                                 |
| [`@sebastienrousseau/crypto-react`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-react)                          | React Hooks     | React hooks and context provider for client-side cryptographic operations with zero boilerplate.                               |
| [`@sebastienrousseau/crypto-sdk`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-sdk)                              | Client SDK      | A zero-dependency, typed HTTP client for the Crypto Service REST API, with full post-quantum support.                          |
| [`@sebastienrousseau/crypto-server`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-server)                        | HTTP API        | A hardened Fastify REST API for cryptographic operations, with rate limiting, OpenAPI schemas, and post-quantum endpoints.     |
| [`@sebastienrousseau/crypto-testing`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-testing)                      | Test Support    | Deterministic keys, fast mocks, and test fixtures for crypto-lib                                                               |
| **[`@sebastienrousseau/crypto-typeorm`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-typeorm)** _(this package)_ | **ORM Adapter** | **TypeORM column-level encryption with a single decorator, powered by crypto-lib.**                                            |
| [`@sebastienrousseau/crypto-vue`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-vue)                              | Vue Composables | Vue 3 composables for client-side cryptography                                                                                 |
| [`@sebastienrousseau/crypto-wasm`](https://github.com/sebastienrousseau/crypto-service/tree/main/packages/crypto-wasm)                            | Acceleration    | Placeholder for a WebAssembly accelerator; no WebAssembly module ships yet.                                                    |

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Overview

crypto-typeorm provides column-level encryption for TypeORM
entities. Three integration styles are available: a `@EncryptedColumn`
decorator that combines TypeORM's `@Column` with automatic
encryption/decryption, an `EncryptionSubscriber` for centralised
field configuration, and an `EncryptionTransformer` for manual
`ValueTransformer` usage. All styles use XChaCha20-Poly1305 via
crypto-lib's secretbox, with fresh random nonces on every write.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Configuration

All APIs accept an `EncryptionConfig` object:

| Property                 | Type                    | Default                | Description                                                                                     |
| :----------------------- | :---------------------- | :--------------------- | :---------------------------------------------------------------------------------------------- |
| `key`                    | `string`                | **required**           | 256-bit key as a 64-char hex string                                                             |
| `algorithm`              | `string`                | `"xchacha20-poly1305"` | Algorithm identifier                                                                            |
| `fields`                 | `Map<string, string[]>` | `undefined`            | Per-entity field list (used by `EncryptionSubscriber`)                                          |
| `context`                | `string`                | `""`                   | Column context bound into each ciphertext (`Entity.property`); set by `@EncryptedColumn`        |
| `allowPlaintextFallback` | `boolean`               | `false`                | Return values that are not ciphertexts as-is instead of throwing; for plaintext migrations only |
| `acceptLegacyCiphertext` | `boolean`               | `false`                | Read ciphertexts written before the `v2:` format, only while re-writing them                    |

`@EncryptedColumn` reads `process.env.TYPEORM_ENCRYPTION_KEY` when
no key is provided in decorator options.

### Stored format and compatibility

New values are written as `v2:` followed by the Base64 sealed box
(24-byte nonce, ciphertext, 16-byte Poly1305 tag):

- **Encryption key.** Values are sealed under a subkey derived from
  `key` with HKDF-SHA-256 (info `crypto-typeorm/enc/v2`), not under
  `key` itself.
- **Associated data.** Each value is bound to
  `crypto-typeorm/v2:<context>`. `@EncryptedColumn` uses
  `ClassName.property` and `EncryptionSubscriber` uses
  `EntityName.field`, so a ciphertext copied into another column or
  entity fails to decrypt. The primary key is not bound: a
  `ValueTransformer` never sees the row, and generated keys do not
  exist yet at insert time, so two rows can still have the same
  column's value swapped. A bare `EncryptionTransformer` without
  `context` binds the empty context, shared with every other
  context-less transformer; pass `context` explicitly.
- **Class names.** The default context comes from the class name. If
  a bundler renames classes, pin `encrypt.context` (or keep class
  names) so values written before and after the build still match.
- **Fail closed.** A value that does not decrypt throws
  `FieldDecryptionError` (exported; it carries `context` and never
  the stored value), from `EncryptionTransformer.from()` and from
  `EncryptionSubscriber.afterLoad`. `allowPlaintextFallback: true`
  returns a value that is not a ciphertext at all as-is, for the
  duration of a plaintext migration; a `v2:` value that fails
  authentication is rejected even then.
- **Legacy values.** Ciphertexts written by earlier versions (bare
  Base64, sealed with `key` and no associated data) are refused
  unless `acceptLegacyCiphertext: true`, and never written. They are not bound to a column. Rewrite them in
  the `v2:` format (as `examples/migration.ts` does for plaintext:
  read each value, write it back through the transformer), then set
  remove `acceptLegacyCiphertext`.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Decorator API

### `@EncryptedColumn(options?)`

A property decorator that combines TypeORM's `@Column` with an
`EncryptionTransformer`.

```ts
@EncryptedColumn()                              // uses TYPEORM_ENCRYPTION_KEY env var
@EncryptedColumn({ encrypt: { key: "..." } })   // explicit key
@EncryptedColumn({ type: "text", nullable: true, encrypt: { key: "..." } })
@EncryptedColumn({ encrypt: { key: "...", context: "User.ssn" } }) // pinned context
```

Each value is bound to `ClassName.property` unless `encrypt.context`
is given.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Subscriber API

### `EncryptionSubscriber`

An `EntitySubscriberInterface` that encrypts/decrypts fields based
on a centralised configuration.

```ts
import { DataSource } from "typeorm";
import { EncryptionSubscriber } from "@sebastienrousseau/crypto-typeorm";

const ds = new DataSource({
  subscribers: [
    new EncryptionSubscriber({
      key: process.env.COLUMN_ENCRYPTION_KEY!,
      fields: new Map([
        ["User", ["ssn", "email"]],
        ["Payment", ["cardNumber"]],
      ]),
    }),
  ],
});
```

| Hook           | Behaviour                           |
| :------------- | :---------------------------------- |
| `beforeInsert` | Encrypts configured fields in-place |
| `beforeUpdate` | Encrypts configured fields in-place |
| `afterLoad`    | Decrypts configured fields in-place |

`afterLoad` throws `FieldDecryptionError` when a stored value is not
a valid ciphertext for `EntityName.field`. To load rows that still
hold plaintext during a gradual migration, set
`allowPlaintextFallback: true` until every row has been rewritten.

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Transformer API

### `EncryptionTransformer`

A standard TypeORM `ValueTransformer` for manual use on any
`@Column`.

```ts
import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { EncryptionTransformer } from "@sebastienrousseau/crypto-typeorm";

const transformer = new EncryptionTransformer({
  key: process.env.COLUMN_ENCRYPTION_KEY!,
  context: "Secret.value",
});

@Entity()
class Secret {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "text", transformer })
  value!: string;
}
```

| Method        | Input                       | Output                                                    |
| :------------ | :-------------------------- | :-------------------------------------------------------- |
| `to(value)`   | plaintext or `null`         | `v2:` Base64 sealed box or `null`                         |
| `from(value)` | stored ciphertext or `null` | plaintext string or `null`; throws `FieldDecryptionError` |

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Examples

All examples are self-contained TypeScript files in the `examples/`
directory. Run any example with:

```bash
npx ts-node examples/<name>.ts
```

| Category    | Example                                   | Purpose                                           |
| :---------- | :---------------------------------------- | :------------------------------------------------ |
| Decorator   | [decorator.ts](examples/decorator.ts)     | Using `@EncryptedColumn` on entity fields         |
| Subscriber  | [subscriber.ts](examples/subscriber.ts)   | Centralised encryption via `EncryptionSubscriber` |
| Transformer | [transformer.ts](examples/transformer.ts) | Manual `ValueTransformer` on `@Column`            |
| Migration   | [migration.ts](examples/migration.ts)     | Encrypting existing plaintext columns             |

<p align="right"><a href="#contents">Back to Top</a></p>

<p align="right"><a href="#contents">Back to Top</a></p>

---

## Development

```bash
pnpm --filter @sebastienrousseau/crypto-typeorm run build
pnpm --filter @sebastienrousseau/crypto-typeorm run test
pnpm --filter @sebastienrousseau/crypto-typeorm run lint
pnpm --filter @sebastienrousseau/crypto-typeorm run format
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
