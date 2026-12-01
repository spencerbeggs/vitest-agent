# @vitest-agent/pnpm-plugin-vitest-agent

A published pnpm **config dependency** (not a library): it serves `catalog:vitest-agent` and `catalog:vitest`, each with a `:peers` twin, to consuming workspaces. Ported from `@effected/pnpm-plugin-effected` (spencerbeggs/effected); read that package's `CLAUDE.md` for the full rationale of the pattern. Issue #766.

## Layout

- `lib/configs/pnpm-config.plugin.ts`: the `PnpmConfigPlugin(...)` call. **The catalog literal must stay inline at the call site**: the `rolldown-pnpm-config upgrade` CLI finds it by statically walking that argument.
- `src/pnpmfile.ts` (shipped as the loose `pnpmfile.mjs`) re-exports the generated `updateConfig`; `src/index.ts` exports the declared catalogs. Both import `rolldown-pnpm-config/virtual/*`, which `bundleNodeModules = true` inlines: pnpm installs a config dependency without its dependencies, so these are never declared (the allowance lives in `packages/plugin/__test__/undeclared-imports.test.ts`).
- The config's `sync` block drives `rolldown-pnpm-config sync` (issue #771): catalog `vitest-agent`, members `@vitest-agent/*` minus `@vitest-agent/sidecar-*`, commit scope `pnpm-plugin-vitest-agent`, no breaking-floor pass (every family package is past 1.0 and pins siblings with `workspace:*`). This package's `catalog:sync` / `catalog:check` scripts run it, and the root aliases filter to them. Load the `rolldown-pnpm-config` skill before touching any of it.
- `sync --local` is the push-time gate run by `.husky/pre-push` after it builds this package: membership plus the exported `vitest` / `vitest:peers` blocks against the BUILT pnpmfile. Offline, no release plan, and no version drift, which a branch with a changeset always has until the release PR syncs. Call it directly: `pnpm catalog:check --local` becomes `sync --check --local`, a usage error (exit 64).
- `.github/workflows/catalog-sync.yml` (repo root, from the skill's `assets/catalog-sync.yml`) runs `sync --check --format json` on the `changeset-release/main` PR, branches on the report's `evaluated` and drift, syncs, and commits a signed fix to `main`.

## Rules

- **This package is absent from its own catalog, and must stay absent.** Catalogue it and every rewrite bumps it, which invalidates the catalog: a release loop with no termination condition.
- The four `@vitest-agent/sidecar-*` platform packages are absent too (`sync.members.exclude`); they reach consumers as `optionalDependencies` of `@vitest-agent/sidecar`.
- Every `vitest-agent` entry is `{ dependency: "^X.Y.Z", peer: { value: "^X.Y.0", strategy: "lock-minor" }, source: "workspace" }` (the rolldown-pnpm-config 4 entry shape; `range`, an entry-level `strategy` and `source: "registry"` fail the build). Never hand-edit a version; run `pnpm catalog:sync`.
- The `vitest` catalog is the source of truth for this repo's Vitest versions. Its `:peers` ranges are what `@vitest-agent/plugin` publishes as peers (`catalog:vitest:peers`). `sync --local` (pre-push) fails when the root `pnpm-workspace.yaml` `vitest` / `vitest:peers` blocks disagree with what the built plugin serves.
- **User-run only** (root aliases exist for all three: `pnpm pnpm:up` / `pnpm:preview` / `pnpm:export` filter to this package): `pnpm pnpm:up` (interactive upgrade, the only way the `vitest` catalog moves) and `pnpm pnpm:export` (writes the catalogs into the root `pnpm-workspace.yaml`). Agents may run `pnpm pnpm:preview`, `pnpm catalog:check` and `pnpm catalog:sync`.
- Besides the catalogs it serves `publicHoistPattern: ["vitest", "@vitest/*", "vite"]` (root reach for the bin, coverage providers and vite) and `minimumReleaseAgeExclude: ["@vitest-agent/*"]`. Both lists union with other plugins' and a consumer cannot subtract an entry, so **never serve a third-party name in `minimumReleaseAgeExclude`**: it switches off every consumer's quarantine for that package. This repo's own Vitest exemption lives in `local` (export-only).
- Membership counts `publishConfig.access === "public"`, never `private === false`.
- This package has no tests of its own: membership, the served catalogs and the export are the `rolldown-pnpm-config` CLI's contract, gated by `sync --local` and `sync --check`. Do not re-test them here.
