<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->

# Governance

This document outlines the governance model, roles, decision-making rules, and continuity plan for Crypto Service Suite.

## Roles and Responsibilities

| Role        | Who                                                                             | Responsibilities                                                                                                                                                                                                                                             |
| :---------- | :------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Maintainer  | Sebastien Rousseau ([@sebastienrousseau](https://github.com/sebastienrousseau)) | Sets architectural direction; reviews and merges pull requests; signs and tags releases; approves registry deployments; answers security reports ([SECURITY.md](SECURITY.md)); keeps the repository at zero open alerts and issues ([AGENTS.md](AGENTS.md)). |
| Contributor | Anyone                                                                          | Proposes changes via pull request following [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).                                                                                                                                 |
| Agent       | AI assistants working for the maintainer                                        | Prepare branches, commits, pull requests, and release scripts under [AGENTS.md](AGENTS.md), attributed with `Assisted-by:`; never merge, tag, or publish on their own.                                                                                       |

## Decision Making

- Architecture decisions, breaking changes, and cryptographic algorithm selection are recorded in Architecture Decision Records (ADRs) under [`docs/adr/`](docs/adr/).
- Pull requests undergo automated continuous integration checks. All verification gates (build, lint, formatting, complexity ceilings, tests at 100% coverage, and TypeDoc generation) must be green prior to merge.
- Merges to `main`, signed release tags, and `npm` environment deployment approvals belong to the maintainer.

## Release Process

- Releases follow the monotonic Semantic Versioning Lifecycle rule (`v0.0.1` -> `v0.0.2` -> `v0.0.3` ... -> `v0.0.999` -> `v0.1.0`).
- All 18 workspace packages and the sibling repositories listed in [`docs/ecosystem.json`](docs/ecosystem.json) release in lockstep ([ADR 0005](docs/adr/0005-suite-lockstep-with-sdks-and-site.md)).
- Releases and tags are cryptographically SSH-signed and carry SLSA build provenance and SHA-256 checksums.

## Continuity

The project currently has one maintainer, so its bus factor is 1, and no second person yet holds the access needed to merge, tag releases, approve registry deployments, or triage private vulnerability reports.

To reduce that continuity risk, Crypto Service Suite welcomes one or two co-maintainers (ideally from another organisation) to review pull requests, triage issues, and share release duty for this core repository or for one or more of the six language SDKs (`crypto-service-sdk-{cpp,python,go,dotnet,java,rust}`).

### Joining as a Co-Maintainer

Prospective co-maintainers contribute through pull requests first (see [CONTRIBUTING.md](CONTRIBUTING.md)) and reach out via the channels in [SUPPORT.md](SUPPORT.md). Co-maintenance involves:

- Reviewing pull requests so every change to `main` gets a second pair of eyes (a few hours a month).
- Two-factor authentication on GitHub with an authenticator app or hardware security key.
- SSH-signed commits and tags carrying a DCO `Signed-off-by:` trailer.

### When a Second Maintainer Joins

The maintainer invites them, and they are granted, in one reviewed change recorded in this file:

- the GitHub `maintain` role on the repository and an entry in [`CODEOWNERS`](CODEOWNERS);
- their SSH signing key registered on GitHub for commit and tag signature verification;
- reviewer access on the `npm` GitHub Actions deployment environment (which gates OIDC trusted publishing for the 18 `@sebastienrousseau/crypto-*` packages), co-maintainer access on any applicable SDK registries, and editor access on the [OpenSSF Best Practices entry](https://www.bestpractices.dev/projects/15153);
- private security advisory triage access alongside the maintainer ([SECURITY.md](SECURITY.md)).

From then on, every pull request into `main` requires at least one approving review from a maintainer who did not author it, enforced by branch protection.
