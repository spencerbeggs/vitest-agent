---
type: Decision
title: A run states its scope instead of the reporter inferring a partial run
description: "A run records an explicit scope: the project filter plus the tag expression as one key, a repeatable flag, and the list of narrower filters that applied. It replaces the inferred partial-run boolean and the spec-count signal."
status: stable
tags: [architecture, testing, mcp]
x-okfit-supersedes: ./59-detect-partial-runs-and-neutralise-the-native-threshold-check.md
sources:
  - id: run-scope-schema
    resource: ../../packages/sdk/src/schemas/RunScope.ts
    title: RunScope and RunScopeFilter schemas
  - id: run-scope-utils
    resource: ../../packages/sdk/src/utils/run-scope.ts
    title: makeRunScope, runScopeKey, isWholeRun, formatRunScope, WHOLE_SCOPE_KEY
  - id: plugin-run-scope
    resource: ../../packages/plugin/src/utils/run-scope.ts
    title: resolveRunScope, hasTestNameFilter, CliScopeFilters, RunScopeSignals
  - id: reporter
    resource: ../../packages/plugin/src/reporter.ts
    title: AgentReporter resolves, publishes and persists the scope in onTestRunEnd
  - id: migration-0009
    resource: ../../packages/engine/src/migrations/0009_run_scope.ts
    title: test_runs.scope_* columns, backfill and idx_test_runs_scope
  - id: run-tests
    resource: ../../packages/mcp/src/tools/run-tests.ts
    title: run_tests scope.key and scope.repeatable
  - id: history
    resource: ../../packages/mcp/src/tools/history.ts
    title: test_history scope input and scopes[] result
  - id: issue-802
    resource: https://github.com/spencerbeggs/vitest-agent/issues/802
    title: Model a run's scope explicitly instead of inferring partial runs
generated:
  by: okfit/claude-code
  at: 2026-12-04T03:01:42Z
x-okfit-integrity:
  generated:
    body: 8a12647f74826b5f
  verified:
    by: human:spencer
    at: 2026-12-04T03:04:27Z
    content: b8506f8dd885162a
verified:
  - by: human:spencer
    at: 2026-12-04T00:49:57Z
  - by: human:spencer
    at: 2026-12-04T01:56:04Z
  - by: human:spencer
    at: 2026-12-04T03:04:27Z
---

# A run states its scope instead of the reporter inferring a partial run

## Context

Until 7.0 a run recorded one bit, `test_runs.scoped`. The reporter set it
from `isPartialRun`, which returned true on any of five signals. One of
them compared the number of specifications Vitest started with the number
`globTestSpecifications()` found. A tag-filtered run and a one-file run
were the same `scoped = 1` row. Nothing said which slice either run had
covered, so no reader could compare a run with the last run of the same
slice[^issue-802].

## Decision

A run carries an explicit scope, the sdk's `RunScope`[^run-scope-schema]:

- `projects`: the project filter, trimmed, deduplicated and sorted, or
  `null` when the run was not narrowed by project.
- `tags`: the tag expression, whitespace collapsed, or `null`. Several
  expressions, which Vitest requires to all match, become one: each in
  parentheses, sorted, joined by `&&`.
- `key`: the pair as one string. It is `all` (`WHOLE_SCOPE_KEY`) for the
  whole suite, else `projects=<a>,<b>` and `tags=<expression>` joined by
  `;`. Two runs with the same projects and tag expression have the same
  key[^run-scope-utils].
- `filters`: the narrower filters that applied, from the `RunScopeFilter`
  literals `files`, `testName`, `changed`, `related`, `shard`,
  `lastFailed`, `sinceLastRun` and `watch`.
- `repeatable`: `true` when `filters` is empty.

A scope is the project filter plus the tag expression because those two
name a slice of the suite that a later run can ask for again. Every other
filter narrows the run to something a later run cannot repeat by name. A
run narrowed that way keeps the key of the slice it was taken from, is
marked not repeatable, and is not a sample of that slice.

The plugin builds the scope with `resolveRunScope(signals)`[^plugin-run-scope].
Every signal is something Vitest or the caller stated:

- `files`: a non-empty `filenamePattern`, or `--dir`.
- `testName`: a per-run test-name filter, decided by `hasTestNameFilter`'s
  snapshot-diff rule (unchanged from Decision 59).
- `changed`, `related`, `shard`: the `cliOptions` field of that name.
- `lastFailed`, `sinceLastRun`: the flag, on the first run of the Vitest
  instance only.
- `watch`: a watch rerun that leaves out a file Vitest knows, whatever
  its trigger, or whose `onWatcherRerun` trigger is defined and is not one
  of `rerun all tests`, `change pattern`, `change filename pattern` or
  `reset filename pattern`. A rerun of a few files reports the changed
  path or a label such as `rerun failed`. A rerun with no trigger is not
  always the `r` key: Vitest's UI and API (`rpc.rerun(files)`) rerun a
  hand-picked file list with no trigger. So `onWatcherRerun` compares the
  rerun's file list with `vitest.state.getFilepaths()` and records
  `rerunsEveryFile`; when the known files cannot be read, the trigger
  alone decides.

Nothing counts specifications: the watch check compares two stated file
lists, not a spec count against a glob. `globTestSpecifications()` is still called
on a run that is not whole, but only for the "N of M" total in the
scoped-coverage note.

`AgentReporter` resolves the scope in `onTestRunEnd`, sets it on every
project's `AgentReport.scope`, and passes it to `writeRun`. It publishes
the scope on the Vitest instance under `Symbol.for("vitest-agent:run-scope")`
so the MCP server reads the same value without importing the
plugin[^reporter]. The coverage boolean is derived:
`isPartial = !isWholeRun(scope)`, and a non-whole run routes coverage
through `processScoped`. How coverage is saved per scope, and the removal
of Decision 59's threshold neutralisation, are [Decision
93](./93-coverage-per-scope.md).

Engine migration `0009_run_scope` adds five `test_runs` columns
(`scope_key`, `scope_projects`, `scope_tags`, `scope_repeatable`,
`scope_filters`) and the index `idx_test_runs_scope(project, scope_key,
timestamp)`. `scoped` stays and is still written[^migration-0009].

On the MCP surface, `run_tests` returns `scope.key` and
`scope.repeatable`[^run-tests]. `test_status` entries carry `scope`.
`test_history` lists `scopes[]` and takes a `scope` key that keeps only
repeatable runs of that scope[^history].

## Alternatives rejected

- **Keep the boolean.** It cannot say which slice a run covered. A tag
  run and a one-file run stay indistinguishable, and no history or trend
  can be read per slice.
- **Infer partiality from spec counts.** The count comparison guessed at
  what a filter had done. It could not see a CLI `--project` run, because
  `globTestSpecifications()` applies the same project filter. It could not
  see `--last-failed`, which narrows inside each file. Each gap needed a
  new stated signal anyway. Once every filter is read from what was
  stated, the count adds nothing.
- **Resolve the project filter to concrete project names.** A filter such
  as `--project 'pkg-*'` would then change key whenever a matching project
  is added or removed. The key stores the filter as given, so it names the
  request, not the set it happened to match.
- **A separate scopes table.** A scope is run-level and has no life apart
  from its runs. Five columns on `test_runs` keep each run and its scope in
  one row, need no join, and let `getRunScopes` derive the list with a
  `GROUP BY`.

## Consequences

- Rows written before migration 0009 are backfilled. A `scoped = 0` row
  gets key `all` and is repeatable. A `scoped = 1` row keeps a NULL key and
  is not repeatable: its filter was never stored. `getRunScopes` skips
  NULL keys, and a `scope` read in `test_history` never returns them.
- `isPartialRun`, `hasCliScopeFilter`, `IsPartialRunInput` and
  `packages/plugin/src/utils/is-partial-run.ts` are removed.
- `AgentReport.scope` is optional, so the hosted `schemas/5.0/run.json`
  gained it in place as an additive change.
- Coverage per scope (issue #807) is [Decision
  93](./93-coverage-per-scope.md).

## Related

- [Decision 59 — Detect Partial Runs and Neutralise the Native Threshold
  Check](./59-detect-partial-runs-and-neutralise-the-native-threshold-check.md),
  whose detection half this Decision replaces. Its `testNamePattern` rule
  still stands; Decision 93 removed its threshold neutralisation.
- [Module: plugin](../modules/plugin.md)
- [Model: SQLite schema](../models/sqlite-schema.md)
- [Interface: MCP tools](../interfaces/mcp-tools.md)

[^issue-802]: <https://github.com/spencerbeggs/vitest-agent/issues/802>
[^run-scope-schema]: `../../packages/sdk/src/schemas/RunScope.ts`
[^run-scope-utils]: `../../packages/sdk/src/utils/run-scope.ts`
[^plugin-run-scope]: `../../packages/plugin/src/utils/run-scope.ts`
[^reporter]: `../../packages/plugin/src/reporter.ts`
[^migration-0009]: `../../packages/engine/src/migrations/0009_run_scope.ts`
[^run-tests]: `../../packages/mcp/src/tools/run-tests.ts`
[^history]: `../../packages/mcp/src/tools/history.ts`
