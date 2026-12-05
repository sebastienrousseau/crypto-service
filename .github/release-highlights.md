<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->
<!-- release: v0.0.42 -->
<!--
  The Highlights of the next release, written by hand: the release
  workflow refuses a tag whose marker above names another version, and
  composes the rest of the notes (What's Changed, Checksums, Full
  Changelog). Update this file in the commit that dates the release.
-->

## Highlights ⭐️

- **crypto-mcp results say what the tools did**: `crypto_hybrid_kem_multi_encapsulate` reports `multi-hybrid-kem-768-aes-256-kw` (RFC 3394 key wrap, not AES-GCM), `crypto_audit_cbom` returns a real CycloneDX 1.6 CBOM with Shor and Grover ratings, and `crypto_inspect_key` parses certificates and keys and fingerprints the DER SubjectPublicKeyInfo.
- **crypto-cbom writes valid CycloneDX 1.6**: components carry `cryptoProperties` with schema values only, NIST categories for ML-KEM and ML-DSA come from FIPS 203 and 204, and auditing a generated CBOM no longer counts AES-ECB, DES or RC4 as quantum-safe.
- **Ten fewer development dependencies**: the complexity gate measures Cognitive Complexity with an in-house rule that scores all 1,737 workspace functions the same as `eslint-plugin-sonarjs`, which is removed with the nine packages only it needed.
- **In lockstep with the six SDKs**: Java, Rust, Go, C++, .NET and Python release 0.0.42 with their conformance pinned to this tag.
