---
type: Convention
title: Coverage targets — plain-number targets, exclusions, and remap ordering
description: "Root vitest.config.ts sets plain-number coverageTargets and no native thresholds, so coverage below target is a verdict that never fails a run; it excludes bin/glue/layer-composition/types-only files with **/-prefixed globs and depends on excludeAfterRemap to make those excludes match under Vitest 5."
tags: [testing, ci]
status: stable
stale_after: 2027-03-13T00:00:00Z
sources:
  - id: vitest-config
    resource: ../../vitest.config.ts
    title: Root vitest.config.ts coverage block
  - id: coverage-verdict
    resource: ../../packages/sdk/src/utils/coverage-verdict.ts
    title: CoverageVerdict and formatCoverageVerdict
  - id: package-json-scripts
    resource: ../../package.json
    title: ci:test script
generated:
  by: okfit/claude-code
  at: 2026-12-04T16:06:51Z
x-okfit-integrity:
  generated:
    body: f6b0767f132c5b3b
  verified:
    by: human:spencer
    at: 2026-12-04T16:25:17Z
    content: 6eb9bf6b38df111d
verified:
  - by: human:spencer
    at: 2026-12-04T00:16:51Z
  - by: human:spencer
    at: 2026-12-04T16:25:17Z
---

# Coverage targets — plain-number targets, exclusions, and remap ordering

## Targets are plain numbers and a signal, not a gate

Root `vitest.config.ts` passes `coverageTargets: { lines: 70, functions: 70,
branches: 65, statements: 70 }` to `AgentPlugin` and sets no
`test.coverage.thresholds`[^vitest-config]. Write targets as a plain object
of numbers. Do not add native thresholds to make coverage fail the run.
Coverage below a target is reported as its own verdict beside the test
result, for example `Coverage targets: missed (lines 62.5% of 70%). This
does not fail the run.`[^coverage-verdict] A run whose tests all pass exits
0 whatever its coverage. To raise the bar, raise the target numbers. See
[Decision 91](../decisions/91-coverage-target-verdict.md) for why.

## Gate coverage with `coverage check`, not with native thresholds

To fail a CI job on coverage, add `vitest-agent coverage check` as its own
step after the coverage run. Do not add `coverage.thresholds` for that. The
command exits 1 when a total fell below the scope's baseline, when a
target is missed, or when no coverage is recorded, and the test step keeps
its own result. The baseline is the highest totals the scope has recorded.
It lives in `data.db` and is not capped at the targets, so do not write it
into a config file or lower a target to make a regression pass.

After a deliberate drop, such as deleting well-tested code, a person runs
`vitest-agent coverage rebaseline`. An agent must not: the command refuses
under `VITEST_AGENT_AGENT_ID`, and working around the refusal defeats the
gate. See [Decision 94](../decisions/94-coverage-ratchet-and-check.md).
`AgentPlugin.COVERAGE_AUTOUPDATE` is only for a project that has opted in
to Vitest's native `coverage.thresholds.autoUpdate`; this repository has
not.

## Coverage excludes are `**/`-prefixed and depend on `excludeAfterRemap`

The `coverage.exclude` list is written as `**/`-prefixed globs
(`**/cli/src/bin.ts`, `**/reporter/src/index.ts`, `**/engine/src/migrations/**`,
and similar) rather than `packages/`-anchored ones, and the config sets
`excludeAfterRemap: true`[^vitest-config]. Both facts are load-bearing
together: coverage `include` / `exclude` match a root-relative path, and
under a `--project` filter the coverage root becomes that project's own
`config.root`, so a `packages/`-anchored pattern silently stops matching once
a run is scoped to one project. `excludeAfterRemap` applies the exclude list
to the remapped, original-source paths instead of the v8-instrumented output
paths — under Vitest 5 that is what makes a source-file exclude land at all;
without it, v8 filters before the source map is applied and an excluded
module reappears in the report under its transformed identity.

## What is excluded, and why each category is not separately testable

The exclude list targets four categories, each covered by a different test
strategy instead of a coverage number: bin entries
(`packages/{cli,mcp}/src/bin.ts`) and process-owning `main.ts` files, covered
instead by the spawned-bin e2e suites; command glue (`cli/src/commands/**`,
`cli/src/layers/**`), thin wrappers with no independent logic; layer
composition factories that only merge other layers
(`engine/src/layers/OutputPipelineLive.ts`, `engine/src/services/*.ts`); and
types-only modules with no runtime behavior (`reporter/src/index.ts`,
`plugin/src/index.ts`, `cli/src/index.ts`)[^vitest-config]. A file that
belongs in one of these four categories is excluded because a different kind
of test already covers its behavior, or because it has none to cover — do
not add a file to this list to dodge a coverage gap a unit test could close.

## `pool: "forks"`, and `ci:test` collects coverage without gating on it

`pool` is set to `"forks"`, not `"threads"`, for broader compatibility with
the SQLite driver[^vitest-config]. CI runs coverage through the root
`ci:test` script (`CI="true" vitest run --coverage`), which sets `CI=true`
and enables the v8 provider[^package-json-scripts]. `ci:test` fails on a
failing test, never on coverage. The same `coverageTargets` apply locally
and in CI. `pnpm run test` collects no coverage, so it reports no coverage
verdict.

## Related concepts

- [test-patterns convention](./test-patterns.md) documents the test shapes
  these targets are measured against.
- [Decision 91 — Coverage targets are a signal](../decisions/91-coverage-target-verdict.md)
  is the rationale for targets without native thresholds.
- [Decision 94 — The coverage ratchet lives in the database](../decisions/94-coverage-ratchet-and-check.md)
  is the rationale for the baseline and the `coverage check` gate.
- [Decision 38 — Coverage Policy](../decisions/38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md)
  is the rationale for `ConfigValidation` and the full-vs-UI-only modes.

[^vitest-config]: `../../vitest.config.ts`
[^coverage-verdict]: `../../packages/sdk/src/utils/coverage-verdict.ts`
[^package-json-scripts]: `../../package.json`
