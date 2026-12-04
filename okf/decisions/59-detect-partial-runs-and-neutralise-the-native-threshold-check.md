---
type: Decision
status: stable
title: Detect Partial Runs and Neutralise the Native Threshold Check
description: Why Vitest's native coverage-threshold check is neutralised and restored around a run that is not the whole suite. Decision 92 replaced the partial-run detection first described here, and Decision 93 removed the neutralisation.
tags: [architecture, testing]
generated:
  by: okfit/claude-code
  at: 2026-12-04T03:01:42Z
verified:
  - by: human:spencer
    at: 2026-09-29T00:00:00Z
  - by: human:spencer
    at: 2026-10-27T15:50:37Z
  - by: human:spencer
    at: 2026-11-21T18:38:02Z
  - by: human:spencer
    at: 2026-12-04T00:49:58Z
  - by: human:spencer
    at: 2026-12-04T03:04:28Z
x-okfit-integrity:
  generated:
    body: 7965cf8f1fedb50f
  verified:
    by: human:spencer
    at: 2026-12-04T03:04:28Z
    content: 1ff99ba452bafbd7
---

# Detect Partial Runs and Neutralise the Native Threshold Check

> **Superseded in part** by [Decision 92 — A run states its scope](./92-run-scope-model.md).
> The detection mechanism first described here (`isPartialRun`, `hasCliScopeFilter`, and the
> spec-count comparison) is removed. A run now records an explicit scope, and a run is partial
> when it is not whole: `!isWholeRun(scope)`. The `testNamePattern` rule, the `cliOptions`
> boundary still stand.
>
> **The neutralisation half is superseded** by [Decision 93 — Coverage
> is recorded per run scope](./93-coverage-per-scope.md). The reporter no
> longer deletes or restores `coverageProvider.options.thresholds` keys,
> emits `ThresholdViolation` on filtered runs too, and saves a run's
> coverage under its scope key when the scope is repeatable. The
> partial-run note now reads "Coverage is from a filtered run". The
> sections below on neutralisation, the snapshot, and the skipped writes
> describe the removed mechanism.

## Context

Vitest enforces `coverage.thresholds` against the whole-project denominator no matter how many test files ran: its coverage provider's `allTestsRun` flag gates only `autoUpdate`, and `checkThresholds` runs unconditionally from `reportCoverage`, which Vitest calls after every reporter's `onTestRunEnd`. A `vitest run foo.test.ts` therefore failed on coverage nothing in the run touched, and the plugin compounded it by detecting scoping only via a `projectFilter`, persisting every run with `test_runs.scoped = false`, and recomputing threshold violations on replay even when the report said `scoped`.

## Decision

A run is partial when its scope, resolved by `resolveRunScope` (`packages/plugin/src/utils/run-scope.ts`), is not the whole suite: a `--project` or `--tags-filter` filter, or any narrower filter (a file filter or `--dir`, a test-name pattern, `changed`, `related`, `shard`, `--last-failed` or `--since-last-run` on the first run, or a watch rerun of some files). Every signal is something Vitest or the caller stated; nothing compares spec counts. [Decision 92](./92-run-scope-model.md) records the scope model and why the count signal was dropped. `projectFilter` is `AgentReporter`'s construction-time option, not the CLI `--project` flag: `packages/plugin/src/plugin.ts` never passes it, so only a caller constructing `AgentReporter` directly (a test, a non-plugin embedding) ever sets it. The CLI `--project` flag arrives through `config.cliOptions`.

`config.cliOptions` is the raw options object `startVitest(mode, filters, options)` captures (Vitest 5 `resolveConfig`), so it carries real CLI flags and the programmatic filters MCP `run_tests` passes, but not settings baked into `vitest.config.ts`. That boundary is deliberate: a permanent `tagsFilter` in the config file is the project's own scope, not a partial run, and must not disable threshold enforcement. `testNamePattern` is not part of `CliScopeFilters` because no single field carries the answer. `config.cliOptions.testNamePattern` is the raw pre-resolution string (`-t ""` would count) and is never updated by a watch-mode `t` keystroke, which goes through `Vitest.changeNamePattern` into `configOverride.testNamePattern`. But `configOverride` is not CLI-only either: Vitest's `_setServer` copies the resolved pattern — `vitest.config.ts`'s `test.testNamePattern` merged with `-t` — into `configOverride` at startup, before reporters are created and `onInit` fires, so a project with a config-file pattern would have every run marked partial. The rule therefore diffs against a snapshot: `AgentReporter.onInit` records `configOverride.testNamePattern` as `initial`, and at `onTestRunEnd` `hasTestNameFilter` receives `{ cli: config.cliOptions.testNamePattern, initial, current: configOverride.testNamePattern }`. If `current` differs from `initial` (compared by RegExp source, not identity), the run is partial iff `current` is truthy — a watch-mode filter applied is partial, a filter cleared is full. Otherwise the run is partial iff `cli` is truthy — `-t foo` is partial; `-t ""`, no flag, or a config-file-only pattern (where `cliOptions.testNamePattern` is `undefined`) is full.

`AgentReporter` resolves the scope in `onTestRunEnd` (`packages/plugin/src/reporter.ts`). A partial run routes coverage through `CoverageAnalyzer.processScoped` (`packages/plugin/src/reporter.ts`), persists `scoped` and the run's scope, emits no `ThresholdViolation`, skips the baseline/trend/threshold/target writes, and every renderer prints a "Coverage thresholds skipped: partial run" note through one shared formatter so a pass/fail verdict against a denominator that does not apply is never shown. Full-run output is byte-identical.

On a partial run the reporter deletes the metric keys (`lines`/`functions`/`branches`/`statements`) and every glob-pattern entry from `vitest.coverageProvider.options.thresholds` in place (`packages/plugin/src/reporter.ts`), keeping `perFile`, `autoUpdate`, and Vitest's internal `100` shorthand. `checkThresholds` reads that same object at report time, so with no metric keys left it has nothing to enforce. The deletion is not fire-and-forget: in `run` mode every `vitest.start` re-initialises the provider, but in watch mode the provider is created once and scoped reruns go through `rerunFiles` without re-initialising it, so a deleted key would stay gone for the rest of the session — one scoped rerun would silently disable thresholds for every subsequent full rerun. The reporter therefore snapshots every deleted key's original value into `neutralizedThresholdSnapshot` (`packages/plugin/src/reporter.ts`) as it deletes, and the next `onTestRunStart` unconditionally re-adds each snapshotted key onto the same provider-options object when it is still absent, then clears the map (`packages/plugin/src/reporter.ts`). A legitimately re-initialised provider (`run` mode) already carries its own fresh values and is left alone.

## Alternatives rejected

There is no supported API for suppressing threshold enforcement on a scoped run: `resolveOptions()` returns the options object but accepts no override, the reporter hook order is fixed, and `checkThresholds` has no per-run opt-out. Asking users to pass `--coverage.thresholds` overrides on every scoped invocation pushes the problem onto the caller; wrapping the provider couples to far more surface than the two fields actually at issue. Two single-source readings of `testNamePattern` were rejected: bare `cliOptions.testNamePattern` flags `-t ""` and misses every watch-mode name filter, and bare `configOverride.testNamePattern` — which looked like the field both paths converge on — carries the resolved config-file pattern from startup and would mark every run partial for a project that sets `test.testNamePattern` in `vitest.config.ts`. Only the snapshot diff distinguishes a startup pattern from a live change. Mutating the one object the plugin already has a handle on is the smallest intervention that fixes the observed failure. Making `checkThresholds` aware of partiality some other way would still require reaching into the same provider internals, since Vitest exposes no partial-run concept of its own.

## Consequences

This depends on two Vitest internals holding: the provider exposing `options.thresholds`, and `checkThresholds` reading it by reference at report time. A future Vitest refactor could silently make the neutralisation a no-op, in which case the symptom reverts to the original bug (a spurious threshold failure on a scoped run) rather than a crash — both the deletion and the restoration are guarded end to end (a missing provider, options, or thresholds shape is a no-op) and wrapped in try/catch. The snapshot-and-restore pair keeps the mutation bounded to a single run even when the provider outlives it (watch mode). The mutation is scoped to the in-process Vitest instance and never touches the user's config file.
