# CLAUDE.md

This file provides guidance to Claude Code when working with code in this
repository.

## Workspace Layout

This is a pnpm monorepo. Workspaces are defined in `pnpm-workspace.yaml`:

| Workspace | Path | Purpose |
| --------- | ---- | ------- |
| `@vitest-agent/sdk` | `packages/sdk/` | Platform-free core: Effect Schemas, public reporter + dispatcher contracts, tagged errors, pure utils, `./schemas/*.json` (no internal deps, no `node:`) |
| `@vitest-agent/engine` | `packages/engine/` | Platform half: Effect services and Live layers, SQLite assembly on `@effected/store` (`makeSqliteStack` for `data.db`, keyed stores for `sessions.db` / `registry.db`), migrations, `PlatformLive` (the one platform layer both front ends provide), `resolveProjectDir`, hook programs, session recovery, `./testing` |
| `@vitest-agent/plugin` | `packages/plugin/` | Vitest plugin (`AgentPlugin`), internal reporter class, `CoverageAnalyzer`, `ConfigValidation`, `ReporterLive`; the carrier that declares the `vitest-agent` and `vitest-agent-mcp` bins |
| `@vitest-agent/reporter` | `packages/reporter/` | Default reporter package and reference package for custom-reporter authors: ships `DefaultVitestAgentReporter`, owns the `stream` live view's lifetime (`startLiveView` over `@effected/cli-kit`'s `CliUi.liveDetached`, closed via the optional `VitestAgentReporter.close` at Vitest's close), re-exports the `VitestAgentReporterFactory` contract types from sdk plus the dispatch helpers from ui |
| `@vitest-agent/cli` | `packages/cli/` | CLI bin (`vitest-agent`) |
| `@vitest-agent/mcp` | `packages/mcp/` | MCP server bin (`vitest-agent-mcp`) |
| `@vitest-agent/ui` | `packages/ui/` | Pure rendering-primitives library: shape-tailored dispatcher matrix (run-shape x outcome cells), reducer, agent + Ink render paths, synthesizers. Knows nothing about the reporter lifecycle |
| `@vitest-agent/pnpm-plugin-vitest-agent` | `packages/pnpm-plugin-vitest-agent/` | pnpm config dependency (built with `rolldown-pnpm-config`) serving `catalog:vitest-agent` (every publishable family package but itself) and `catalog:vitest` (Vitest, the coverage providers, `vite`), each with a `:peers` twin. Owns the root `pnpm catalog:check` / `catalog:sync` script and the Catalog Sync workflow. A `tooling` entry in `layers.json`: no runtime workspace edges |
| `docs` | `website/` | RSPress 2.0 user-facing documentation site for the whole family, deployed to `https://vitest-agent.dev` via Cloudflare Pages. Private (never published), versions independently |
| `playground` | `playground/` | Dogfooding sandbox — intentionally imperfect code for agent demos |
| `@vitest-agent/ai-plugins` | `plugin/` | The agent plugin (hooks, skills, the `tdd-task` and `test-engineer` agents, MCP loader), one pluginfinity source built into `plugin/builds/claude` (Claude Code) and `plugin/builds/copilot` (GitHub Copilot). Private tracking package — versioned by changesets, released on GitHub, never published to npm |

The seven publishable packages, plus the pnpm config dependency, live under `packages/`. The agent plugin at `plugin/` is a workspace member whose private `package.json` exists only so changesets can version it and so it can depend on `pluginfinity`. Root-level configs (`turbo.json`, `biome.json`, etc.) apply to all workspaces; scope commands with `--filter='./packages/<name>'`.

**Layering (the rank rule, issue #412).** Every runtime workspace edge points to a strictly lower rank; `cli` and `mcp` never import each other. The ranks are committed in the root `layers.json` (layers top-first, plus `tooling` and `unconstrained`), enforced by `packages/plugin/__test__/workspace-layering.test.ts` (`WorkspaceLayering` from `@effected/workspaces/testing`) plus per-package `__test__/boundaries.test.ts` source scans.

| Rank | Package(s) | Runtime workspace deps |
| ---- | ---------- | ---------------------- |
| 1 | `sdk` | none |
| 2 | `ui` | sdk |
| 3 | `engine`, `reporter` | engine → sdk; reporter → ui, sdk |
| 4 | `cli`, `mcp` | engine, sdk |
| 5 | `plugin` (carrier) | cli, mcp, reporter, engine, sdk |
| — | root `vitest-agent` (dev) | plugin only |

**The carrier.** `@vitest-agent/plugin` is the one package a consumer installs: it depends on cli/mcp (exact-pinned) and declares `bin.vitest-agent` / `bin.vitest-agent-mcp` itself as thin shims over `@vitest-agent/cli/main` and `@vitest-agent/mcp/main` that pass the carrier's identity as `distribution` (surfaced by `vitest-agent --version` and the MCP `ping` tool), because pnpm links only direct-dependency bins (proven under npm/pnpm/yarn/bun by a packed-install e2e when the pattern was adopted; that suite was retired in #574 for the static `undeclared-imports.test.ts` check). No `publicHoistPattern`, pnpm plugin, or manual step is involved — the workspace root devDepends on the plugin only; rationale in [Decision 70 — Carrier Pattern and Ranked Layering](okf/decisions/70-carrier-pattern-and-ranked-layering.md). Users configure `AgentPlugin({ console, coverageTargets, transport?, report? })`; the plugin injects `DefaultVitestAgentReporter` from `@vitest-agent/reporter` unless a custom `reporter` is passed.

**Legacy naming — watch out.** Pre-2.0 the whole system was one package, `vitest-agent-reporter`; prose that still says it in the whole-system sense means `@vitest-agent/plugin` (the reporter package now owns only rendering and the Ink mount). Likewise, `@vitest-agent/sdk` text older than the #412 split may describe services, layers, migrations, or `./testing` that now live in `@vitest-agent/engine`.

## Project Status

**Post-2.0: incremental migration discipline applies.** 2.x is published
and consumers carry real `data.db` history, so schema changes land as NEW
migrations: add `packages/engine/src/migrations/0012_*.ts` and onward
(`0002_test_artifacts.ts` through `0011_imported_runs.ts` exist), register each in `migrations/index.ts`'s
`PROJECT_MIGRATIONS`, and never edit `0001_initial.ts` in place. A dead
table may be dropped and recreated in a new migration; a table with data
must be ALTERed and backfilled. Breaking renames in SDK schemas, the MCP
tool surface, and CLI flags are majors with changesets, not free edits.

Six primary capabilities:

1. **`AgentPlugin` + `AgentReporter`** -- Vitest plugin (>= 5.1.0) with
   environment detection, reporter chain management, a `ConfigValidation`
   service for coverage-config diagnostics, coverage as an opt-in run
   (`--coverage`, or `coverage: true` on `run_tests`; a run without it is
   still recorded, #805), and pluggable rendering via
   `VitestAgentReporterFactory`.
2. **`vitest-agent` CLI** -- `effect/cli`-based utility-only bin with a
   four-command tree: `doctor`, `db` (`path` / `prune` / `reset` /
   `query` / `import`, the last loading run records from CI so
   `test_history` reports the tests that failed there, #810), `coverage` (`check` / `rebaseline`, #808: judges the newest
   recorded coverage of a scope against its baseline and the targets, and
   exits 1 on a regression or a missed target, so CI can report coverage
   as its own status), and `agent` -- a namespace for hook-driven plumbing
   (`triage`, `wrapup`, `record`, `register-agent`, `end-agent`,
   `check-test-path`). Test-landscape queries
   (status, overview, coverage, history, trends) moved to the MCP server.
   `--format` is scoped to `agent triage`, `agent wrapup`, `doctor`,
   `db query`, and the two `coverage` commands.
3. **Suggested actions & failure history** -- actionable suggestions in
   console output, per-test failure persistence, and test classification
   (`stable`, `new-failure`, `persistent`, `flaky`, `recovered`).
4. **Coverage targets, baselines, and trends** -- `coverageTargets` is a
   plain object of numbers and the whole recommended setup. A coverage run
   reports two verdicts: the test result, and coverage against the targets
   (`met`, `missed`, or `not-evaluated`, from `coverageVerdict` in
   `@vitest-agent/sdk`). A missed target never fails the run. Vitest's
   native `coverage.thresholds` is an opt-in hard gate, written as literal
   numbers so `autoUpdate` can rewrite them, optionally with the three
   `AgentPlugin.COVERAGE_AUTOUPDATE` tolerance functions. Trends and the
   baseline are tracked per project and scope. The baseline is the
   ratchet: the scope's highest recorded totals, kept in the database and
   never written to a config file, judged by `coverageRegression` (#808).
   A coverage read names the run it came from and whether files changed
   after it (#809). `ConfigValidation` errors when a target sits below its native
   threshold (#806). Rationale: [Decision
   91](okf/decisions/91-coverage-target-verdict.md).
5. **MCP server** -- Effect-native: `effect/ai`'s `McpServer` over
   stdio through the `@effected/mcp-kit` kit (`McpToolkit` + `McpStdio`), no MCP
   SDK, no tRPC, no zod. 31 tools (24 `Tool.make`, seven union-parameter
   `Tool.dynamic`; one file per tool in `packages/mcp/src/tools/`) gathered
   into one `Toolkit` and six
   framing-only prompts (`McpServer.prompt`). Action-keyed surface:
   per-CRUD families collapse into one tool each (`tdd_task`, `tdd_goal`,
   `tdd_behavior`, `note`, `hypothesis`, `inventory`, `test`) that dispatch
   on an `action` / `kind` discriminator; also `register_agent` and
   `tdd_artifact_list`. Every served input is strict at every object level
   (`McpToolkit.layer`, or `McpToolkit.unionHandler` for a union tool,
   rejects unknown keys naming the accepted params). Agents read `structuredContent`
   only; an internal failure is a scrubbed `isError` text, and a failure the
   agent can fix is a success-shape `ok: false` or a declared `ToolRefusal`.
   See [Decision 72](okf/decisions/72-adopt-the-effected-front-end-kit.md)
   and [Decision 73](okf/decisions/73-adoption-helpers-live-in-the-kit.md)
   (union tools, `ToolRefusal`, and the `McpGuard` crash guards all come
   from `@effected/mcp-kit`).
   `tdd_progress_push` rides the standard `notifications/message` frame
   (logger `vitest-agent/channel`), not a custom channel method.
6. **Agent plugin** -- one [pluginfinity](https://github.com/spencerbeggs/pluginfinity)
   source at `plugin/` (`pluginfinity.config.ts`) built into a Claude Code plugin
   (`plugin/builds/claude`, distributed via the marketplace as
   `vitest-agent@spencerbeggs`) and a GitHub Copilot plugin
   (`plugin/builds/copilot`); `builds/` is generated and committed, never
   edited. Ships an MCP loader (`bin/start-mcp.sh`: execs the project's own
   `node_modules/.bin/vitest-agent-mcp`, else prints a PM-specific install
   line on stderr and falls back to `npx --yes @vitest-agent/mcp@6`, pinned to
   the major the hooks were written for), lifecycle
   hooks on pluginfinity's hook library that resolve the CLI via `va_cli`
   (`VITEST_AGENT_CLI_CMD` override → relative `node_modules/.bin/vitest-agent`
   → `vitest-agent` on `PATH` → fail open with a no-op; never a package-manager
   dispatch or `npx`), the `tdd-task` subagent, the free-form `test-engineer` subagent
   (reviews, tests for existing code, failing or flaky tests, coverage,
   test config; no phase gates, hands test-first work back, #833), and 9 skills (`tdd`, the
   main agent's dispatch half and also `/vitest-agent:tdd <goal>`;
   `tdd-cycle`, the one skill preloaded into `tdd-task`, holding the gates;
   `operating-vitest-agent`; the path-triggered `test-discovery`;
   `ci-caching`; `writing-tests`, the Vitest features agents skip (assertion
   helpers, resource cleanup, conditional mocking, isolation, parallelism,
   environments); and the user-invoked `setup` / `configure` / `eject`). A topic is a
   reference page of its skill, not a skill ([Decision
   89](okf/decisions/89-plugin-skill-granularity.md)). The plugin is the primary AI
   integration surface. Its PreToolUse Bash hook is a pluginfinity module
   hook, `hooks/pre-tool-use/attribute-run.ts` (bundled to `.mjs`, run with
   `node`): it puts the active agent's ids in front of each Vitest command
   for a tracked subagent. It ships to Claude Code only: a Copilot session
   registers no agent yet. It calls no CLI. Copilot gets
   the hooks and 7 skills; `tdd-task`, `test-engineer`, `tdd` and `tdd-cycle` do not ship
   there (`targets: { copilot: false }`), and its MCP server cannot learn
   the project yet.

Effect service architecture: I/O encapsulated in Effect services with live
and test layer implementations (`@vitest-agent/engine`). All data structures
use Effect Schema definitions, exported from the platform-free
`@vitest-agent/sdk` core for consumer use.

**For everything else, this repository's design knowledge lives in the OKF
bundle at `okf/`, not in this file — load only the concept you need:**

- `okf/index.md` — the hub: one line per concept, grouped by type, across
  every subdirectory. Start here to find which concept covers a topic.
- `okf/project.md` — the system overview, boundaries, and non-goals.
- `okf/modules/<package>.md` — per-package deep dives (`sdk.md`,
  `engine.md`, `plugin.md`, `reporter.md`, `cli.md`, `mcp.md`, `ui.md`,
  `sidecar.md` (history: retired in 7.0), `claude-code-plugin.md`, `website.md`, `playground.md`,
  `workspace.md`). Load only the file for the package you are touching.
- `okf/decisions/*.md` — the "why" behind a design choice, e.g. [Decision
  70](okf/decisions/70-carrier-pattern-and-ranked-layering.md) for the
  carrier pattern and ranked layering together.
- `okf/conventions/*.md` — rules contributors and agents must follow
  (imports, test layout, schema migrations, coverage targets); see
  `okf/conventions/index.md`.
- `okf/interfaces/*.md` — contracts other code or humans depend on (the
  CLI, the MCP tool surface, `vitest-agent.config.toml`, the hook/env
  contract); see `okf/interfaces/index.md`.
- `okf/models/sqlite-schema.md` — the three SQLite stacks, their tables,
  attribution columns, and cascade rules.
- `okf/runbooks/*.md` — repeatable procedures: [add a schema
  migration](okf/runbooks/add-a-migration.md), [add an MCP
  tool](okf/runbooks/add-an-mcp-tool.md), [release a
  package](okf/runbooks/release.md), [reset the local
  database](okf/runbooks/reset-the-database.md).
- `okf/gotchas/*.md`, `okf/limitations/*.md`, `okf/invariants/*.md` —
  traps, known edges, and properties held by construction; see each
  directory's `index.md`.
- `okf/incidents/*.md` — dated failures with their root cause and the
  guard now in place, e.g. [stranded live-view
  headers](okf/incidents/2026-10-07-stranded-live-view-headers.md), the
  case behind [Decision
  79](okf/decisions/79-capture-stray-output-at-vitest-logger-streams.md)'s
  stray-output capture.

**For agent plugin details:**
[`okf/modules/claude-code-plugin.md`](okf/modules/claude-code-plugin.md)
(hooks, the tdd-task and test-engineer agents, skills, MCP loader, dogfood workflow) and
`plugin/CLAUDE.md` (layout, pluginfinity commands, per-host differences and quick-reference tables).

## Database Location

The SQLite `data.db` lives at a deterministic XDG-derived path:

```text
$XDG_DATA_HOME/vitest-agent/<workspaceKey>/data.db
```

`<workspaceKey>` comes from the nearest `package.json` above the project
directory (normally the root one): the repository its `repository.url`
names, as `@effected/git`'s `GitRemote.identity` keys it (`host/path` with the
port and user dropped, the path lowercased only on github.com, gitlab.com and
bitbucket.org, npm shorthand expanded first), written as `host__path` (this
repo resolves to `github.com__spencerbeggs__vitest-agent`), else its `name` normalized for
filesystem safety (`@org/pkg` -> `@org__pkg`). The documented fallback when
`XDG_DATA_HOME` is unset is `~/.local/share/vitest-agent/<workspaceKey>/data.db`.
Every checkout and git worktree of a repository therefore shares one
`data.db`; `test_runs.git_worktree_dir` tells their runs apart.

Resolution precedence (highest first):

1. Programmatic `reporterOptions.cacheDir` option.
2. `cacheDir` field in `vitest-agent.config.toml` at the workspace root.
3. `projectKey` field in `vitest-agent.config.toml`.
4. The repository identity of the nearest `package.json`'s `repository.url` (default).
5. That `package.json`'s normalized `name`.
6. The project directory's basename, then the literal `anonymous-project`.

See [Interface: `vitest-agent.config.toml`](okf/interfaces/config-toml.md) for
the field contract and [Decision
31](okf/decisions/31-deterministic-xdg-path-resolution.md) for why the key is
identity rather than a path hash; an unresolvable identity is not a thrown
`WorkspaceRootNotFoundError`. A
`~/.vitest-agent/<workspaceKey>/data.db` left by older reporter/MCP versions
is orphaned, not read: see [Gotcha: legacy reporter data
root](okf/gotchas/legacy-reporter-data-root.md).

## Cross-package versioning

Every `@vitest-agent/*` package versions independently (no lockstep `fixed` group); a change bumps only that package plus a patch ripple to its workspace dependents (`updateInternalDependencies: "patch"`). Consumers only install `@vitest-agent/plugin`, so family version skew is invisible to them; the former runtime drift check was removed, and each package's `CURRENT_<PKG>_VERSION` (inlined at build time) is a public introspection API nothing imports internally.

The agent plugin versions through the private `@vitest-agent/ai-plugins` tracking package (formerly `@vitest-agent/claude-code-plugin`); `.changeset/config.json` maps its `versionFiles` to both built manifests, `plugin/builds/claude/.claude-plugin/plugin.json` and `plugin/builds/copilot/plugin.json` (`$.version`), so a version bump keeps `pluginfinity build --check` clean. Write changesets naming `@vitest-agent/ai-plugins` for plugin-only changes — bumping `@vitest-agent/plugin` for a plugin edit forces a pointless npm publish.

## Build Pipeline

Each package builds with the kit's `effected package build` (the `effected`
bin of the root devDependency `@effected/plugin`), the one `build` script
every package defines. It reads the package's `package.json` and an optional
`effected.toml`, and writes one target, `dist/prod/npm/{pkg,meta}` plus
`dist/prod/issues.json` and `targets.json`. There is no dev build:
`publishConfig.directory` is gone, so a workspace link resolves to the
sibling's `src/*.ts`, and tests, `tsgo` and the bundler read source directly.

| `effected.toml` | Packages | Why |
| --------------- | -------- | --- |
| `[package.build.meta] localPaths` | `cli`, `engine`, `mcp`, `plugin`, `reporter`, `sdk`, `ui` | Copies each API model to `website/lib/models/<pkg>` for the docs site |
| `[package.build] copy = ["../../schemas"]` | `sdk` | Ships the repo-root `schemas/` behind `./schemas/*.json` |
| `[package.build] bundledPackages` | `ui`, `reporter` | Inlines sibling contract types into the API model; these two also `dependsOn: ["^build"]` |

Each source `package.json` is marked `"private": true` — **intentional**: the
build rewrites `exports`, sets `private: false`, and strips devDependencies in
the emitted manifest. Never set `"private": false` in a source
`package.json`.

**Source links run under tsx.** `pnpm-workspace.yaml` sets
`nodeOptions: --import=tsx`, which reaches only pnpm-started processes:

- The carrier bins (`packages/plugin/src/bin/*.ts`) register tsx themselves
  when run from source, so hooks and the MCP loader work from a bare `claude`
  session. That dynamic import is a sanctioned exception to the
  static-imports rule.
- An e2e that spawns a built bin passes an absolute `--import` tsx URL
  (`TSX_ENV` in `packages/cli/__test__/utils/cli-test.ts`, and
  `packages/mcp/__test__/utils/mcp-process.ts`).
- Every `packages/ui/src/ink/*.tsx` starts with `/** @jsxRuntime automatic */`,
  because tsx applies one tsconfig per process.
- The website scripts clear the variable (`NODE_OPTIONS= rspress …`), because
  it breaks rspress SSG.

Turbo orchestration: one `build` task depends on `types:check`, which depends
on `^types:check`. Cache excludes `*.md`, `.changeset/**`, `.claude/**`,
`.github/**`.

### Tool References

| Package | Purpose | GitHub |
| ------- | ------- | ------ |
| `@effected/plugin` | `effected package build`, `effected schema`, the shared tsconfig presets | [spencerbeggs/effected](https://github.com/spencerbeggs/effected) |
| silk | Bundles commitlint config, lint-staged preset, and Biome config | [savvy-web/silk](https://github.com/savvy-web/silk) |
| changesets | Versioning, changelogs, release management | [savvy-web/changesets](https://github.com/savvy-web/changesets) |

**For build pipeline and tooling rationale:**
[`okf/modules/workspace.md`](okf/modules/workspace.md) — the build pipeline,
layering rules, and root-level tooling every package shares.

## Commands

### Development

```bash
pnpm run lint              # Check code with Biome
pnpm run lint:fix          # Auto-fix lint issues
pnpm run lint:fix:unsafe   # Auto-fix including unsafe transforms
pnpm run lint:md           # Check markdown with markdownlint
pnpm run lint:md:fix       # Auto-fix markdown issues
pnpm run typecheck         # Type-check all packages via Turbo (runs tsgo per package)
pnpm run test              # Run all tests across all packages (no coverage)
pnpm run test:watch        # Run tests in watch mode
pnpm run test:coverage     # Run tests with v8 coverage report
```

### Building

```bash
pnpm run build             # Build every publishable package via Turbo (excludes the docs site)
pnpm run ci:build          # Same with CI=true
```

To build a specific package, use the Turbo filter:

```bash
turbo run build --filter='./packages/sdk'
turbo run build --filter='./packages/cli'
```

`vitest.setup.ts` builds `cli`, `mcp` and `plugin` before the suite, since
their e2e tests spawn the built bins. The API Extractor / tsdoc pass runs
inside the build (`dist/prod/issues.json`; read `buildOk` first) and is not a
user command. Dispatch `tsdoctor` when a build reports `ae-*` issues.

### Running a Specific Test

```bash
pnpm vitest run packages/engine/__test__/resolve-data-path.test.ts
```

## Code Quality and Hooks

Biome (`biome.json`, extends `@savvy-web/silk/biome`) lints and formats; commitlint (`lib/configs/commitlint.config.ts`, `CommitlintConfig.silk()`) enforces conventional commits with DCO signoff. Husky: `pre-commit` runs lint-staged (Biome on staged files), `commit-msg` runs commitlint, `pre-push` builds the pnpm config dependency, runs `rolldown-pnpm-config sync --local` in that package (catalog membership, and `pnpm-workspace.yaml`'s vitest catalogs against the built plugin; `pnpm catalog:check --local` would pass `--check --local`, a usage error) and `pluginfinity build --check` on `plugin/builds`, `post-checkout` / `post-merge` do package-manager setup.

## Conventions

### Imports

- Use `.js` extensions for relative imports (ESM requirement).
- Use `node:` protocol for Node.js built-ins (e.g.,
  `import fs from 'node:fs'`).
- Separate type imports: `import type { Foo } from './bar.js'`.
- Cross-package imports use the package name
  (`import { DataStore } from "@vitest-agent/engine"`,
  `import { AgentReport } from "@vitest-agent/sdk"`),
  never relative paths across package boundaries.
- **Static imports everywhere.** Dynamic `await import(...)` is not a house
  pattern. Sanctioned exceptions: `packages/mcp/src/main.ts` (crash guards
  must register before the server graph evaluates), the carrier bins under
  `packages/plugin/src/bin/` (tsx registration when run from source), and
  the reporter's two
  lazy view loads — `packages/reporter/src/liveView.ts`
  (`CliUi.lazyView(() => import("./streamView.js"))`) and
  `packages/reporter/src/defaultReporter.ts` (`import("./humanReport.js")`)
  — so importing the reporter never loads React or Ink (issue #562). The
  reporter's pair is pinned by `packages/reporter/__test__/boundaries.test.ts`.
- **React/Ink stay behind `@vitest-agent/ui/ink`.** Every Ink-touching ui
  module lives under `packages/ui/src/ink/` (the `./ink` subpath); the ui root
  imports no `ink`/`react`, pinned by `packages/ui/__test__/boundaries.test.ts`.
  Rationale and measured module counts: [Decision
  78](okf/decisions/78-ink-half-behind-a-ui-subpath-and-lazy-reporter-views.md).

### Entry points and package boundaries

- **Front-end entry contract** (`cli`, `mcp`): `src/bin.ts` is a shebang shim,
  `src/main.ts` owns the process and is exported at `./main` (so the carrier
  can ship the same bin), `src/index.ts` is a side-effect-free barrel, and
  `CURRENT_<PKG>_VERSION` lives in `src/version.ts`. See [Convention:
  Front-end entry contract](okf/conventions/front-end-entry-contract.md).
- **Boundary tests** (`packages/{sdk,engine,cli,mcp,ui,reporter}/__test__/boundaries.test.ts`):
  all six run `SourceBoundary.scan` from `@effected/workspaces/testing`. sdk
  imports no `node:*` / Node built-in / `@effect/platform-node` /
  `@effect/sql-sqlite-node` / `@effected/*` and never reads `process`; engine
  never reads `process` with no allowlist and never imports a front end; cli
  and mcp read `process` only through narrow allowlists (`main.ts`, plus
  `commands/**` or `tools/run-tests.ts`) and never import each other; mcp
  also keeps stdout clean (no `console` stdout, stdout writes only in
  `tools/run-tests.ts`); the token `process.env.__PACKAGE_VERSION__` may
  appear only in each package's `version.ts` (a `forbidTokens` rule waived
  for `version.ts`); ui imports `ink` / `react` only under `src/ink/`;
  reporter imports them only in its two lazily loaded view modules
  (`streamView.ts`, `humanReport.ts`). Details: [Invariant: package
  boundaries](okf/invariants/package-boundaries.md), [Invariant: ranked
  layering](okf/invariants/ranked-layering.md), [Decision
  70](okf/decisions/70-carrier-pattern-and-ranked-layering.md), and
  [`okf/modules/engine.md`](okf/modules/engine.md).

### Dependencies

- Effect v4 collapsed the standalone `@effect/*` packages into `effect/*` namespaces (`effect/cli`, `effect/sql`, `effect/ai`). The only separate `@effect/*` packages left are `@effect/platform-node` and `@effect/sql-sqlite-node`. All come from `catalog:effected`, the one catalog `@effected/pnpm-plugin-effected` serves for the Effect family and the kit, held to one Effect minor; `catalog:silk` is the v3 catalog. The 4.0.7 toolchain bridge (`.pnpmfile.cjs`) is gone: the workspace's own packages and the build toolchain (`@effected/plugin`) resolve one `effect` 4.2. Published dev tools still on the previous kit release (okfit, pluginfinity, silk, tsdoctor, `rolldown-pnpm-config`, `rspress-plugin-api-extractor`) keep their own copies of the kit packages they pinned, each inside its own closure; those clear as the tools republish. Two `overrides` in `pnpm-workspace.yaml` (`@effected/bun>@effected/npm` and `@effected/package-json>@effected/npm`) are a temporary bridge from the kit 0.29.8 upgrade: without them pnpm dedupes those two `^0.38.0` ranges down to the tools' 0.38.0 and `@effected/workspaces` loads two `@effected/npm` copies. Delete both once the tools release on the new kit (the formatter strips YAML comments, so the note lives here). **The published closure is sealed:** every published package's `dependencies` / `optionalDependencies` on `effect`, `@effect/*` and `@effected/*` are written `catalog:effected:exact` (published as plain versions, so the carrier installs beside an app on any other kit or Effect release); peers stay `catalog:effected:peers`, devDependencies stay `catalog:effected`. Pinned by `packages/plugin/__test__/kit-closure-pins.test.ts`. See [Convention: Effect v4 dependencies](okf/conventions/effect-v4-dependencies.md).
- Both front ends run on the `@effected` front-end kit (`catalog:effected`): the CLI on `@effected/cli-kit`'s `CliRuntime.main` (exit `0` / `64` usage / `1` failure), the MCP server on `@effected/mcp-kit`'s `McpToolkit` + `McpStdio`, the carrier identity via `@effected/kit`'s `CurrentDistribution`, and the repo checks (`WorkspaceLayering`, `SourceBoundary`, `ImportGraph`) on `@effected/workspaces/testing`, and the MCP test harness on `@effected/mcp-kit/testing`. See [Decision 72](okf/decisions/72-adopt-the-effected-front-end-kit.md).

### Commits

All commits require:

1. Conventional commit format (`feat`, `fix`, `chore`, etc.).
2. DCO signoff: `Signed-off-by: Name <email>`.

### Publishing

All seven publishable `packages/` workspaces publish to npm with
provenance via the [@savvy-web/changesets](https://github.com/savvy-web/changesets)
release workflow: one git tag per package (`@vitest-agent/<pkg>@<version>`) plus one GitHub Release per package. `@vitest-agent/ai-plugins` releases the same way minus the npm step (`privatePackages: { tag: true, version: true }`). The pre-2.0 unified `1.0.0`/`1.0.1` tags were retroactively split per package and no longer exist.

## Testing

- **Framework**: [Vitest](https://vitest.dev/) `^5.1.0` with v8
  coverage provider.
- **Pool**: Uses `forks` (not threads) for broader compatibility.
- **Config**: `vitest.config.ts` at the repo root lists its projects
  explicitly (one `packageProject(name, dir)` per workspace package; a new
  package with tests needs a line there) and spreads `AgentPlugin.TAGS`
  into `test.tags`. Automatic discovery (`AgentPlugin.discover()`,
  `DiscoverStrategy`) was removed in plugin 7 (#798). Filter by project
  with `--project` (shorthand `-p`) and by kind with a tag expression
  (e.g. `--tags-filter "int"`).
- **Test file layout**: tests live in `packages/*/__test__/*.test.ts`
  (flat). Each project's `include` in `vitest.config.ts` decides what is
  collected; this repo's projects collect `__test__/` and exclude only
  `fixtures/`, `snapshots/`, and `utils/` directly under it (issue #251).
  The recommended layout, which the test-location hook advises on and
  never enforces (#801), is `classifyTestPath` in `@vitest-agent/sdk`'s
  `utils/test-location.ts`. Test kind is an authored tag: a
  `*.e2e.test.ts` file carries `@module-tag e2e` in its top comment and a
  `*.int.test.ts` file `@module-tag int`; an untagged file is a unit test.
  Nothing tags a file by its name.
- **Filesystem in tests**: mount an `@effected/memfs` virtual volume instead of building a real temp tree; new filesystem-walking code takes injected `@effected/walker` `WalkerSyncOps` (tests build them with `memfsWalkerOps` in `packages/plugin/__test__/utils/memfs-walker.ts`) rather than importing `node:fs` directly.
- **The `e2e` tag is mandatory for anything that spawns a process** or
  runs Vitest in-process: name the file `.e2e.test.ts` and put
  `@module-tag e2e` in its top comment. Without the tag a test gets
  Vitest's 5 s timeout and times out in CI; the tag gives 120 s plus retry.
- **Guardrail suites**: the six `boundaries.test.ts` files,
  `packages/plugin/__test__/workspace-layering.test.ts` (a new package needs an
  entry in the root `layers.json` — a layer, `tooling`, or an `unconstrained`
  glob — by package name),
  `packages/plugin/__test__/kit-closure-pins.test.ts` (every published
  package's runtime `effect` / `@effect/*` / `@effected/*` edge is
  `catalog:effected:exact`), and
  `packages/plugin/__test__/undeclared-imports.test.ts` (`ImportGraph.undeclared`:
  every package's `src/**` runtime imports must be in its own
  `dependencies` / `peerDependencies` / `optionalDependencies`; an import of a
  devDependency resolves inside the workspace, e2e tests included, and breaks
  only in a consumer install).
- **MCP tools**: `packages/mcp/__test__/utils/harness.ts` (over
  `@effected/mcp-kit/testing`'s `McpHarness`) runs the real
  `ServerLayer` in-process over `Stdio.layerTest` queues (exact served schemas
  and wire results); only crash guards and process lifecycle need the spawned
  bin (`*.e2e.test.ts`).
- **Engine layers in unit tests**: `makeTestLayer(":memory:")` and the preset
  factories ship from `@vitest-agent/engine/testing`.
- **Agent plugin hooks**: module hooks (TypeScript) are tested with Vitest
  in `plugin/__test__/*.test.ts`, the `@vitest-agent/ai-plugins` project;
  bash hooks are tested with bats (`pnpm test:bats`).
- **CI**: `pnpm run ci:test` sets `CI=true` and enables coverage with
  `--coverage`. The root config leaves `coverage.enabled` unset, so
  `pnpm run test` collects none. The root config sets `coverageTargets`
  and no native `coverage.thresholds`, so a coverage run reports the
  targets verdict and never fails on coverage.

**For detailed testing and discovery guidance:**

- [`okf/conventions/test-layout.md`](okf/conventions/test-layout.md) and
  [`okf/conventions/test-patterns.md`](okf/conventions/test-patterns.md)
  Load when writing tests or reviewing testing patterns.
- [`okf/conventions/coverage-targets.md`](okf/conventions/coverage-targets.md)
  Load when working with coverage thresholds, exclusions, or targets.
- [`okf/interfaces/discover-api.md`](okf/interfaces/discover-api.md)
  is history: the discovery API as it was through plugin 6. Plugin 7
  removed it; see [Decision
  95](okf/decisions/95-explicit-projects-authored-tags.md).
