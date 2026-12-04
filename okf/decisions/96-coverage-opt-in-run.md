---
type: Decision
title: Coverage is an opt-in run, and a run without it is still recorded
description: "A plain run records the tests and collects no coverage. vitest run --coverage, or run_tests with coverage: true, collects and records coverage too. Coverage off no longer skips the database: the persist option and VITEST_AGENT_PERSIST are the only switches, and run_tests does not inherit coverage.enabled from the project config."
status: stable
x-okfit-supersedes: ./38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md
tags: [architecture, testing, mcp, dx]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: plugin-ts
    resource: ../../packages/plugin/src/plugin.ts
    title: coverageMode derivation, which no longer decides persistence
  - id: resolve-persistence
    resource: ../../packages/plugin/src/utils/resolve-persistence.ts
    title: The persist option and VITEST_AGENT_PERSIST
  - id: run-tests
    resource: ../../packages/mcp/src/tools/run-tests.ts
    title: run_tests coverage parameter
  - id: data-reader
    resource: ../../packages/engine/src/layers/DataReaderLive.ts
    title: getCoverage answers from the newest run that recorded coverage
  - id: data-store
    resource: ../../packages/engine/src/layers/DataStoreLive.ts
    title: pruneRuns keeps the newest coverage run
  - id: vitest-config
    resource: ../../vitest.config.ts
    title: Root config leaves coverage.enabled unset
  - id: package-json
    resource: ../../package.json
    title: test, test:coverage and ci:test scripts
  - id: tdd-cycle-skill
    resource: ../../plugin/skills/tdd-cycle/SKILL.md
    title: One coverage run when a goal's last behavior is green
  - id: issue-805
    resource: https://github.com/spencerbeggs/vitest-agent/issues/805
    title: Coverage as an opt-in run
  - id: pr-819
    resource: https://github.com/spencerbeggs/vitest-agent/pull/819
    title: Make coverage an opt-in run and record runs without it
x-okfit-integrity:
  generated:
    body: b43a256ca5c016cd
  verified:
    by: human:spencer
    at: 2026-12-04T21:02:47Z
    content: 148765411f9c8431
verified:
  - by: human:spencer
    at: 2026-12-04T21:02:47Z
---

# Coverage is an opt-in run, and a run without it is still recorded

## Context

Through plugin 6 every recommended config set `coverage.enabled: true`, and
the MCP `run_tests` tool inherited it. Coverage was collected and saved on
every run, including a one-file run. Saving it is slow, and the numbers
only mean something for a comparable scope[^issue-805].

Turning coverage off had a second effect.
[Decision 38](./38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md)
derived `coverageMode` from `coverage.enabled`, and its `ui-only` mode
skipped the whole persistence pipeline. A run with coverage off saved no
results, no history and no classifications. Making coverage off the
default would have turned the whole record off[^pr-819].

## Decision

**A run collects coverage only when asked.** The recommended config keeps
the provider, the excludes and `coverageTargets`, and leaves
`coverage.enabled` unset[^vitest-config]. `vitest run --coverage` turns
coverage on for one shell run. `run_tests` takes `coverage: true` for one
MCP run[^run-tests].

**A run without coverage is recorded like any other.** It goes through the
normal persist path and writes no coverage rows. `AgentPlugin({ persist:
false })` and `VITEST_AGENT_PERSIST=0` are the only switches that skip the
database[^resolve-persistence]. `coverageMode` is still derived from
`coverage.enabled`, and it keeps the value `ui-only` for a run without
coverage. It now says whether the run collects coverage and nothing about
persistence[^plugin-ts].

**`run_tests` does not inherit `coverage.enabled`.** The tool always passes
`coverage.enabled` to Vitest, `true` only when the call passed `coverage:
true`. A project that keeps `enabled: true` gets coverage from the shell and
none from `run_tests` unless the call asks[^run-tests].

**A coverage read answers from the newest coverage run.**
`DataReader.getCoverage` takes the totals and the per-file rows from the
project's newest run that recorded coverage, which is often not its newest
run[^data-reader]. `pruneRuns` never removes that run[^data-store].

**The script convention is three scripts.** `test` runs without coverage.
`test:coverage` and a CI script (`ci:coverage`, or `ci:test` in this
repository) pass `--coverage`[^package-json]. The `setup` and `configure`
skills write this.

**In a TDD goal, coverage runs once.** The `tdd-cycle` skill runs one
unfiltered `run_tests` call with `coverage: true` when the goal's last
behavior is green, and never inside a cycle[^tdd-cycle-skill].

## Alternatives rejected

- **`run_tests` inherits `coverage.enabled` unless the call overrides it.**
  The tool would then behave differently from project to project, and an
  agent could not tell from the call whether a run collected coverage.
  With the parameter alone deciding, the call says what it did.
- **Keep coverage on by default and make runs cheaper to save.** The cost
  is only half the problem. Coverage from a one-file run describes a set
  nobody asked about, and it arrived in the same series as whole runs.
- **Keep the gate that skips the database when coverage is off.** With
  coverage off by default this drops every ordinary run from history,
  classification and attribution.
- **Rename `ui-only`.** The name no longer fits, but `coverageMode` is on
  the sdk's resolved reporter config and a rename is an sdk major. The doc
  comments state what the value means instead.

## Consequences

- This is a breaking change for `@vitest-agent/plugin` and
  `@vitest-agent/mcp`. A project that set `coverage.enabled: false` to keep
  a run out of the database must set `persist: false` or
  `VITEST_AGENT_PERSIST=0`.
- A config that keeps `coverage.enabled: true` still works and collects
  coverage on every shell run.
- A run's stored settings name a coverage provider only when the run
  collected coverage. The `configure` MCP tool's `coverageEnabled` is
  therefore true for coverage runs alone.
- Stored coverage can be older than the code, so a coverage read names the
  run it came from and its freshness
  ([Decision 94](./94-coverage-ratchet-and-check.md) covers the check that
  reads it).
- A filtered coverage run is now a deliberate act. That is what let
  [Decision 93](./93-coverage-per-scope.md) remove the threshold
  neutralisation and record coverage per scope.
- [Decision 49](./49-per-invocation-coverage-directory-for-mcp-runs.md)
  rejected forcing `coverage.enabled: false` on MCP runs because it
  overrode the user's config. `run_tests` now sets the field on every call
  on purpose. The per-invocation coverage directory of Decision 49 still
  applies to a call with `coverage: true`.
- Decision 38 is superseded in part. Its statement that `ui-only` mode
  skips persistence no longer holds. Its `ConfigValidation` rule registry
  and `COVERAGE_AUTOUPDATE` still stand.

## Related

- [Decision 91 — Coverage targets are a signal](./91-coverage-target-verdict.md)
- [Decision 92 — A run states its scope](./92-run-scope-model.md)
- [Convention: coverage targets](../conventions/coverage-targets.md)
- [Interface: MCP tools](../interfaces/mcp-tools.md)

[^issue-805]: <https://github.com/spencerbeggs/vitest-agent/issues/805>
[^pr-819]: <https://github.com/spencerbeggs/vitest-agent/pull/819>
[^vitest-config]: `../../vitest.config.ts`
[^run-tests]: `../../packages/mcp/src/tools/run-tests.ts`
[^resolve-persistence]: `../../packages/plugin/src/utils/resolve-persistence.ts`
[^plugin-ts]: `../../packages/plugin/src/plugin.ts`
[^data-reader]: `../../packages/engine/src/layers/DataReaderLive.ts`
[^data-store]: `../../packages/engine/src/layers/DataStoreLive.ts`
[^package-json]: `../../package.json`
[^tdd-cycle-skill]: `../../plugin/skills/tdd-cycle/SKILL.md`
