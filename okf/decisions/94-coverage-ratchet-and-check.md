---
type: Decision
title: The coverage ratchet lives in the database, and a separate command checks it
description: "A scope's baseline is its highest recorded totals, kept in data.db and no longer capped at coverageTargets. vitest-agent coverage check judges the newest recorded coverage against that baseline and the targets and exits 1, so CI reports coverage as its own status. Tolerance is applied at check time, and rebaseline is human-only."
status: stable
tags: [architecture, testing, ci]
sources:
  - id: coverage-regression
    resource: ../../packages/sdk/src/utils/coverage-regression.ts
    title: CoverageRegression, CoverageTolerance, coverageBaselineFloor, judgeCoverageRegression
  - id: coverage-check
    resource: ../../packages/engine/src/programs/coverage-check.ts
    title: coverageCheckEffect and coverageRebaselineEffect
  - id: coverage-command
    resource: ../../packages/cli/src/commands/coverage.ts
    title: The coverage check and coverage rebaseline commands
  - id: reporter
    resource: ../../packages/plugin/src/reporter.ts
    title: computeUpdatedBaselines keeps the higher of the recorded value and the run's total
  - id: coverage-tool
    resource: ../../packages/mcp/src/tools/coverage.ts
    title: test_coverage returns baseline, a CoverageRegression at standard tolerance
  - id: help-surface-e2e
    resource: ../../packages/cli/__test__/bin/help-surface.e2e.test.ts
    title: Pins coverage as a top-level command, the no-coverage exit 1 and the agent refusal
  - id: issue-808
    resource: https://github.com/spencerbeggs/vitest-agent/issues/808
    title: The coverage ratchet in the database and a check command
generated:
  by: okfit/claude-code
  at: 2026-12-04T16:06:51Z
x-okfit-integrity:
  generated:
    body: 7df0b6609855a3fe
  verified:
    by: human:spencer
    at: 2026-12-04T16:25:06Z
    content: 6ba073d77aaf09cf
verified:
  - by: human:spencer
    at: 2026-12-04T16:23:05Z
  - by: human:spencer
    at: 2026-12-04T16:25:06Z
---

# The coverage ratchet lives in the database, and a separate command checks it

## Context

[Decision 91](./91-coverage-target-verdict.md) made `coverageTargets` a
signal: a missed target is a verdict beside the test result and never
fails a run. That left two gaps[^issue-808].

Nothing detected a regression. The reporter already advanced a baseline
per scope ([Decision 93](./93-coverage-per-scope.md)), but it capped each
metric at its target. A project at 95% with a 70% target stored a baseline
of 70, so a drop to 75% left no trace. Nothing read the baseline to judge
a run either.

CI had no coverage status. The only way to fail a job on coverage was
Vitest's native `coverage.thresholds`, which fails the test run itself and
puts back the red-run-with-passing-tests result Decision 91 removed. Its
`autoUpdate` ratchet also rewrites the config file.

## Decision

**The baseline is the scope's high-water mark.** `computeUpdatedBaselines`
keeps, per metric, the higher of the recorded value and the run's total,
with no cap[^reporter]. The baseline serves regression detection only.
The targets are judged apart from it. It stays in `coverage_baselines`
(`kind = 'baseline'`, per scope), and no config file is rewritten.

**Regression is a second judgement, with tolerance applied when it is
made.** The sdk's `judgeCoverageRegression(totals, baseline, tolerance)`
answers a `CoverageRegression`: `status` is `held`, `regressed` or
`no-baseline`, and `regressed[]` lists each metric below its floor with
`baseline`, `floor` and `actual`[^coverage-regression]. A
`CoverageTolerance` sets the floor through `coverageBaselineFloor`:

| Tolerance | Floor |
| :-- | :-- |
| `strict` | the baseline itself |
| `standard` (default) | the baseline rounded down to a whole percent |
| `lenient` | that whole percent minus 2, never below 0 |

The stored baseline is always the exact total.

**`vitest-agent coverage check` is the CI gate.** It runs no tests. It
reads the newest recorded coverage of one scope through the engine's
`coverageCheckEffect` and judges it twice: `coverageRegression` against
the baseline, and `coverageVerdict` against the targets[^coverage-check].
It exits 1 when a total regressed, when a target is missed, or when the
scope has no recorded coverage. `--allow-regression` and
`--allow-missed-targets` turn one judgement into a report that does not
fail[^coverage-command]. A CI job runs it as a step after the coverage
run, so the test result and the coverage result are two statuses.

**`vitest-agent coverage rebaseline` accepts a deliberate drop.** The
ratchet only moves up by itself, so deleting well-tested code needs a
person to set the baseline to the newest totals
(`coverageRebaselineEffect`). The command is human-only, as `db reset`
is: it exits 4 with one stderr line when `VITEST_AGENT_AGENT_ID` is set.
An agent that lowers the baseline makes its own regression
pass[^coverage-command].

**`coverage` is a top-level CLI command again.** The pre-2.0 `coverage`
command was a report and was removed with the other reporting commands.
This one is a gate, not a report, and the CLI surface test now pins it in
the tree and off the removed-commands list[^help-surface-e2e]. The tree is
`doctor`, `db`, `coverage`, `agent`.

**The MCP `test_coverage` tool returns the same judgement** as `baseline`,
at `standard` tolerance, beside `verdict`[^coverage-tool].

**`AgentPlugin.COVERAGE_AUTOUPDATE` is kept**, for a project that opts in
to Vitest's native `coverage.thresholds.autoUpdate`. The default setup
does not use it.

## Alternatives rejected

- **Keep the cap at the targets.** The cap made the baseline a copy of
  the target once coverage passed it, which hides every drop above the
  target. With the targets judged on their own, the cap protects nothing.
- **Store a rounded baseline instead of applying tolerance at check
  time.** Rounding on write loses the exact value, and a project that
  later wants a stricter or looser gate cannot recover it. Tolerance at
  check time keeps the stored value exact and makes the choice a flag
  that can change per invocation.
- **Remove `COVERAGE_AUTOUPDATE`.** The database ratchet replaces it for
  the default setup, but a team may still want Vitest's native hard gate
  with `autoUpdate`. The three functions cost nothing to keep, and
  removing them is a breaking change with no gain.
- **Pass the check when no coverage is recorded.** A gate that passes on
  missing data hides the CI run that never collected coverage: a dropped
  `--coverage` flag would read as green. `no-coverage` fails, and the
  output says to run coverage first.
- **Let an agent rebaseline.** The agent whose change lowered coverage is
  the one asked to fix it. Accepting the drop has to be a person's call.

## Consequences

- The baseline is local to the `data.db` it was recorded in. A CI runner
  that starts with an empty database has no earlier baseline: its own
  coverage run writes the first one, the regression judgement holds
  against itself, and the check gates on targets alone. See
  [Limitation: coverage check gaps](../limitations/coverage-check-gaps.md).
- A database written before this change can hold a baseline that was
  capped at the target. It rises to the real total on the next coverage
  run of that scope.
- The three tolerance names match `COVERAGE_AUTOUPDATE`'s, and `standard`
  and `lenient` round the same way. `strict` does not: the autoUpdate
  function rounds the new threshold up, and the check's `strict` floor is
  the exact baseline.
- `coverage rebaseline` is the CLI's one coverage write, and its second
  human-only command.
- `--format markdown|json` on both commands extends the CLI's scoped
  `--format` rule to six commands.
- Adding a top-level command is additive for the CLI. The uncapped
  baseline changes what a `baselines` read returns for a project above
  its targets.

## Related

- [Decision 91 — Coverage targets are a signal](./91-coverage-target-verdict.md)
- [Decision 93 — Coverage is recorded per run scope](./93-coverage-per-scope.md)
- [Decision 58 — Persist Thresholds, Targets and Baselines as Three Facets](./58-persist-thresholds-targets-and-baselines-as-three-facets.md)
- [Interface: the CLI command tree](../interfaces/cli.md)
- [Interface: MCP tools](../interfaces/mcp-tools.md)
- [Convention: coverage targets](../conventions/coverage-targets.md)

[^issue-808]: <https://github.com/spencerbeggs/vitest-agent/issues/808>
[^reporter]: `../../packages/plugin/src/reporter.ts`
[^coverage-regression]: `../../packages/sdk/src/utils/coverage-regression.ts`
[^coverage-check]: `../../packages/engine/src/programs/coverage-check.ts`
[^coverage-command]: `../../packages/cli/src/commands/coverage.ts`
[^help-surface-e2e]: `../../packages/cli/__test__/bin/help-surface.e2e.test.ts`
[^coverage-tool]: `../../packages/mcp/src/tools/coverage.ts`
