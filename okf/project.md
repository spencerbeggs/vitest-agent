---
type: Project
title: vitest-agent
description: What this project is, its boundaries, and its non-goals.
status: draft
generated:
  by: okfit/claude-code
  at: 2026-12-04T21:45:35Z
x-okfit-integrity:
  generated:
    body: ba165507c6ebeac9
---

# vitest-agent

## Purpose

`vitest-agent` turns a Vitest test run into structured, persisted intelligence
for LLM coding agents. A Vitest plugin (`AgentPlugin`, [Module
plugin](modules/plugin.md)) captures every run's results, coverage, and
console output and hands them to a reporter for rendering; an engine layer
([Module engine](modules/engine.md)) persists runs, failures, coverage,
baselines, trends, and TDD lifecycle state to a single per-workspace SQLite
database at a deterministic XDG-derived path; and a CLI ([Module
cli](modules/cli.md)) and an MCP server ([Module mcp](modules/mcp.md)) expose
that data to agents as commands and tools. An agent plugin for Claude Code
and GitHub Copilot ([Module
claude-code-plugin](modules/claude-code-plugin.md)) is the primary AI
integration surface: it wires the MCP server in as a loader, drives
session/turn capture through lifecycle hooks, and enforces a strict TDD
red-green-refactor loop through a dedicated subagent. Consumers install one
package, `@vitest-agent/plugin`
(`packages/plugin/package.json`), which is the family's *carrier*: it
declares the `vitest-agent` and `vitest-agent-mcp` bins itself
(`packages/plugin/src/bin/vitest-agent.ts`,
`packages/plugin/src/bin/vitest-agent-mcp.ts`) and pulls in the reporter,
engine, CLI and MCP packages as regular dependencies, so no
`publicHoistPattern`, pnpm plugin, or manual linking step is needed for the
bins to resolve in `node_modules/.bin` under any package manager. A
packed-install e2e proved this under npm, pnpm, yarn and bun when the
carrier was adopted; `packages/plugin/__test__/undeclared-imports.test.ts`
now guards the runtime imports a consumer's install depends on (see
[Decision 85](decisions/85-consumer-install-guard.md)).

## The six primary capabilities

1. **`AgentPlugin` + `AgentReporter`.** A Vitest plugin
   (`packages/plugin/src/plugin.ts:270`, `export function AgentPlugin`)
   registered in `vitest.config.ts` (`vitest ^5.1.0`) that detects the
   executor (human / agent / CI), manages the reporter chain, runs a
   `ConfigValidation` service for coverage-config diagnostics, and records
   every run. Coverage is an opt-in run (`--coverage`, or `coverage: true`
   on MCP `run_tests`), and a run without it is recorded with no coverage
   rows. A config writes `test.projects` and `test.tags` itself, with
   `AgentPlugin.TAGS` supplying the `unit`, `int` and `e2e` tag
   definitions; automatic discovery was removed in plugin 7. Rendering
   is pluggable via the `VitestAgentReporterFactory` contract ([Interface
   reporter-contract](interfaces/reporter-contract.md)).
2. **`vitest-agent` CLI.** An `effect/cli`-based utility bin
   (`packages/cli/src/commands/`) with a four-command tree: `doctor`, `db`
   (`path` / `prune` / `reset` / `query` / `import`, the last loading run
   records from CI so `test_history` reports the tests that failed there;
   experimental in 7.0), `coverage` (`check` /
   `rebaseline`: recorded coverage judged against its baseline and the
   targets, exit 1 on a regression or a missed target, so CI reports
   coverage as its own status), and `agent` — hook-driven plumbing
   (`triage`, `wrapup`, `record`, `register-agent`, `end-agent`,
   `check-test-path`). See [Interface cli](interfaces/cli.md).
3. **Suggested actions and failure history.** Per-test failure persistence and
   classification (`stable`, `new-failure`, `persistent`, `flaky`,
   `recovered`) computed in `packages/engine/src/layers/HistoryTrackerLive.ts`
   via `classifyTest`, surfaced as actionable suggestions in console output.
4. **Coverage targets, baselines, and trends.** `coverageTargets` is a
   typed schema written as a plain object of numbers, and it is the whole
   recommended setup. A coverage run reports two verdicts: the test result,
   and coverage against the targets (`met`, `missed` or `not-evaluated`,
   from the sdk's `coverageVerdict`). A missed target never fails the run.
   Vitest's native `coverage.thresholds` is an opt-in hard gate, written as
   literal numbers; three `AgentPlugin.COVERAGE_AUTOUPDATE` tolerance
   functions pass straight into its `autoUpdate`. Trends and the baseline
   are tracked per project and scope. The baseline is the ratchet: a
   scope's highest recorded totals, kept in the database and never written
   to a config file, judged by the sdk's `coverageRegression`. A coverage
   read names the run it came from and whether files changed after it.
   `ConfigValidation` errors when a target sits below its native
   threshold. See [Decision 91](decisions/91-coverage-target-verdict.md)
   and [Decision 94](decisions/94-coverage-ratchet-and-check.md).
5. **MCP server.** An Effect-native server (`packages/mcp/src/toolkit.ts`)
   built on `effect/ai`'s `McpServer` over stdio — no MCP SDK, no
   tRPC, no zod (`packages/mcp/package.json` declares neither dependency). It
   serves 31 tools, one
   file per tool under `packages/mcp/src/tools/`, gathered into a single
   `Toolkit` (`Toolkit.make`, `packages/mcp/src/toolkit.ts:53`) and registered
   under a strict-input contract, plus six framing-only
   `McpServer.prompt` prompts. See [Interface
   mcp-tools](interfaces/mcp-tools.md).
6. **Agent plugin.** One pluginfinity source at `plugin/`
   (`plugin/pluginfinity.config.ts`) built into a Claude Code plugin
   (`plugin/builds/claude`, distributed via the Claude marketplace) and a
   GitHub Copilot plugin (`plugin/builds/copilot`). It provides an MCP
   loader that execs the consumer's own `node_modules/.bin/vitest-agent-mcp`,
   lifecycle hooks for session/turn capture, a `tdd-task` subagent enforcing
   evidence-bound red-green-refactor phase transitions, a free-form
   `test-engineer` subagent for testing work that is not test-first, and
   nine skills, including the `/vitest-agent:tdd` entry point. The Copilot
   build carries seven of the skills and neither agent. See [Module
   claude-code-plugin](modules/claude-code-plugin.md).

## Boundaries

The npm packages (`packages/sdk`, `packages/engine`, `packages/plugin`,
`packages/reporter`, `packages/ui`, `packages/cli` and `packages/mcp`)
are headless data
infrastructure: they capture, persist, and query test-run data, and render it
to a console, a GitHub Step Summary, or a report file. They own no agent
workflow of their own. The agent plugin
(`plugin/`) is what turns that data into agent behavior — it owns
the TDD orchestration loop, the hook-driven session/turn attribution, and the
user-invoked skill surface; it consumes the npm packages' CLI and MCP bins rather
than reimplementing persistence or rendering. Vitest itself
(`^5.1.0`, a required peer dependency) owns test execution, coverage
instrumentation, and the reporter/task lifecycle API; this project only taps
into that lifecycle through `AgentPlugin` and one internal reporter class —
it does not run tests on its own and is not a test runner. Every process that
touches state converges on the single SQLite database resolved by
`resolveDataPath` / `resolveProjectDir` (see [Module
engine](modules/engine.md)); no process keeps its own copy of run data.

## Non-goals

- **Not a test runner.** `vitest-agent` has no execution engine of its own;
  `AgentPlugin` is a Vitest plugin, and every capability depends on Vitest
  already being invoked.
- **No import-graph analysis.** File-to-test mapping is convention-based (a
  `.test.` / `.spec.` filename strip); there is no static analysis of import
  graphs to associate source files with the tests that exercise them.
- **No standalone reporter class for direct consumption.** `@vitest-agent/reporter`
  no longer exports a bare Vitest-API reporter class; a consumer must install
  `@vitest-agent/plugin` and call `AgentPlugin()` rather than wiring a reporter
  directly into Vitest's `reporters` array.
- **No MCP SDK, no tRPC, no zod.** The MCP server is built entirely on
  Effect's own `McpServer` and Effect Schema for every tool input, output, and
  prompt argument (`packages/mcp/package.json` carries neither the official
  MCP SDK nor zod as a dependency).
- **No cross-package runtime version coordination.** Each `@vitest-agent/*`
  package inlines its own `CURRENT_<PKG>_VERSION`; nothing at runtime compares
  these constants across packages to enforce family-version consistency.
- **No shared release train.** Every publishable workspace versions
  independently; there is no lockstep version bump across the family (see
  [Module workspace](modules/workspace.md)).
- **No agent hosts beyond Claude Code and Copilot.** `plugin/` builds for
  exactly those two hosts. Copilot runs the hooks and seven of the nine
  skills, without the `tdd-task` and `test-engineer` agents or the two
  TDD skills; its MCP
  server cannot locate the project and its sessions carry no agent
  attribution (see
  [Limitation](limitations/copilot-mcp-server-cannot-locate-the-project.md)
  and
  [Limitation](limitations/copilot-sessions-carry-no-agent-attribution.md)).

Known present-day gaps in what the current implementation can do — not
deliberate exclusions — are tracked as Limitations rather than listed here;
see [limitations/index.md](limitations/index.md).
