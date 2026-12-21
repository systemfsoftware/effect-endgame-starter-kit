---
title: Adopt the systemfsoftware tsrs TypeScript Stack and Upgrade Dependencies - Plan
type: chore
date: 2026-12-20
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Adopt the systemfsoftware tsrs TypeScript Stack and Upgrade Dependencies - Plan

## Goal Capsule

Adopt the same TypeScript stack systemfsoftware uses (`@systemfsoftware/tsconfig` project-reference layout, `effect-tsgo tsrs` build-mode typecheck, `tsrs-lint` over `@systemfsoftware/oxlint-config-recommended@10.0.2`, `tstyche` type tests, gritlint conventions) in starter, and bring every workspace dependency to the latest version compatible with that stack's peer contract. The apps keep their current behavior; the verification gates change shape, not meaning; vendored `repos/` subtrees stay untouched.

## Product Contract

### Requirements

**Toolchain and source layout**

- **R1.** Every TypeScript workspace package's `typecheck` script runs through `effect-tsgo tsrs -b --checkers 2`, and root tooling is checked by `./bin/sandboxed -- effect-tsgo tsrs --noEmit --checkers 2 -p tsconfig.node.json`; a type error in any app, test, tstyche, node, or root-tooling project fails `pnpm typecheck`.
- **R2.** A package that owns `test-types/` runs `tstyche` after tsrs inside its `typecheck` script, so a broken compile-time contract fails `pnpm typecheck`.
- **R3.** Each package's `lint` runs through `TSRS_LINT_RUN_EXTERNAL_CODE=1 effect-tsgo --tsrs-lint oxlint --threads 2 --type-aware`; the staged-lint hook uses the same tsrs-lint path (`--fix --quiet`); no script invokes the old `effect-tsgo oxlint` command.
- **R4.** TypeScript packages follow the `@systemfsoftware/tsconfig` project-reference shape: each TS app has a reference-only `tsconfig.json` over `tsconfig.app.json`, `tsconfig.test.json`, `tsconfig.node.json` (and `tsconfig.tstyche.json` where type tests exist); referenced app/test projects emit declarations only into `node_modules/.cache/tsc`, leaf node/tstyche projects keep `noEmit`. Shared presets attach at each project's role (`bundler/dom` or `bundler/no-dom`, `+ effect/entrypoint` on Effect-bearing projects, `node` for tooling); no local config overrides the presets' `@effect/language-service` `plugins` entry. The current `tsconfig.base.json` is removed. Existing `.ts` import specifiers stay valid through bundler presets plus `allowImportingTsExtensions: true` on emitting projects (documented deviation from `ts-extensions` pack enrollment).
- **R5.** `apps/site`, `apps/site-e2e` and `apps/web` all carry the stack: each has `typecheck` and `lint` scripts; `apps/web` gains its `tsconfig.json` (+ app/node projects) and `oxlint.config.ts` extending the shared config. `apps/site`'s node project covers `alchemy.run.ts` and `stacks/github.ts`; root `tsconfig.node.json` covers root tooling files.

**Preset and test discipline**

- **R6.** `@systemfsoftware/oxlint-config-recommended@10.0.2` and `@systemfsoftware/oxlint-plugin-test-discipline@10.0.1` are enabled, and every violation they surface is fixed in code -- no inline suppress comments, rule disables, allowlists, or baselines. In particular:
  - `workflow-property-subject` rejects a local function used as a workflow property's `subject`; every `*.workflow.property.test.ts` subject is imported from a `*.workflow.ts`.
  - The schema decode refusal law moves out of the workflow property test into a module-level `if (import.meta.vitest !== void 0)` block in `apps/site/src/features/guestbook/guestbook.schema.ts` (with `/// <reference types="vitest/importMeta" />`), drawing from the unrefined base schema and judging each draw against the domain contract; `apps/site/vitest.config.ts` enables `includeSource` for `src/**/*.ts`.
  - `decision-code-imports` passes with a root `decision-code.json` naming `@systemfsoftware/xstate` as a reviewed decision kernel, with proof pointing at `apps/site/src/features/guestbook/__tests__/moderate-guestbook-entry.workflow.property.test.ts`.
- **R7.** `tstyche` 8 tests live under `apps/site/test-types/**/*.tst.ts` with `tstyche.json` setting `rejectAnyType: true` and `rejectNeverType: true`. They import real types, make one assignability assertion per closed contract (guestbook schema brands, stored vs decoded entry state, RPC procedure request/success/error types), never use `any`, `as`, or `@ts-expect-error`, and add no export to production code only for a test.

**Conventions gate**

- **R8.** Gritlint runs through the flake (`gritlint` input with nixpkgs following the repo, `packages.gritlint`, devShell entry), a `bin/gritlint` wrapper (`nix run --no-write-lock-file "$ROOT#gritlint" -- "$@"` when not on PATH), and `gritlint.json` enabling `cell-architecture` and `typecheck-build-mode` over everything except `repos/**`. A violation fails `pnpm lint:conventions` and `pnpm lint`, and runs in the existing CI commands without editing `.github/workflows/`.

**Dependencies and toolchain**

- **R9.** Catalog entries, workspace manifests and `pnpm-lock.yaml` move to the newest versions compatible with the peer contract in KTD2; `packageManager` stays aligned with the devshell's pnpm 12. Toolchain pins constrained by `@systemfsoftware/oxlint-config-recommended@10.0.2` are followed together; `tstyche 8.0.0` is added to the catalog and `apps/site`; `@systemfsoftware/*` packages, Stryker packages, Playwright/Vite/Vitest/Turbo/TanStack/Cloudflare/Alchemy/Babel/Rolldown/commitlint/lint-staged/`@types/node` are at latest published versions, with `minimumReleaseAge` respected at resolution time. All catalog entries, including currently unreferenced ones (astro, storybook, `@astrojs/*`), are bumped to latest.
- **R10.** `@systemfsoftware/stryker-js@23.3.0` configuration loads and typechecks on the typed `defineConfig` surface; `apps/site`'s `mutation` script sets `ALLOW_LOCAL_MUTATION=1` (the tool's documented opt-in) and mutation stays on-demand only, outside CI and deploy gates.
- **R11.** Nix inputs are current: `systemfsoftware` input at latest main, new `gritlint` input, branch-tracking inputs updated via `nix flake update`, `flake.lock` consistent; `nix develop` provides `gritlint`, and sandbox proofs pass against the new lockfile's pnpm store.

**Documentation and compatibility**

- **R12.** `README.md` and `CONTRIBUTING.md` describe the tsrs typecheck/lint commands, `tstyche` type tests, gritlint conventions gate, and on-demand mutation; the README guestbook removal procedure also deletes `decision-code.json`'s xstate kernel entry when the dependency is removed. Guestbook behavior and all existing journey behavior are unchanged.

### Scope Boundaries

- **In scope:** the units below: dependency upgrade, tsrs typecheck/lint stack, tstyche type tests, gritlint conventions gate, Stryker 23 config migration, Nix flake input refresh, and docs.
- **Out of scope:** vendored `repos/` subtrees (constitution, worktrunk-scripts, effect, alchemy). Package `effect` and `alchemy` upgrades come from npm manifests and `pnpm-lock.yaml`, not `repos/**`; this change makes no `repos/**` edits and has no subtree PR.
- **Deferred to Follow-Up Work:**
  - Moving the toolchain beyond `oxlint-config-recommended@10.0.2`'s peer range (TypeScript 7.1.2 stable, newest `@effect/tsgo`/`oxlint`/`oxlint-tsgolint`) -- done in one step once the preset publishes peers accepting them.
  - Adding a mutation job to CI (mutation stays on-demand in starter; workflows are a read-only evaluator surface).
  - Additional gritlint packs (`tsconfig-roles`, `ts-extensions`, `source-resolution`, `github-dir`, `npm-provenance`) -- each conflicts with a deliberate starter shape or evaluator file (see KTD3).
  - Rewriting `.ts` import specifiers to extensionless/`.js` imports, or splitting `apps/site`'s DOM and Cloudflare worker types into separate tsconfig roles (see KTD3).
  - Pruning unreferenced catalog entries (astro/storybook) out of the template.

### Risks & Dependencies

- **Peer-locked toolchain matrix.** The newest toolchain is not usable until the preset's peers move. Mitigation: follow the preset's peer range exactly (KTD2) and verify no peer warnings in `pnpm install`; do not mix constrained and unconstrained pins.
- **`tstyche 8.0.0` against a TypeScript 7.1.0-beta prerelease.** Existing org lockfiles show `tstyche 8.0.0-rc.0` resolving beside `typescript@7.1.0-beta`. Check `tstyche@8.0.0`'s published peer range at U1; if resolution or peer checking rejects it beside a TypeScript 7.1 prerelease, pin `8.0.0-rc.0` (the org's pinned version) and record the fact in the PR rather than relaxing the check.
- **`tsrs` is beta.** During U2, compare `tsrs -b` with the `tsc` binary of `typescript@7.1.0-beta` on every migrated project; a diagnostic `tsc` reports that `tsrs` misses, or a conflicting result, blocks that package's switch and is fixed or reported upstream before merge.
- **New preset findings unknown until run.** Budget for code fixes across guestbook and harness files. If a rule reports a construct that cannot be fixed without a suppression, stop and record the rule/file/evidence as a blocker instead of adding a disable comment.
- **Sandbox network boundaries.** `tsrs` and `tstyche` must run inside the existing sandbox without new network hosts. `@effect/tsgo 0.70.0` ships its matching `tsrs` build in the platform package; verify offline in a probe before the full gate; prefer that over adding hosts.
- **Archived `@systemfsoftware/xstate` repo.** No release newer than `6.0.0-beta.65` is expected; keep the pinned beta and add the kernel manifest entry instead of replacing the moderation state machine.
- **CI workflow is read-only.** Gritlint reaches CI only through existing Turbo task selections (KTD3/KTD5). The package `lint` task inputs include `$TURBO_ROOT$/gritlint.json` and `$TURBO_ROOT$/bin/gritlint`, and package `lint` depends on `//#lint:conventions`; the PR fast path (`--affected`) therefore selects package lint tasks (and this root task) on both package changes and gritlint-config/bin changes. Verify with `turbo run lint --affected --dry=json` for both change kinds and record the result.

## Planning Contract

### Key Technical Decisions

1. **Adopt the org's tsrs command shape.** Package scripts, root script and staged lint follow the org's systemfsoftware/systemfsoftware TypeScript template verbatim in structure:
   - package `typecheck`: `effect-tsgo tsrs -b --checkers 2` (+ `&& tstyche` where `test-types/` exists), with `prepare`: `tsr if-present . --project=tsconfig.app.json --project=tsconfig.test.json --project=tsconfig.node.json`;
   - package `lint`: `f=${OXLINT_FORMAT:-${AGENT:+agent}}; TSRS_LINT_RUN_EXTERNAL_CODE=1 effect-tsgo --tsrs-lint oxlint --threads 2 --type-aware --format=${f:-default} .` (in `package.json` scripts; the shell conditional stays as in the org template);
   - root `typecheck:node`: `./bin/sandboxed -- effect-tsgo tsrs --noEmit --checkers 2 -p tsconfig.node.json`; `gate:tasks` keeps invoking the root `typecheck:node` task through Turbo, so it runs the new command unchanged; `.lintstagedrc.js` calls `TSRS_LINT_RUN_EXTERNAL_CODE=1 effect-tsgo --tsrs-lint oxlint --threads 2 --type-aware --fix --quiet --format=stylish` through the sandboxed runner.
2. **Version policy: follow the preset's peer contract, then latest.** Pinned group for `@systemfsoftware/oxlint-config-recommended@10.0.2`: `@effect/tsgo 0.70.0`, `oxlint 1.93.0`, `oxlint-tsgolint 7.0.2007`, `typescript 7.1.0-beta`, `effect`/`@effect/*` `4.2.1` (tsgo 0.70.0 supports TS through 7.1.0-beta), `tstyche 8.0.0`, `@alchemy.run/*` and `alchemy` `2.0.0-beta.88` (peer `effect ~4.2.0`), `@systemfsoftware/oxlint-config-recommended 10.0.2`, `@systemfsoftware/oxlint-plugin-test-discipline 10.0.1`, `@systemfsoftware/tsconfig 2.3.2`, `@systemfsoftware/stryker-js 23.3.0`, `@systemfsoftware/stryker-js-typescript-checker 10.0.4`, `@systemfsoftware/stryker-js-vitest-runner 10.2.0`, `@systemfsoftware/stryker-ignorer-effect-schema-declarations 0.3.3`, `@systemfsoftware/effect-cell-types 12.2.7`, `@systemfsoftware/effect-gherkin-spec 8.4.6`, `@systemfsoftware/vitest` (resolves `vitest 4.4.3`), `@systemfsoftware/xstate 6.0.0-beta.65` (archived, latest). Every other catalog/workspace dependency resolves to npm latest at implementation time, respecting `minimumReleaseAge: 4320` (e.g. `vitest 5.1.2`, `vite 8.4.4`, `turbo 2.11.17`, `@types/node 26.6.12`, `commitlint 21.3.0`, `lint-staged 17.7.1`, `playwright 1.66.1`, `@cloudflare/vite-plugin 2.2.0`, `@cloudflare/workers-types 5.20261217.1`, `wrangler 4.176.0`, `@tanstack/react-router 1.171.0`, `@tanstack/react-start 1.170.1`, `@tanstack/router-cli 1.168.2`, `@vitejs/plugin-react 6.3.1`, `@babel/core 8.1.9`, `@rolldown/plugin-babel 0.3.2`, `@types/react 19.3.4`, `astro 7.5.2`, `@astrojs/cloudflare 15.0.0`, `@astrojs/react 7.1.10`, `storybook 11.0.7`, `@storybook/react-vite 11.0.7`). `packageManager` stays `pnpm@12.9.0` matching the devshell. Use `pnpm update --latest`/explicit spec updates inside the sandbox; never disable release age.
3. **Gritlint enrolls exactly two packs, over starter's own files.** `gritlint.json`: `packs ["cell-architecture", "typecheck-build-mode"]`, `ignore ["repos/**"]`. Why not the rest: `tsconfig-roles` rejects `apps/site`'s combined DOM+workers types and `tsconfig.node.json` shape the preset matrix requires; `ts-extensions` would rewrite every `.ts` import specifier; `source-resolution` and `npm-provenance` target published-package surfaces starter does not have (private apps, workspace resolution); `github-dir` flags `.github/rulesets/gates.json`, a read-only evaluator file. Wiring: root script `lint:conventions` runs `./bin/gritlint check`, exposed as Turbo root task `//#lint:conventions` with inputs covering `gritlint.json`, `bin/gritlint`, every tsconfig and package manifest, and tracked source outside `repos/**`. The root `lint` task adds `"//#lint:conventions"` to `dependsOn` and adds `$TURBO_ROOT$/gritlint.json` and `$TURBO_ROOT$/bin/gritlint` to its own inputs, so a `--affected` run selects package `lint` tasks (and their root dependency) when either gritlint file changes. The root `lint` script also lists `lint:conventions` for local runs. No workflow edit.
4. **`@systemfsoftware/xstate` is admitted as a decision kernel by manifest, not removed.** Add root `decision-code.json` following the org's `decision-code.json` convention: a `kernels` entry for `@systemfsoftware/xstate` with `why` (moderation lifecycle machine; reactions and transitions live in the workflow test) and `proof` pointing at `apps/site/src/features/guestbook/__tests__/moderate-guestbook-entry.workflow.property.test.ts`. The existing moderation workflow and its tests stay behaviorally intact; if review finds the proof insufficient, add missing property coverage to that test rather than disabling the rule.
5. **Schema decode law moves to an in-source test beside the schema.** `guestbook.schema.ts` carries `/// <reference types="vitest/importMeta" />` and a module-level `if (import.meta.vitest !== void 0) { const { it } = import.meta.vitest; ... }` block with the refusal property drawing from the base schema (`of: [S.String]`), expected verdict computed from the domain contract, appending base-type edge values; `apps/site/vitest.config.ts` sets `test.includeSource: ['src/**/*.ts']`. The workflow property test drops its local decode subject and `STATE_NAMES` list; remaining properties use only the imported `moderateGuestbookEntry` workflow subject. In-source blocks are dropped from worker bundles, preserving shipped bundle behavior.
6. **Stryker 23 keeps mutation on-demand with an explicit local opt-in.** `stryker.shared.ts` and `apps/site/stryker.config.ts` move to `@systemfsoftware/stryker-js@23.3.0`'s typed config surface (`defineConfig`/`StrykerConfig` as that package exports) while preserving the enrolled mutation scope and `100` break threshold; `apps/site`'s `mutation` script becomes `ALLOW_LOCAL_MUTATION=1 stryker run`. Mutation is never added to a CI job or deploy gate.

### High-Level Technical Design

```mermaid
flowchart TD
  Preset["@systemfsoftware/oxlint-config-recommended 10.0.2 peers"] --> TSGO["@effect/tsgo 0.70.0"]
  Preset --> OXL["oxlint 1.93.0 + oxlint-tsgolint 7.0.2007"]
  Preset --> TS["typescript 7.1.0-beta"]
  Preset --> TST["tstyche 8.0.0"]
  TSGO --> Typecheck["package typecheck: tsrs -b --checkers 2 -> app/test/node projects, then tstyche"]
  OXL --> Lint["package lint: tsrs-lint oxlint --type-aware"]
  Grit["gritlint.json: cell-architecture, typecheck-build-mode"] --> GritTask["root //#lint:conventions"]
  Lint --> GritTask
  CI["existing CI: turbo run ... lint typecheck ..."] --> Lint
  CI --> Typecheck
  CI --> GritTask
  Change["Single PR: deps -> tsrs stack -> tstyche -> gritlint -> docs"]
```

The graph shows why the order is fixed: within the single PR the catalog upgrade precedes the tsrs/tstyche/gritlint adoption because the pnpm store, toolchain pins and peer checks must resolve first. Vendored `repos/` subtrees are not touched.

### Sources

- `@systemfsoftware/tsconfig@2.3.2` published `README.md` and preset files (`bundler/dom`, `bundler/no-dom`, `node`, `effect/entrypoint`): project-reference shape, cache locations, per-project commands and tstyche template.
- Public `systemfsoftware/systemfsoftware` repository (`package.json`, `pnpm-workspace.yaml`, `packages/toolchain/tsconfig/`, `packages/oxlint-preset/` and package scripts): tsrs typecheck/lint commands, peer pin group, `decision-code.json` manifest convention.
- Public org repo configuration read on 2026-12-20 (`package.json`, `turbo.json`, `flake.nix`, `bin/gritlint`, `gritlint.json`; public `systemfsoftware/systemfsoftware` root task style): root `//#lint:conventions` wiring and the two enrolled packs.
- npm registry metadata read on 2026-12-20 for `@systemfsoftware/oxlint-config-recommended@10.0.2`, `@systemfsoftware/oxlint-plugin-test-discipline@10.0.1`, `@effect/tsgo@0.70.0`, `oxlint@1.93.0`, `oxlint-tsgolint@7.0.2007`, `effect@4.2.1`, `alchemy@2.0.0-beta.88`, `typescript@7.1.0-beta`, `tstyche@8.0.0`, Stryker 23 packages and each `@systemfsoftware/*` package version in KTD2; U1 re-resolves at install time under the lockfile's release-age policy.
- Starter files read on 2026-12-20: `package.json`, `turbo.json`, `pnpm-workspace.yaml`, `flake.nix`, `.github/workflows/ci.yml`, `tsconfig.base.json`, `tsconfig.node.json`, `apps/site/tsconfig.json`, `apps/site/package.json`, `apps/site/vitest.config.ts`, `apps/site/src/features/guestbook/guestbook.schema.ts` and its workflow property test, `.lintstagedrc.js`, `README.md`, `CONTRIBUTING.md`, `AGENTS.md`.
- Public compound-packs rules resolved via `packs-resolve.py` on 2026-12-20: `(pack: property-testing, refusal-properties-draw-from-the-base-type.md)`, `(pack: property-testing, workflow-properties-tie-each-decision-to-the-command.md)`, `(pack: testing, tests-reach-only-the-published-surface.md)`, `(pack: check-hygiene, a-lint-rule-enforces-a-decision-it-never-makes-one.md)`, `(pack: check-hygiene, ci-never-grades-the-repository-itself.md)`.
- Skills applied during planning: `type-level-impossible-states` (tstyche closed-state contract assertions), `ce-plan`.

## Implementation Units

### PR1: Adopt the org's tsrs stack and upgrade dependencies

Waits on: nothing.

### U1. Upgrade catalog, workspace manifests, and lockfile

- **Goal:** Every dependency resolves to the KTD2 newest compatible version, `pnpm-lock.yaml` is consistent, and `packageManager` is unchanged.
- **Requirements:** R9.
- **Dependencies:** none.
- **Files:**
  - `pnpm-workspace.yaml` (catalog versions, `minimumReleaseAgeExclude` unchanged)
  - `package.json` (root devDependencies, `@types/node`, `tstyche` catalog entry)
  - `apps/site/package.json` (devDependencies: `tstyche 8.0.0`, version bumps for listed packages)
  - `apps/site-e2e/package.json` (version bumps)
  - `apps/web/package.json` (version bumps; `oxlint`, `typescript`, `@systemfsoftware/oxlint-config-recommended`, `@systemfsoftware/tsconfig`, `tstyche` not needed here, added in U2/U3 as needed)
  - `pnpm-lock.yaml`
- **Approach:** Update the catalog table to the KTD2 pins and npm latest for the rest; update per-package range bumps where packages pin concrete versions; run `pnpm install` inside the sandbox to regenerate the lockfile (no `--config.minimumReleaseAge=0`); confirm peer resolution warnings are absent for the constrained group. Validate each direct dependency appears in the lockfile at the intended version (`pnpm list --depth -1 -r`) and that unused catalog entries are updated (they do not affect the lockfile). Do not alter `packageManager`.
- **Execution note:** If a listed "latest" moved within 72 hours and is held by `minimumReleaseAge`, take the newest eligible version and record it; do not bypass release age. If an unreferenced catalog entry's latest major conflicts with another entry's peer (astro/storybook family), bump the family together.
- **Patterns to follow:** `pnpm-workspace.yaml` catalog layout and existing `catalogs:`/`allowBuilds` blocks; org pnpm lockfiles as version evidence.
- **Test expectation:** none -- dependency resolution unit; downstream units run the behavior gates against it.
- **Verification:**
  - `pnpm install --frozen-lockfile` succeeds inside the sandbox.
  - `pnpm list -r --depth -1 --json` and targeted `pnpm why` checks show the constrained versions from KTD2 (`effect 4.2.1`, `@effect/tsgo 0.70.0`, `oxlint 1.93.0`, `oxlint-tsgolint 7.0.2007`, `typescript 7.1.0-beta`, `tstyche 8.0.0`, `alchemy 2.0.0-beta.88`).
  - No peer-dependency warnings for the constrained group.

### U2. Migrate TypeScript projects to the tsrs project-reference layout

- **Goal:** Each TypeScript app has a reference-only solution `tsconfig.json` over its app/test/node (and later tstyche) projects, presets attach at roles, root `typecheck:node` runs through tsrs, and package `typecheck`/`prepare` scripts use the org commands.
- **Requirements:** R1, R2 (tstyche wiring is completed in U4), R4, R5.
- **Dependencies:** U1 (toolchain versions installed).
- **Files:**
  - `tsconfig.base.json` (delete)
  - `tsconfig.node.json` (root tooling config; verify it already covers `oxlint.shared.ts`, `stryker.shared.ts`, `commitlint.config.ts`, `.lintstagedrc.js`)
  - `package.json` (root `typecheck:node` script; `gate:tasks` already invokes `typecheck:node` through Turbo)
  - `apps/site/tsconfig.json` (solution references), new `apps/site/tsconfig.app.json`, `apps/site/tsconfig.test.json`, `apps/site/tsconfig.node.json`
  - `apps/site/package.json` (`typecheck`, `prepare` scripts; keep `lint` for U3)
  - `apps/site-e2e/tsconfig.json` (solution references), new `apps/site-e2e/tsconfig.app.json`, `apps/site-e2e/tsconfig.test.json`, `apps/site-e2e/tsconfig.node.json`
  - `apps/site-e2e/package.json` (`typecheck`, `prepare`)
  - `apps/web/tsconfig.json` (solution references), new `apps/web/tsconfig.app.json`, `apps/web/tsconfig.node.json`
  - `apps/web/package.json` (`typecheck`, `prepare`; devDependencies `typescript`, `@systemfsoftware/tsconfig`; `lint` script lands in U3 with `oxlint.config.ts`)
  - `apps/site/turbo.json`, `apps/site-e2e/turbo.json` (replace `$TURBO_ROOT$/tsconfig.base.json` inputs with the new config files / preset inputs as appropriate; add root `turbo.json` `typecheck` inputs if needed for `tsconfig.tstyche.json`/`test-types/**`)
- **Approach:**
  - `apps/site`: `tsconfig.app.json` extends `["@systemfsoftware/tsconfig/bundler/dom", "@systemfsoftware/tsconfig/effect/entrypoint"]` with `composite: true`, `emitDeclarationOnly: true`, `tsBuildInfoFile: "node_modules/.cache/tsc/tsconfig.app.tsbuildinfo"`, `outDir`/`declarationMap` as the preset expects, `allowImportingTsExtensions: true`, `types: ["@cloudflare/workers-types", "node", "vite/client"]`, includes `src/**/*.ts`, `src/**/*.tsx`; `tsconfig.test.json` shares the preset pair with `types: ["node", "vite/client"]` (add `vitest/importMeta` via reference in the schema, not globally) and includes test + source files it imports, emitting declarations only to cache; `tsconfig.node.json` extends `@systemfsoftware/tsconfig/node` (plus `effect/entrypoint` because `alchemy.run.ts`/`stacks/github.ts` are Effect entrypoints) with `noEmit: true`, includes `alchemy.run.ts`, `stacks/**/*.ts`, `vite.config.ts`, `vitest.config.ts`, `site-worker.ts`, `vite-plugins.ts`, `stryker.config.ts`, `turbo.json`-driven needs; solution `tsconfig.json` is `files: []` + references app/test/node (tstyche reference added in U4). The Effect presets carry the `@effect/language-service` `plugins` block including approved `allowedUnstableApis`; remove the local `plugins` override from the old base config and confirm `effect/http`/`effect/rpc` diagnostics are clean under Effect 4.2.1.
  - `apps/site-e2e`: app project for `browser.fixture.ts` types/test harness? Follow the template roles: `tsconfig.app.json` (`bundler/dom` + `effect/entrypoint`, `types: ["node", "vite/client"]`, includes `browser.fixture.ts`/non-`.e2e.ts` sources or the package's source tree), `tsconfig.test.json` for `*.e2e.ts`, `tsconfig.node.json` (`@systemfsoftware/tsconfig/node`, `noEmit`, includes `playwright.config.ts`, `vitest.config.ts`, etc.). If the e2e package has only tests, keep app project for shared fixtures and test project for specs as the README's run path covers both.
  - `apps/web`: `tsconfig.app.json` extends `@systemfsoftware/tsconfig/bundler/dom` (no Effect preset), `composite: true`, `emitDeclarationOnly: true`, cache buildinfo, includes `src/**/*.ts`, `src/**/*.tsx`; `tsconfig.node.json` extends `@systemfsoftware/tsconfig/node`, `noEmit: true`, includes `vite.config.ts`; `tsconfig.json` references both. (No tests exist; no test project or `test-types`.)
  - Root `tsconfig.node.json` keeps extending `@systemfsoftware/tsconfig/node`; root scripts swap to tsrs (`--noEmit --checkers 2 -p tsconfig.node.json`) through `./bin/sandboxed`.
  - `gate:tasks` needs no command edit: its `typecheck:node` entry invokes the root script updated above.
  - Per-package `prepare`: `tsr if-present . --project=tsconfig.app.json --project=tsconfig.test.json --project=tsconfig.node.json` (apps/site, apps/site-e2e) and app/node project list for apps/web.
- **Execution note:** Do not add `tsconfig.tstyche.json` or reference it from solution configs in this unit; U4 creates the tstyche project and adds the reference/script. Run the tsrs-vs-`tsc` comparison on site, site-e2e and web in this unit and record it in the PR body.
- **Patterns to follow:** `@systemfsoftware/tsconfig` presets and its README matrix (`bundler/dom`, `bundler/no-dom`, `node`, `effect/entrypoint`); org package scripts in public repos.
- **Test expectation:** Behavior change to the typecheck gate; scenarios:
  - A seeded type error in an app file fails `pnpm typecheck` (tsrs app project).
  - A seeded type error in a `*.e2e.ts` file fails `pnpm typecheck` (test project).
  - A seeded type error in `alchemy.run.ts` or `vite.config.ts` fails `pnpm typecheck` (node project).
  - A seeded type error in root tooling (`stryker.shared.ts`) fails root `typecheck:node`.
  - Clean tree passes `pnpm typecheck` on all packages and root; `tsrs -b` output matches `tsc`'s diagnostics for each migrated project.
- **Verification:** the above probes (red then reverted green), plus `pnpm typecheck`.

### U3. Switch lint and staged lint to tsrs and fix new-preset findings

- **Goal:** All `lint` scripts and staged lint run through `effect-tsgo --tsrs-lint oxlint --type-aware` with `@systemfsoftware/oxlint-config-recommended@10.0.2`; every violation is fixed in code; guestbook decision/test structure satisfies the new preset.
- **Requirements:** R3, R6, R7 (type tests land in U4).
- **Dependencies:** U1, U2 (project configs exist; `tsrs-lint` reads them).
- **Files:**
  - `apps/site/package.json` (`lint` script)
  - `apps/site-e2e/package.json` (`lint` script)
  - `apps/web/package.json` (`lint` script; devDependencies `oxlint`, `@systemfsoftware/oxlint-config-recommended`)
  - `apps/web/oxlint.config.ts` (new, extending `../../oxlint.shared.ts`)
  - root `package.json` (`lint` script: `turbo lint lint:suppressions` unchanged; `lint:conventions` added in U5)
  - `.lintstagedrc.js` (tsrs-lint invocation)
  - `oxlint.shared.ts` (keep only starter-specific additions the preset does not carry; drop anything duplicate with 10.0.2 while keeping the local rule plugins `workflow-property-subject`, `decision-code-imports`, `effecttsgo`, and cell-architecture gritlint wiring)
  - `decision-code.json` (new kernel manifest with xstate proof)
  - `decision-code` local rule plugin/config files (only if existing paths differ; keep the rule's runtime config reading `decision-code.json`)
  - `apps/site/vitest.config.ts` (add `test.includeSource: ['src/**/*.ts']`)
  - `apps/site/src/features/guestbook/guestbook.schema.ts` (in-source separation property with vitest reference)
  - `apps/site/src/features/guestbook/__tests__/moderate-guestbook-entry.workflow.property.test.ts` (remove local-subject decode property and `STATE_NAMES`; replace `JSON.stringify` equality with Effect structural equality if flagged)
  - Any other source/test file the new preset flags (e.g. schema/workflow files with forbidden imports, complexity/type-aware findings)
  - `apps/site/turbo.json` lint inputs (`$TURBO_ROOT$/decision-code.json`, `$TURBO_ROOT$/oxlint.shared.ts`, `$TURBO_ROOT$/decision-code-*.json` or equivalent if the rule reads manifest path)
  - root `turbo.json` lint inputs (`$TURBO_ROOT$/decision-code.json` and shared config)
- **Approach:**
  - Wire the lint scripts exactly as KTD1 (`--type-aware`, `--threads 2`, format env passthrough, `TSRS_LINT_RUN_EXTERNAL_CODE=1`). `oxlint.shared.ts` extends the installed recommended preset and retains starter-only plugins/rules; apps' `oxlint.config.ts` extend the root shared file with package-relative includes/ignores.
  - Run `pnpm lint` package by package; fix each finding in source. No disable comments, config ignores, or allowlists (GRADERS SF-GATE-6, pack `check-hygiene`).
  - In-source separation property: module-level `if (import.meta.vitest !== void 0)` in `guestbook.schema.ts`, draw from base string type, expected verdict derived from the domain contract (pack `property-testing`, `refusal-properties-draw-from-the-base-type.md`); workflow property file keeps only `moderateGuestbookEntry`-subject properties (pack `property-testing`, `workflow-properties-tie-each-decision-to-the-command.md`). Workflow property tests remain real `it.prop` tests under `__tests__` as workflow laws, not in-source (pack `testing`, `tests-reach-only-the-published-surface.md`).
  - Add `decision-code.json` with the xstate kernel proof and confirm `decision-code-imports` accepts all guestbook imports; check whether the workflow's `@systemfsoftware/xstate` import is a value import of the kernel as the rule expects and add the manifest entry shape the local rule documents.
  - `.lintstagedrc.js`: replace direct `effect-tsgo oxlint` with the tsrs command through the sandboxed runner; preserve `--fix --quiet` and file-argument forwarding.
- **Execution note:** Report any finding that cannot be fixed without suppression instead of suppressing it. The `effecttsgo` rules shape Effect code and may flag schema/workflow patterns; fix by idiomatic Effect changes, not comments.
- **Patterns to follow:** org lint scripts; `oxlint.shared.ts` plugin wiring; README `decision-code.json` section; property-testing pack rules cited above.
- **Test expectation:** Behavior change to lint and tests; scenarios:
  - Clean tree passes `pnpm lint` for all packages and `pnpm lint:suppressions` (existing gate) passes.
  - Seeded workflow property test with a local function as `subject` fails `workflow-property-subject` under `pnpm lint`.
  - Seeded import of `@systemfsoftware/xstate` outside manifest/proof context fails `decision-code-imports`; removing the manifest entry while keeping the import fails; restoring both passes.
  - Seeded schema separation violation (or new-preset rule violation, e.g. a forbidden pattern the preset enables) fails under the tsrs-lint command; reverted passes.
  - `vitest run apps/site/src/features/guestbook/guestbook.schema.ts` executes the in-source separation property through `includeSource`; the full guestbook property test file passes with only workflow-subject properties.
  - A staged file violating a rule is rejected by the pre-commit hook via `.lintstagedrc.js` (sandbox proof).
- **Verification:** the above probes red-then-reverted, `pnpm lint`, guestbook tests, `pnpm test:sandbox` for hook behavior.

### U4. Add tstyche 8 type tests for guestbook contracts

- **Goal:** `apps/site` owns a tstyche project referenced by its solution config and `typecheck` script, with compile-time tests of the guestbook's closed type contracts.
- **Requirements:** R2, R7.
- **Dependencies:** U2 (project shape, `typecheck` script), U3 (guestbook schema/workflow shape after preset fixes).
- **Files:**
  - `apps/site/tsconfig.tstyche.json` (new: extends `["@systemfsoftware/tsconfig/bundler/dom", "@systemfsoftware/tsconfig/effect/entrypoint"]` or the template's type-test preset, `noEmit: true`, `types: ["node", "vite/client"]`, includes `test-types/**/*.tst.ts`, references app sources as the README's type-test template does)
  - `apps/site/tstyche.json` (new: `rejectAnyType: true`, `rejectNeverType: true`)
  - `apps/site/test-types/guestbook-schema.tst.ts` (new)
  - `apps/site/test-types/guestbook-rpc.tst.ts` (new)
  - `apps/site/tsconfig.json` (add reference to `tsconfig.tstyche.json`)
  - `apps/site/package.json` (`typecheck` appends `&& tstyche`; `prepare` adds `--project=tsconfig.tstyche.json` if the template requires it)
  - `apps/site/turbo.json` typecheck inputs (`tsconfig.tstyche.json`, `tstyche.json`, `test-types/**`)
- **Approach:** Author assertions from real imported types (no local `Bad`/`Good` redeclarations, no `any`/`as`/`@ts-expect-error`, one assertion per closed contract):
  - Schema brands/decoded types: `SignGuestbookName`/`SignGuestbookMessage` (the exact exported brand types from `guestbook.schema.ts`) reject raw strings and accept only their branded decode; `StoredEntryState` encodes from `string` and decodes to the three-member state union; `EntryState` is not `string`.
  - RPC surface: request payload types for `sign` and `moderate`, success types (`GuestbookEntry`, `EntryState`), and error unions include each declared refusal tag (`SignGuestbookRefusal`, `ModerationRefusal` members including `IllegalTransition`, `StoredStateInvalid`, `TransitionConflict`, `EntryNotFound`, `DatabaseUnreachable`) rather than a widened `unknown`/`never`.
  - Each assertion must be able to fail: temporarily breaking the corresponding guarantee (e.g. widening a schema brand or error union in a scratch edit) makes `tstyche` fail, then revert.
  - Keep the shape idiomatic to `type-level-impossible-states` (assignability pairs, `expect<T>().type.toBeAssignableTo<U>()` / `not.toBeAssignableTo<U>()`); do not test runtime behavior here (covered by workflow tests).
- **Execution note:** If `apps/site` has no exported brand whose type-level contract is meaningful to a consumer, assert the closed RPC procedure contracts and stored/decoded state types only -- never add a test-only export.
- **Patterns to follow:** `@systemfsoftware/tsconfig` README tstyche template, `type-level-impossible-states` skill, pack `testing` `tests-reach-only-the-published-surface.md`.
- **Test expectation:** Compile-time gate unit; scenarios:
  - Clean tree: `pnpm --filter @endgame/site typecheck` runs tsrs then `tstyche` and passes with `rejectAnyType`/`rejectNeverType`.
  - Seeded broken contract (scratch edit widening a brand/error union): `tstyche` fails the matching assertion, then reverts.
  - `pnpm --filter @endgame/site exec tstyche --list` shows the test files are discovered (guards against an empty-input pass).
- **Verification:** the above.

### U5. Adopt gritlint conventions gate and refresh the Nix flake

- **Goal:** `gritlint check` runs from the flake and locally, wired into `pnpm lint` / CI through Turbo, and all Nix inputs are current.
- **Requirements:** R8, R11.
- **Dependencies:** U1 (new lockfile so pnpm store matches), U2 (final tsconfig files gritlint reads), U3 (final scripts/manifest).
- **Files:**
  - `flake.nix` (add `gritlint` input with `nixpkgs.follows = "nixpkgs"`; bump `systemfsoftware` input URL rev to latest main; add `gritlint` to devShell packages and an output package `packages.gritlint` if the org wrapper exposes it; keep existing `pnpm-release-management`, `comment-checker`, `dprint` inputs current)
  - `flake.lock` (refreshed via `nix flake update`)
  - `bin/gritlint` (new executable wrapper mirroring systemfsoftware's: resolve repo root, if `gritlint` on PATH exec it, else exec `nix run --no-write-lock-file "$ROOT#gritlint" -- "$@"`)
  - `gritlint.json` (new: root config with `packs ["cell-architecture", "typecheck-build-mode"]` and `ignore ["repos/**"]`)
  - `package.json` (`lint:conventions` script `./bin/gritlint check`; root `lint` script lists `lint:conventions`)
  - `turbo.json` (add root `//#lint:conventions` task with inputs for `gritlint.json`, `bin/gritlint`, `**/tsconfig*.json`, `**/package.json`, source files, `!repos/**`; add `"//#lint:conventions"` to the root `lint` task `dependsOn` and add `$TURBO_ROOT$/gritlint.json` and `$TURBO_ROOT$/bin/gritlint` to root `lint.inputs`)
  - `AGENTS.md` not edited (doc unchanged; its gate statements remain true)
- **Approach:**
  - Follow the systemfsoftware flake pattern for inputs (`systemfsoftware`, `gritlint`, `comment-checker`, `dprint`, `pnpm-release-management`) and the frozen-output devshell/package structure already in starter.
  - Bump `gritlint`'s nixpkgs follows to the repo's nixpkgs, then run `nix flake update` inside the devshell (or `nix flake lock --update-input` as appropriate) and commit `flake.lock`.
  - The `% inputs` array in `package.json` lists all `github:` inputs for `pnpm update-inputs`; add `gritlint` there if starter uses that self-update script.
  - `//#lint:conventions` in `turbo.json`: model root-task inputs on `systemfsoftware/systemfsoftware`'s root task style using `$TURBO_ROOT$` for root files and package-relative patterns for workspace files so cache keys are deterministic; `outputLogs: "errors-only"`; `cache: true`. Root `lint.inputs` includes `$TURBO_ROOT$/gritlint.json` and `$TURBO_ROOT$/bin/gritlint` so a root-only gritlint change affects package `lint` tasks under `--affected`. Verify Turbo selects the root task as a dependency when a package `lint` runs (dry-run probe) and that it runs under `turbo run lint` root script.
- **Execution note:** The flake's pnpm store is derived from `pnpm-lock.yaml` at evaluation; after U1's lockfile change run `nix develop` with the updated flake so the store matches. Do not run `nix flake update` with `--refresh` if it pulls unintended non-following inputs; keep only org inputs and systemfsoftware's follows.
- **Patterns to follow:** the public `systemfsoftware/systemfsoftware` `flake.nix`; `bin/gritlint` in the org's public repos; existing starter sandbox-proofs flake checks.
- **Test expectation:** Behavior change to the conventions gate and devshell; scenarios:
  - `nix develop --command gritlint --version` (or `gritlint version`) succeeds and `bin/gritlint check` on the clean tree exits 0.
  - Seeded `typecheck-build-mode` violation (temporarily replace `apps/site`'s `typecheck` script with `effect-tsgo tsrs --noEmit --checkers 2` while its `tsconfig.json` is reference-only) fails `gritlint check` with the expected rule message; revert.
  - Seeded `cell-architecture` violation (add an exported `Layer` to `apps/site/src/features/guestbook/site-database.service.ts`, then revert) fails with the expected rule; revert. (Use a source file whose rule is enrolled and restore exactly.)
  - `turbo run lint --dry=json --filter=@endgame/site` includes `//#lint:conventions`; `turbo run lint --affected --dry=json` with a package-only change and with a root-only `gritlint.json` change each include it; a clean full `pnpm lint` runs it once.
  - `pnpm test:sandbox` and `pnpm test:scripts` pass with the refreshed flake/lockfile.
- **Verification:** the above probes, `pnpm lint`, `nix flake check` (no-build if supported), `nix develop --command true`.

### U6. Migrate Stryker to 23.3.0 on-demand configuration

- **Goal:** Mutation tooling loads under `@systemfsoftware/stryker-js@23.3.0`, typechecks through the new node project, keeps the enrolled scope and 100% threshold, and runs only on demand with the tool's opt-in env.
- **Requirements:** R10.
- **Dependencies:** U1 (Stryker packages installed), U2 (node tsconfig project covers `stryker.config.ts`), U5 (final devshell/pnpm store; can be done locally before U5 completes but gates verified after).
- **Files:**
  - `stryker.shared.ts` (typed config for 23.3.0: `defineConfig`/`StrykerConfig` or `PartialStrykerOptions` as the 23.3.0 package exports; preserve the existing test runner, TypeScript checker, ignorers, thresholds, and `cleanTempDir`/tempDirCache settings in the new option names)
  - `apps/site/stryker.config.ts` (spread shared config; keep `mutate` scope; export typed config using the package's exported type)
  - `apps/site/package.json` (`mutation` script: `ALLOW_LOCAL_MUTATION=1 stryker run`)
  - `README.md` mutation section (if it must mention the script already sets the opt-in; no CI change)
- **Approach:** Read the installed 23.3.0 type declarations after U1 to map removed/renamed options (e.g. reporters, `progress` output, `vitest` runner options, checker settings, ignorers). Preserve starter's mutation enrollment (all `**/*.workflow.ts` decision modules and their property tests, 100% break threshold); do not expand scope. The config is an on-demand tool, not a CI gate.
- **Execution note:** Prefer `defineConfig` if 23.3.0 exports it; otherwise use the exact exported options type. Do not add an `as` cast to satisfy the editor -- solve type mismatches by using the declared option names.
- **Patterns to follow:** `stryker.shared.ts` current structure; org Stryker 23 configuration; 23.3.0 package declarations.
- **Test expectation:** Behavior of the on-demand mutation command; scenarios:
  - `pnpm --filter @endgame/site mutation -- --dryRunOnly` (or the 23.3.0 dry-run flag per its README) loads the config, prints the planned mutation scope, and exits 0 without mutating (if dry-run is unavailable, `stryker --help` + typecheck + a scoped single-file run is the fallback proof, recorded in the PR).
  - `pnpm typecheck` covers `stryker.shared.ts`/`stryker.config.ts` (node projects) with no errors.
  - A normal `mutation` invocation without `ALLOW_LOCAL_MUTATION` set manually still works because the script sets it (prove by running the script; kill after the dry-run/first progress line if a full run is long).
- **Verification:** the above; no mutation run is added to CI or any gate.

### U7. Update documentation for the new stack and remaining limits

- **Goal:** README and CONTRIBUTING reflect the new toolchain, commands, and removal paths; no stale command or claim remains.
- **Requirements:** R12, R9 (document the toolchain pin policy and why), R10 (mutation opt-in), R8 (gritlint), R4 (tsconfig layout).
- **Dependencies:** U2, U3, U4, U5, U6 (document what actually landed).
- **Files:**
  - `README.md` (stack/commands table: `pnpm typecheck` runs tsrs + tstyche, `pnpm lint` runs tsrs-lint + gritlint + suppressions, type tests live in `test-types`, mutation on-demand with `ALLOW_LOCAL_MUTATION=1` set by script; plugin/version-pin policy paragraph explaining toolchain pins follow `oxlint-config-recommended` peers; guestbook removal procedure adds deleting `decision-code.json`'s xstate entry; any section referencing old lint/typecheck commands updated; any local `pnpm check:ci` instruction aligned with AGENTS.md's never-run-locally rule)
  - `CONTRIBUTING.md` (workflow commands: same command names as today, plus type tests/tstyche and `pnpm lint:conventions`; replace the stale "run `pnpm check:ci` locally" prerequisite with the local gates and the CI-on-pushed-head rule; setup unchanged; devshell now includes `gritlint`)
  - Keep `AGENTS.md` unchanged unless a literal command in it becomes false (verify against final scripts; its gate/CI statements remain accurate).
- **Approach:** Edit only statements changed by this stack; keep the README's existing style (tables, command blocks). Update the README guestbook removal steps in the same list where the `@systemfsoftware/xstate` dependency removal is described. Do not add implementation diary details or probe logs to docs; evidence belongs in the PR body.
- **Patterns to follow:** README command blocks and removal steps; CONTRIBUTING workflow command list.
- **Test expectation:** none -- documentation-only unit; verified by reading commands against the final package scripts and by dprint format check.
- **Verification:** `pnpm format:check`; every command in README/CONTRIBUTING exists in root/package `package.json` scripts; no stale `effect-tsgo oxlint` or `tsc --noEmit` command remains in docs.

## Verification Contract

Local verification per AGENTS.md (do not run `pnpm check:ci` locally; CI runs the reusable fast/full workflow on the pushed head):

| Gate                                                                                                                                                 | Command                                                                                                                                                                                                                                                                                  | Covers         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Formatting                                                                                                                                           | `pnpm format:check`                                                                                                                                                                                                                                                                      | START-1        |
| Typecheck stack                                                                                                                                      | `pnpm typecheck` (and root `pnpm typecheck:node`)                                                                                                                                                                                                                                        | R1, R2, R4, R5 |
| Type tests                                                                                                                                           | included in `pnpm typecheck`; `pnpm --filter @endgame/site exec tstyche --list`                                                                                                                                                                                                          | R2, R7         |
| Lint stack                                                                                                                                           | `pnpm lint` (package tsrs-lint, root `//#lint:conventions`, `lint:suppressions`)                                                                                                                                                                                                         | R3, R6, R8     |
| Conventions direct                                                                                                                                   | `pnpm lint:conventions` (inside `nix develop`)                                                                                                                                                                                                                                           | R8             |
| Unit/integration tests                                                                                                                               | `pnpm test`                                                                                                                                                                                                                                                                              | R6, R12        |
| Sandbox/scripts proofs                                                                                                                               | `pnpm test:sandbox`, `pnpm test:scripts`                                                                                                                                                                                                                                                 | R8, R11        |
| Build/dist                                                                                                                                           | `pnpm gate:dist`                                                                                                                                                                                                                                                                         | R1, R9         |
| E2E journeys                                                                                                                                         | `pnpm journeys` (against `pnpm dev`)                                                                                                                                                                                                                                                     | R5, R12        |
| CI handoff                                                                                                                                           | reusable CI workflow on the pushed head (`.github/workflows/ci.yml`: fast `turbo run format:check typecheck typecheck:node lint lint:suppressions --affected`; full `turbo run format:check lint typecheck test`); local `pnpm check:ci` mirrors it and is never run locally (AGENTS.md) | all            |
| Seeded probes (each must show the gate refusing the seeded violation and passing after revert; record command + failing line + pass in the PR body): |                                                                                                                                                                                                                                                                                          |                |

1. U2: type error in app, test, node, and root tooling projects fails `pnpm typecheck`; clean tree passes; `tsrs -b` matches `tsc` diagnostics.
2. U3: local workflow property subject fails `workflow-property-subject`; missing xstate manifest fails `decision-code-imports`; staged violating file fails pre-commit hook; in-source separation property runs through `includeSource`.
3. U4: widened brand/error type fails `tstyche`; `--list` shows tests.
4. U5: `typecheck-build-mode` seeded script fails gritlint; `cell-architecture` seeded Layer export fails gritlint; `//#lint:conventions` appears in `turbo run lint --dry=json` and `--affected --dry=json`.
5. U6: Stryker config loads via dry-run/fallback; `ALLOW_LOCAL_MUTATION` set in script.
6. Existing `no-inline-suppression` still catches a seeded disable comment (confirms the lint command change did not disable the check).

## Definition of Done

- Every R requirement is met; every probe above was run on the final tree after the last edit and its evidence recorded in the PR body.
- The PR commits the plan document with the code (plan first), installs with `pnpm install --frozen-lockfile` inside the sandbox with no peer warnings for constrained pins, and passes all local gates above (format, typecheck incl. tstyche, lint incl. gritlint, tests, sandbox proofs, scripts, gate:dist, journeys).
- No temporary probe edits, probe scripts, or `/tmp` artifacts remain; no inline lint suppressions, rule disables, allowlists, or baselines were added; no `.github/workflows/**`, `commitlint.config.ts`, or `repos/**` edits (no subtree changes of any kind).
- README and CONTRIBUTING match the final scripts and commands; the reusable CI workflow (`fast`/`full`) passes on the pushed head, with local `pnpm check:ci` never run.
