---
type: Limitation
title: Coverage is one workspace-wide map, reported under every project
description: "Vitest fires one onCoverage per run against a single global CoverageMap; the one aggregating AgentReporter analyzes it once and writes a trend entry under every project's run_id, so per-project coverage queries all return the whole-workspace figures. The file_coverage rows are written once per invocation since issue 622."
x-okfit-bounds: ../modules/plugin.md
tags: [architecture, observability]
status: draft
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: oncoverage
    resource: ../../packages/plugin/src/reporter.ts
  - id: dedup
    resource: ../../packages/plugin/src/reporter.ts
  - id: baselines
    resource: ../../packages/plugin/src/reporter.ts
  - id: per-project-write
    resource: ../../packages/plugin/src/reporter.ts
  - id: one-reporter
    resource: ../../packages/plugin/src/plugin.ts
  - id: issue-622
    resource: https://github.com/spencerbeggs/vitest-agent/issues/622
x-okfit-integrity:
  generated:
    body: a5cde59cd3b20665
---

# Coverage is one workspace-wide map, reported under every project

Vitest's coverage provider calls `onCoverage` once per test run with a
single istanbul `CoverageMap` that spans every project in the run. It is
not scoped per project. `AgentReporter.onCoverage` stashes it for the later
`onTestRunEnd` pass[^oncoverage].

The plugin pushes exactly one aggregating `AgentReporter` per Vitest run,
with no `projectFilter`[^one-reporter]. That reporter analyzes the stashed
map once with `CoverageAnalyzer.process` (or `processScoped` on a partial
run)[^dedup], against the `__global__` baselines of the run's
scope[^baselines]. It then walks every project in the run and, inside that
per-project loop, writes a coverage trend entry under each project's
`run_id`, and the `file_coverage` rows once per invocation (see the last
section)[^per-project-write].

The `projectFilter` / `primaryProject` check in the same block is a guard
for a reporter constructed with a `projectFilter`. The plugin no longer
constructs one, so for every plugin-driven run the guard always passes.

**Condition.** A coverage run (`--coverage`, or `coverage: true` on MCP
`run_tests`) whose scope is repeatable, with more than one project. A run
without coverage writes no coverage rows, and a run a file filter narrowed
saves none.

**Symptom.** Every project's latest run carries the same whole-workspace
coverage: per-file tiers, totals, and trend. A consumer querying coverage
for project A sees the files project B's tests covered too. Before issue
622 `file_coverage` also grew by files × projects per run: one full run of
spencerbeggs/effected wrote 3,520 rows, 88 files × 40 projects, all from
one map[^issue-622].

**Why this is acceptable.** Istanbul's `CoverageMap` has no project
boundary: a file is covered by whichever test exercised it, whichever
project ran that test. There is no correct per-project split to compute.
`DataReader.getCoverage(project, scopeKey?)` answers from that project's
newest run that recorded coverage in the scope, so every project reads the
same whole-workspace figures.

**The storage half is fixed (issue 622).** The reporter now writes
`file_coverage` rows once per invocation, under the first project group's
run, and `DataReaderLive` resolves a project run's rows through the sibling
run in the same `invocation_id` that carries them (preferring the run itself,
so an older database's per-run copies read back as one). The
`coverage_trends` row is still written per project so each project keeps a
trend series. The analyzer drops `node_modules` paths and keys outside
Vitest's resolved `coverage.include` / `coverage.exclude`. What remains is
the semantic limitation above: every project still reports the whole-
workspace figures, because the map has no project boundary.

[^oncoverage]: `../../packages/plugin/src/reporter.ts:1835`
[^dedup]: `../../packages/plugin/src/reporter.ts:2257-2258`
[^baselines]: `../../packages/plugin/src/reporter.ts:2586-2588`
[^per-project-write]: `../../packages/plugin/src/reporter.ts:2618` (per-project loop), `../../packages/plugin/src/reporter.ts:3112` (`writeCoverage`), `../../packages/plugin/src/reporter.ts:3127` (`writeTrends`)
[^one-reporter]: `../../packages/plugin/src/plugin.ts:591-626`
[^issue-622]: <https://github.com/spencerbeggs/vitest-agent/issues/622>
