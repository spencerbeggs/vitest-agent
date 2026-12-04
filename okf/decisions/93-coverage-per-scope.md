---
type: Decision
title: Coverage is recorded per run scope, and the native threshold check is left alone
description: "Per-file coverage, the trend and the ratcheted baseline carry the run's scope key, and only a repeatable scope is saved. The reporter no longer neutralises Vitest's native coverage.thresholds check on a run that is not the whole workspace."
status: stable
tags: [architecture, testing, mcp]
x-okfit-supersedes: ./59-detect-partial-runs-and-neutralise-the-native-threshold-check.md
sources:
  - id: migration-0010
    resource: ../../packages/engine/src/migrations/0010_coverage_scope.ts
    title: scope_key on coverage_trends, file_coverage and coverage_baselines
  - id: reporter
    resource: ../../packages/plugin/src/reporter.ts
    title: AgentReporter saves coverage only for a repeatable scope, under its key
  - id: data-store
    resource: ../../packages/engine/src/layers/DataStoreLive.ts
    title: writeCoverage, writeTrends, writeBaselines take a scope key; pruneRuns keeps one coverage run per scope
  - id: data-reader
    resource: ../../packages/engine/src/layers/DataReaderLive.ts
    title: getCoverage, getTrends, getBaselines read one scope; getCoverageScopes lists them
  - id: trends-tool
    resource: ../../packages/mcp/src/tools/trends.ts
    title: test_trends scope input and scope/scopes[] result
  - id: issue-807
    resource: https://github.com/spencerbeggs/vitest-agent/issues/807
    title: Record coverage per scope and remove partial-run threshold handling
generated:
  by: okfit/claude-code
  at: 2026-12-04T16:06:51Z
x-okfit-integrity:
  generated:
    body: 63cd19e4bf99885a
  verified:
    by: human:spencer
    at: 2026-12-04T16:25:14Z
    content: cd056eda610de568
verified:
  - by: human:spencer
    at: 2026-12-04T03:04:31Z
  - by: human:spencer
    at: 2026-12-04T16:25:14Z
---

# Coverage is recorded per run scope, and the native threshold check is left alone

## Context

[Decision 92](./92-run-scope-model.md) gave every run a stated scope: the
project filter plus the tag expression as one key, and a `repeatable`
flag that is false when a narrower filter applied. Coverage did not use
it. The three coverage tables held one series, and a run that was not the
whole workspace wrote its per-file rows into that one series and no trend
or baseline.
A tag slice's coverage could not be followed over time.

The reporter also neutralised Vitest's native `coverage.thresholds` check
on any run that was not the whole workspace ([Decision
59](./59-detect-partial-runs-and-neutralise-the-native-threshold-check.md)):
it deleted the metric and glob keys from the provider's options before
Vitest checked them and restored them on the next run. That machinery
existed because coverage arrived on runs where nobody had asked for it,
so a one-file run failed on coverage nothing in it touched. Two changes
removed that cause. Coverage is an opt-in run since issue 805, and a run
states its scope since issue 802. A filtered coverage run is now a
deliberate act, and the native gate is the project's own opt-in hard gate
([Decision 91](./91-coverage-target-verdict.md))[^issue-807].

## Decision

Coverage is recorded per run scope. Migration `0010_coverage_scope` adds
`scope_key` (default `all`) to `file_coverage` and rebuilds
`coverage_trends` and `coverage_baselines` so each unique constraint
includes it[^migration-0010]. For the trend table this also keeps one
scope's `INSERT OR REPLACE` from overwriting another scope's row at the
same timestamp. Existing rows become the whole scope `all`.

The reporter saves coverage only when `runScope.repeatable` is true, under
`runScope.key`: the per-file rows, the trend entry, the ratcheted baseline,
and the threshold and target rows[^reporter]. A run narrowed by a file
filter, a test-name pattern, `changed`, `related`, `shard`, `lastFailed`,
`sinceLastRun` or a watch rerun of some files still analyses and renders
its coverage, and writes none of it. Its numbers describe a set a later
run cannot ask for by name, so they would not compare with anything.

Only `kind = 'baseline'` rows in `coverage_baselines` vary by scope. The
`threshold` and `target` rows restate the project's config, which is the
same in every scope, and stay under `all`. A baseline ratchets against
its own scope's earlier runs, never against the whole workspace's. It is
the scope's highest recorded totals, with no cap at the targets
([Decision 94](./94-coverage-ratchet-and-check.md)).

The engine reads one scope at a time, defaulting to `all`:
`getCoverage(project, scopeKey?)`, `getTrends(project, limit?,
scopeKey?)`, `getBaselines(project, scopeKey?)`. `getCoverageScopes`
lists the scopes a project has a trend in[^data-reader]. The 50-entry trend
window and `pruneRuns`' kept coverage run are both per project and
scope[^data-store]. On the MCP surface `test_coverage`, `file_coverage`
and `test_trends` take an optional `scope`, and `test_trends` returns
`scope` and `scopes[]`[^trends-tool].

The threshold neutralisation and its restore are removed. Vitest's native
`coverage.thresholds` check applies to every coverage run, and the plugin
reports what Vitest will check: `ThresholdViolation` events, the
analyzer's `globShortfalls` and the synthesized violations now cover
filtered runs too. A run that is not the whole workspace still routes
through `CoverageAnalyzer.processScoped`, so only the files it exercised
are listed as gaps. The coverage verdict against `coverageTargets` is
unchanged: `not-evaluated` with reason `scoped` for any run that is not
the whole workspace.

## Alternatives rejected

- **Keep neutralising.** It reached into the provider's internal options
  object with no public API, needed a snapshot-and-restore pair for watch
  mode, and silently overrode a gate the project had set on purpose. Its
  reason, coverage nobody asked for, no longer holds.
- **Save filtered-run coverage under the whole scope.** A slice's totals
  are lower than the workspace's by construction. Mixed into one series
  they read as regressions, and the ratchet would chase them.
- **Per-scope coverage targets.** A tag slice may deserve its own bar, but
  nothing asks for one yet. Targets stay project-wide, and a scoped run is
  not judged against them. Left for later.

## Consequences

- A filtered coverage run in a project that sets native
  `coverage.thresholds` fails Vitest's check when the slice's coverage is
  below them. This is intended: the project asked Vitest to judge every
  coverage run, and coverage on a filtered run is something the caller
  asked for.
- A coverage trend now exists for each tag or project slice that runs
  with coverage, and a reader picks one by key. A whole-workspace read is
  what it was.
- `getCoverage` for a scope other than `all` answers only from a run that
  recorded that scope, with `scoped: true`; only `all` falls back to the
  project's newest run, for databases written before scopes existed.
- `run_tests` no longer returns `scopedNote`. The scoped-coverage note in
  the rendered output reads `Coverage is from a filtered run (N of M test
  files)`.

## Related

- [Decision 92 — A run states its scope](./92-run-scope-model.md)
- [Decision 59 — Detect Partial Runs and Neutralise the Native Threshold
  Check](./59-detect-partial-runs-and-neutralise-the-native-threshold-check.md),
  whose neutralisation half this Decision removes.
- [Decision 91 — Coverage targets are a signal](./91-coverage-target-verdict.md)
- [Decision 94 — The coverage ratchet lives in the database](./94-coverage-ratchet-and-check.md),
  which judges a run against the per-scope baseline.
- [Model: SQLite schema](../models/sqlite-schema.md)
- [Interface: MCP tools](../interfaces/mcp-tools.md)

[^issue-807]: <https://github.com/spencerbeggs/vitest-agent/issues/807>
[^migration-0010]: `../../packages/engine/src/migrations/0010_coverage_scope.ts`
[^reporter]: `../../packages/plugin/src/reporter.ts`
[^data-reader]: `../../packages/engine/src/layers/DataReaderLive.ts`
[^data-store]: `../../packages/engine/src/layers/DataStoreLive.ts`
[^trends-tool]: `../../packages/mcp/src/tools/trends.ts`
