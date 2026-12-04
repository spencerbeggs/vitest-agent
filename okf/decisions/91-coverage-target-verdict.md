---
type: Decision
title: Coverage targets are a signal, with a separate verdict
description: "coverageTargets alone is the recommended setup. A missed target is its own coverage verdict beside the test result and never fails a run. Vitest's native coverage.thresholds is an opt-in hard gate, and the coverage-level presets are removed in favour of plain numbers."
status: stable
tags: [architecture, testing, dx]
x-okfit-supersedes: ./38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md
sources:
  - id: coverage-verdict
    resource: ../../packages/sdk/src/utils/coverage-verdict.ts
    title: CoverageVerdict schema, coverageVerdict, judgeCoverageTargets, formatCoverageVerdict
  - id: config-validation-live
    resource: ../../packages/plugin/src/layers/ConfigValidationLive.ts
    title: TARGET_BELOW_THRESHOLD, the only target/threshold rule left
  - id: run-tests
    resource: ../../packages/mcp/src/tools/run-tests.ts
    title: run_tests verdicts field
  - id: vitest-config
    resource: ../../vitest.config.ts
    title: Root config sets coverageTargets and no native thresholds
  - id: issue-806
    resource: https://github.com/spencerbeggs/vitest-agent/issues/806
    title: Coverage targets are a signal
generated:
  by: okfit/claude-code
  at: 2026-12-04T16:06:51Z
x-okfit-integrity:
  generated:
    body: 0476feec2ab4b571
  verified:
    by: human:spencer
    at: 2026-12-04T16:25:08Z
    content: 5fa13f215c3710c5
verified:
  - by: human:spencer
    at: 2026-12-04T00:16:48Z
  - by: human:spencer
    at: 2026-12-04T16:25:08Z
---

# Coverage targets are a signal, with a separate verdict

## Context

[Decision 38](./38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md)
paired every `coverageTargets` setting with a native `coverage.thresholds`
floor. The `AgentPlugin.COVERAGE_LEVELS` presets returned both halves, and
`ConfigValidation` warned with `TARGET_WITHOUT_THRESHOLD` when a target had no
matching threshold. Vitest exits non-zero on an unmet threshold. A run could
therefore be red while every test passed. Coverage below a target is
information for a developer or an agent. It is not a test failure[^issue-806].

## Decision

`coverageTargets` alone is the recommended setup. Targets are written as a
plain object of numbers, for example
`{ lines: 80, functions: 80, branches: 75, statements: 80 }`. This
repository's root config sets `{ lines: 70, functions: 70, branches: 65,
statements: 70 }` and no native thresholds[^vitest-config].

A run reports two verdicts wherever it is summarized: the test result, and
coverage against the targets. The coverage verdict is the sdk's
`CoverageVerdict`: `status` is `met`, `missed` or `not-evaluated`; `reason`
says why a verdict is `not-evaluated` (`no-coverage`, `no-targets`,
`scoped`); `missed` lists each metric below target with its target and
actual value; `filesBelowTarget` counts files individually below their
target[^coverage-verdict]. A missed target never fails a run and never
changes the exit code. Every surface derives the verdict from the coverage
report or the render state through `coverageVerdict` and
`coverageVerdictOfState`, and prints it through `formatCoverageVerdict`.
The MCP `run_tests` result carries it as `verdicts.coverage` beside
`verdicts.tests`[^run-tests].

Vitest's native `coverage.thresholds` is an opt-in hard gate for a team
that wants one. Nothing recommends it by default. Write its numbers as
literals. `AgentPlugin.COVERAGE_AUTOUPDATE` stays, for a team that uses
Vitest's `coverage.thresholds.autoUpdate`.

A missed target can still fail a CI job, as a status of its own:
`vitest-agent coverage check` is a separate step that exits 1 on a missed
target or a regression against the scope's baseline. The test run's exit
code is untouched ([Decision 94](./94-coverage-ratchet-and-check.md)).

The coverage-level presets are removed: `AgentPlugin.COVERAGE_LEVELS`,
`AgentPlugin.COVERAGE_LEVELS_PER_FILE`, the `CoverageLevelPreset` type, and
the sdk's `CoverageLevel` module with `CoverageLevelName`, `CoverageInput`,
`resolveCoverageInput` and `validateCoverageConfig`. The
`TARGET_WITHOUT_THRESHOLD` warning is removed. `TARGET_BELOW_THRESHOLD`
(error) still fires when a project sets both and the target is lower than
the threshold[^config-validation-live].

## Alternatives rejected

- **Keep the dual-output presets**, each pairing a threshold floor with a
  target one level higher. Rejected because the pairing is what made a
  coverage shortfall fail the run.
- **Keep the presets as a single-output map of target numbers.** This was
  implemented first and dropped the same day. A preset reference in
  `coverage.thresholds` blocks Vitest's `autoUpdate`, which rewrites literal
  numbers in the config file. The only thing the plugin itself sets is
  targets, and a plain object of numbers states those as clearly as a
  preset name.
- **Put the verdict on `DispatchInputs`.** Rejected because the verdict is
  a pure function of the coverage block. `CoverageReady` and
  `CoverageRenderState` carry the optional `targets` and
  `filesBelowTarget`, so every renderer derives the same verdict from the
  run event or the render state, and a replayed or synthesized run gets it
  for free.

## Consequences

- A project with targets and no thresholds exits 0 when every test passes,
  whatever its coverage.
- The line `Coverage: ✓ all metrics meet thresholds` prints only when a
  native threshold is configured. The target line, such as
  `Coverage targets: missed (lines 62.5% of 70%). This does not fail the run.`,
  prints whenever the project sets targets. A filtered run prints
  `Coverage targets: not evaluated (filtered run).`
- This repository's `ci:test` no longer fails on coverage.
- Removing the presets and the sdk exports is a breaking change for both
  `@vitest-agent/plugin` and `@vitest-agent/sdk`.

## Related

- [Decision 38 — Coverage Policy](./38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md),
  whose preset half and `TARGET_WITHOUT_THRESHOLD` rule this Decision
  replaces. Its `coverageMode`, `COVERAGE_AUTOUPDATE` and rule-registry
  parts still stand.
- [Decision 94 — The coverage ratchet lives in the database](./94-coverage-ratchet-and-check.md),
  which adds the regression judgement and the separate `coverage check`
  gate.
- [Convention: coverage targets](../conventions/coverage-targets.md)

[^issue-806]: <https://github.com/spencerbeggs/vitest-agent/issues/806>
[^vitest-config]: `../../vitest.config.ts`
[^coverage-verdict]: `../../packages/sdk/src/utils/coverage-verdict.ts`
[^run-tests]: `../../packages/mcp/src/tools/run-tests.ts`
[^config-validation-live]: `../../packages/plugin/src/layers/ConfigValidationLive.ts`
