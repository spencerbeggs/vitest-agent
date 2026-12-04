---
type: Interface
title: "AgentPluginOptions"
description: "The AgentPlugin({ ... }) options shape: exactly seven fields, the namespace statics, and the executor→console-mode matrix."
x-okfit-kind: api
resource: ../../packages/sdk/src/schemas/Options.ts
status: stable
tags:
  - dx
  - compat
  - testing
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
x-okfit-integrity:
  generated:
    body: abfddcfc73434caf
---

# AgentPluginOptions

## What stays stable

`AgentPlugin(options?)` from [`@vitest-agent/plugin`](../modules/plugin.md)
accepts exactly seven fields, no more. Five are Effect Schema-decodable and
live in `AgentPluginOptions` itself (`packages/sdk/src/schemas/Options.ts`);
two are function-typed and live on the plugin's
`AgentPluginConstructorOptions` companion interface
(`packages/plugin/src/plugin.ts:56`) because Effect Schema cannot encode
functions cleanly. A major version may add a field to either shape; it may
not silently repurpose an existing field's meaning, and any field this
document does not list is either resolved internally (never user-facing)
or lives on Vitest's own native config.

| Field | Shape | Where it lives | Default when omitted |
| ----- | ----- | --------------- | --------------------- |
| `console` | `{ human?, agent?, ci? }` (`ConsoleOutputs`) | `AgentPluginOptions` | per-slot: `human → passthrough`, `agent → agent`, `ci → passthrough` |
| `coverageTargets` | `CoverageTargets` record | `AgentPluginOptions` | unset — no aspirational targets tracked |
| `transport` | `Transport` (single-member union today) | `AgentPluginOptions` | `{ kind: "local" }` |
| `report` | `false \| { scope? }` (`ReportOption`) | `AgentPluginOptions` | on for `agent`/`ci` executors, off for `human`; scope `vitest-agent` |
| `persist` | `boolean` | `AgentPluginOptions` | `true` — the run is recorded in `data.db`; `VITEST_AGENT_PERSIST` overrides either way |
| `reporter` | `VitestAgentReporterFactory` | `AgentPluginConstructorOptions` | `DefaultVitestAgentReporter` from `@vitest-agent/reporter` |
| `onRunEvent` | `(event: RunEvent) => void` | `AgentPluginConstructorOptions` | no-op — the internal channel still runs |

There is no `discoverStrategy` field. Plugin 7 removed it with
`AgentPlugin.discover()` (issue #798), and a config that still passes it no
longer type-checks. [Decision 95](../decisions/95-explicit-projects-authored-tags.md) holds the choice, and [Discovery
API](./discover-api.md) describes the removed surface as it was through
plugin 6.

## `console` — the per-executor matrix

```ts
AgentPlugin({
  console: {
    human?: "passthrough" | "silent" | "stream" | "agent",
    agent?: "passthrough" | "silent" | "agent",
    ci?:    "passthrough" | "silent" | "ci-annotations",
  },
});
```

The three slots accept three different literal unions —
`HumanConsoleMode`, `AgentConsoleMode`, `CiConsoleMode` — because a value
legal for one executor is genuinely invalid for another (`stream` only
makes sense for a human at a terminal; `ci-annotations` only for CI). The
plugin auto-detects the executor and resolves a single `ConsoleMode` from
the matching slot. Any non-`passthrough` resolved mode means the plugin
owns stdout for the run: Vitest's built-in console reporters are stripped
and `coverage.reporter` is zeroed. `VITEST_AGENT_CONSOLE` overrides the
configured slot at runtime, but only with a value legal for the *detected*
executor, matched case-insensitively; an illegal value is ignored with one
stderr line per run, `[vitest-agent:plugin] ignoring
VITEST_AGENT_CONSOLE=<value>: not accepted for the <executor> audience
(accepts <a>|<b>|…)`.
The wording is diagnostic, not a contract to pattern-match.

## `coverageTargets` — a signal, not enforcement

`coverageTargets` alone is the recommended coverage setup. Write it as a
plain object of numbers, for example `{ lines: 80, functions: 80, branches:
75, statements: 80 }`. A run reports coverage against it as its own
verdict, beside the test result, and a missed target never fails the run
([Decision 91](../decisions/91-coverage-target-verdict.md)). Coverage is an
opt-in run: the recommended config leaves `coverage.enabled` unset, and
`vitest run --coverage` (or `coverage: true` on MCP `run_tests`) collects
it for one run (issue #805, [Decision 96](../decisions/96-coverage-opt-in-run.md)). The verdict is `not-evaluated` on a run
without coverage and on a filtered run.

`CoverageTargets` (`packages/sdk/src/schemas/CoverageTargets.ts`) is a
`Schema.Record` whose keys are either a top-level metric name (`lines`,
`functions`, `branches`, `statements`) or a glob pattern for per-file
scoping (`src/**.ts`), and whose values are a strictly-positive number, the
literal `true` (valid only at the reserved key `"100"`, meaning "100%
across all metrics"), or a nested `{ lines?, functions?, branches?,
statements?, 100?: true, perFile? }` object for a glob entry. Negatives and
zeros are rejected at decode time; `perFile` at the top level is rejected
(set it on Vitest's own `coverage.thresholds.perFile`, or on the matching
glob entry, since Vitest 5 glob-pattern thresholds do not inherit the
top-level setting). When a glob entry carries an object `perFile`, a file
it matches is reported below target by the `perFile` numbers, not the
entry's own metric numbers — the same precedence the threshold check
applies. Glob aggregate shortfalls (a glob whose summed coverage misses
its numbers while every file passes) are reported for Vitest's native
threshold globs only, as the coverage report's `globShortfalls`, never for
`coverageTargets` globs. This is one of three distinct coverage facets: Vitest's
native `coverage.thresholds` is an opt-in hard gate that fails the run,
`coverageTargets` is the goal the coverage verdict is judged against, and
`coverage_baselines` auto-ratchets a high-water mark. The baseline is not
capped at the target, no option configures it, and `vitest-agent coverage
check` gates on it apart from the run ([Decision
94](../decisions/94-coverage-ratchet-and-check.md)). A team that wants a
gate inside the run writes literal numbers in `coverage.thresholds`, so
Vitest's `autoUpdate` can rewrite them.
[`ConfigValidation`](../modules/plugin.md) errors with
`TARGET_BELOW_THRESHOLD` when a project sets both for a metric and the
target is lower. A target with no threshold raises nothing.

## `transport` — a forward-declared union, not a live choice

`Transport` (`packages/sdk/src/schemas/Transport.ts`) is
`Schema.Union([Schema.Struct({ kind: Schema.Literal("local") })])` — a
single-member discriminated union from day one, closed with `.annotate()`
so a later cloud-backend swap (a Turso-backed transport, for example)
lands as a pure addition of a new union member rather than a schema-shape
change. Every 2.x consumer that sets `transport` sets `{ kind: "local" }`;
the field exists now so the eventual addition is not a breaking change to
the option's *type*. The plugin threads the resolved value onto
`ResolvedReporterConfig.transport` so a custom reporter can branch on
backend kind without a rewrite when a second member ships.

## `report` — report-file control

`false` disables `.vitest/<scope>/` writes entirely; `{ scope }` renames
the directory (default scope is `vitest-agent`, so the default path is
`.vitest/vitest-agent/`). `scope` rejects `/`, `\`, `.`, and `..` at decode
time — it names a single directory resolved directly under `.vitest/` and
cannot nest or escape. Default resolution is on for the `agent` and `ci`
executors and off for `human`. See
[Report Files](./report-files.md) for the file contract this option
gates.

## `persist` — the explicit SQLite opt-out

`persist: false` records nothing in `data.db` (issue #625). It is for a
runner where nothing reads the database back — a throwaway CI job — and
it is never automatic: `CI=true` does not imply it, because some CI
setups cache `data.db` between jobs and query it. With persistence off
the run still renders every console and report-file output, still emits
every `RunEvent`, and Vitest still enforces `coverage.thresholds` through
its own mechanism; coverage is still analyzed and rendered. What is
skipped is every database write — run rows, test cases, failure history,
coverage rows, trends, and the baselines they feed — so `data.db` is
never resolved, created, or opened. Two consequences a renderer sees:
classifications are empty (no history means no test is labelled
`stable`, `new-failure`, `persistent`, `flaky`, or `recovered`), and
coverage carries no baseline delta or trend line. Report files are still
written, so a CI job with persistence off still produces `run.json` to
upload.

`persist` and `VITEST_AGENT_PERSIST` are the only switches. Coverage does
not decide persistence: a run without coverage is the default run and is
recorded like any other, with no coverage rows (issue #805). Through
plugin 6 `coverage.enabled: false` skipped the database. A config that
used it for that now sets `persist: false`.

The operator spelling is `VITEST_AGENT_PERSIST` (`0`, `false`, `off` to
disable; `1`, `true`, `on` to enable; matched case-insensitively), for a
runner whose config cannot be edited. The env var is an operator override
and wins over the option in either direction; an empty value is unset,
and any other value is ignored with one
`[vitest-agent:plugin] ignoring VITEST_AGENT_PERSIST=<value>: …` stderr
line per run. The resolved decision reaches a custom reporter as
`ResolvedReporterConfig.persist`.

## `reporter` and `onRunEvent` — the function-typed pair

`reporter?: VitestAgentReporterFactory` swaps the entire rendering
pipeline; there is no composition slot; a user-supplied factory replaces
`DefaultVitestAgentReporter` outright rather than layering on top of it.
`onRunEvent?: (event: RunEvent) => void` is a read-only tee onto the
internal run-event `PubSub` channel, fired for every `consoleMode` — not a
gating switch — and a throwing tap is caught and logged to stderr so it
can never break persistence or rendering.

## Namespace statics

`AgentPlugin` carries three statics, none of them an option:
`COVERAGE_AUTOUPDATE`, `TAGS` and `runScript`. `AgentPlugin.TAGS` (also the
named export `TAGS`) holds the tag definitions for `unit`, `int` (60 s
timeout) and `e2e` (120 s timeout, 2 retries in CI). A config spreads it
into `test.tags`. Nothing applies a tag by filename: a test carries one
only through `@module-tag` in the file's top comment or a `tags` option.
`AgentPlugin.discover()` was removed in plugin 7.

## `COVERAGE_AUTOUPDATE` and the executor→console-mode matrix

The namespace ships no coverage presets. `AgentPlugin.COVERAGE_AUTOUPDATE`
is a namespace static, not an option: a frozen record of three
`(newThreshold: number, previousThreshold: number) => number` tolerance
functions (`standard`, `strict`, `lenient`) for Vitest's own
`coverage.thresholds.autoUpdate` field. The plugin never sets or reads
`autoUpdate` itself. The static is kept for projects that opt in to that
native ratchet; the default setup uses the database baseline and rewrites
no config file.

The executor→console-mode matrix is the per-slot default table under
`console` above; there is no separate resolved value a consumer reads
directly — a custom reporter reads the plugin's resolution off
`ResolvedReporterConfig.consoleMode` instead.

## What a major may change

Adding a field to either `AgentPluginOptions` or
`AgentPluginConstructorOptions` is additive and not a major. Removing a
field, narrowing an accepted literal union (for example, dropping a
`console.human` mode), or changing a field's resolved default is a
breaking change to the public contract and needs a major plus a
changeset naming `@vitest-agent/plugin`. `coverageThresholds` moving off
this options shape entirely, onto Vitest's native `coverage.thresholds`,
is the precedent: it was a removal, not a rename, and shipped as a major.
