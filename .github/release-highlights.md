<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->
<!-- release: v0.0.41 -->
<!--
  The Highlights of the next release, written by hand: the release
  workflow refuses a tag whose marker above names another version, and
  composes the rest of the notes (What's Changed, Checksums, Full
  Changelog). Update this file in the commit that dates the release.
-->

## Highlights ⭐️

- **100% coverage across repository scripts**: every script in `scripts/` now carries its own test file and shared `runIfMain` CLI entry point, and `pnpm run test:scripts` enforces 100% line, branch and function coverage on every CI leg.
- **Two-job, least-privilege Pages deployment**: `.github/workflows/docs.yml` separates `build-docs` (`contents: read` only, built with Shokunin `ssg` 0.0.77 and checked on pull requests) from `deploy-pages` (`needs: build-docs`), fixing the post-merge `Found 0 artifact(s)` race on `main` and stopping unmerged `feat/*` pushes from overwriting `docs.crypto-service.co`.
- **Self-closing suite consistency tracking**: the Suite consistency workflow automatically closes its open drift issue when all eight lockstep repositories agree again, and `docs/releases/` adds the published `v0.0.39` and `v0.0.40` release notes verified against asset checksums.
- **Dependencies and time-boxed audit hygiene**: updates `eckey-utils` to 2.0.0, `openpgp` to 6.3.3, the `fastify` group (`@fastify/jwt` 10.2.9, `@fastify/rate-limit` 11.3.0, `@fastify/swagger` 9.9.5, `@fastify/swagger-ui` 6.1.4), `figlet` 1.13.0, `vue` 3.5.46, `typeorm` ^1.1.3, `typescript-eslint` 8.74.0 and pinned CI actions, with a CI-enforced expiry check on the `picomatch` dev-tooling audit exception.
