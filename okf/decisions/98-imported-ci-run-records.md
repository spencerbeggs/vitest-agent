---
type: Decision
title: CI run records are imported into their own tables, as an experiment
description: "run.json names its origin and each report's projectKey. vitest-agent db import loads records written on another machine into imported_runs and imported_test_failures, apart from test_runs, because a record lists failures only. test_history reports them under ci. The surface is experimental in 7.0."
status: stable
tags: [architecture, ci, mcp, testing]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: run-origin-schema
    resource: ../../packages/sdk/src/schemas/RunOrigin.ts
    title: The RunOrigin schema
  - id: run-origin
    resource: ../../packages/plugin/src/utils/run-origin.ts
    title: runOriginOf reads the origin from the environment
  - id: agent-report
    resource: ../../packages/sdk/src/schemas/AgentReport.ts
    title: AgentReport.projectKey
  - id: run-schema
    resource: ../../schemas/5.0/run.json
    title: The published run record schema
  - id: migration-0011
    resource: ../../packages/engine/src/migrations/0011_imported_runs.ts
    title: imported_runs and imported_test_failures
  - id: import-run-records
    resource: ../../packages/engine/src/programs/import-run-records.ts
    title: importRunRecordsEffect
  - id: data-store
    resource: ../../packages/engine/src/services/DataStore.ts
    title: importRuns and IMPORTED_RUNS_KEEP
  - id: db-command
    resource: ../../packages/cli/src/commands/db.ts
    title: The db import command
  - id: history-tool
    resource: ../../packages/mcp/src/tools/history.ts
    title: test_history ci object
  - id: imported-runs-test
    resource: ../../packages/engine/__test__/imported-runs.test.ts
    title: Pins that an import writes nothing to test_runs or test_history
  - id: issue-810
    resource: https://github.com/spencerbeggs/vitest-agent/issues/810
    title: "Spike: share CI test history through a run-record artifact and an import command"
  - id: pr-829
    resource: https://github.com/spencerbeggs/vitest-agent/pull/829
    title: Import CI run records and report CI failures in test history
x-okfit-integrity:
  generated:
    body: 8fda9b1d70cbbc79
  verified:
    by: human:spencer
    at: 2026-12-04T21:02:50Z
    content: 930e9799d10243d2
verified:
  - by: human:spencer
    at: 2026-12-04T21:02:50Z
---

# CI run records are imported into their own tables, as an experiment

## Context

The most useful cross-machine question is "does this test fail in CI?",
asked from a laptop. A hosted store could answer it, but that is a large
build for a query nobody has used yet. Issue 810 asks for a spike with
pieces that already exist: the run record the reporter writes, a workflow
artifact, and a local import[^issue-810].

CI persistence is often switched off because SQLite is costly on an
ephemeral runner. The reporter already had a cheap path: a job that sets
`VITEST_AGENT_PERSIST=0` skips the database and still writes
`.vitest/vitest-agent/run.json`[^pr-829].

## Decision

**This surface is experimental in 7.0.** The record fields, the command,
the tables and the `ci` object ship so the question can be tried in real
use. They may change or be removed once the evaluation in issue 810 is
written. See [Roadmap: shared CI history](../roadmaps/shared-ci-history.md).

**A run record says where it ran.** `run.json` gains an optional `origin`
object, the sdk's `RunOrigin`: `kind` is `ci` or `local`, and a CI record
carries `provider`, `runId`, `attempt`, `job`, `commit` and `ref` where the
environment gives them[^run-origin-schema][^run-origin]. A local run writes
`{ "kind": "local" }`. The published `schemas/5.0/run.json` declares the
field[^run-schema].

**Every report names its project.** A report in `run.json` carries
`projectKey`: the Vitest project name, or `default` for an unnamed
project[^agent-report]. A single-project run leaves `project` out, so
without `projectKey` its record could not say which project it belonged
to.

**`vitest-agent db import <path...>` loads records.** A path is a record,
or a directory searched at any depth for `run.json`, which is the layout
`gh run download` leaves[^db-command]. Importing a record twice writes it
once. `--origin ci` or `--origin local` states the origin for a record
that does not, such as one written before plugin 7. A path that cannot be
imported is named on stderr and the command exits 1; the other paths are
still imported[^import-run-records].

**Imported runs live in their own tables.** Migration `0011_imported_runs`
adds `imported_runs`, one row per project report of a record, and
`imported_test_failures`, the tests that failed in it[^migration-0011]. A
run record lists failing modules and non-passing tests only. It has no row
for a test that passed. Every reader of `test_runs` and `test_history`
assumes a complete run: the latest run of a project, the ten-run window of
a test, failure classification, retention. No reader of those tables sees
an imported run, and a test pins that an import writes nothing to
them[^imported-runs-test]. Each project keeps its newest 200 imported runs
per origin[^data-store].

**`test_history` reports them under `ci`.** The object holds the imported
CI run count, the window the records cover, and each test that failed,
with the number of runs it failed in, whether it failed in the newest run,
and the time, commit, ref and message of its newest
failure[^history-tool]. It is `null` until a CI record is imported for the
project. `testName`, `modulePath`, `scope` and `maxTests` narrow it. The
jobs and matrix legs of one CI run each upload a record, and
`failedInLatestRun` counts all of them as the newest run. Imported runs
change no other field of any tool.

## Alternatives rejected

- **Write imported runs into `test_runs`.** A failure-only run mixed into
  complete runs would change the answer of every existing read. A test
  that passed in CI would look as if it never ran.
- **Run the full SQLite persistence in CI and ship the database.** That is
  the cost that makes projects switch persistence off in CI. A run record
  is about 1 KB per passing project.
- **Filter by origin on the existing fields.** `test_history` groups
  instead: local history in the existing fields, CI in `ci`. An agent
  asking about a test sees both without knowing to ask.
- **Build the hosted store first.** The spike exists to find out whether
  the query is worth one.

## Consequences

- A test missing from `ci.tests` is read as "did not fail in any imported
  run". The record does not list the tests that ran, so a scoped CI run or
  a test that did not exist yet counts the same way.
- A test that failed and then passed on a retry is a passing test, and the
  record omits it. `ci` shows a test that failed in some CI runs and not in
  others. It cannot show a flake inside one run.
- A failing module with no failed test, such as a collection error or a
  hook that threw, marks the run failed and adds no test row.
- Nothing uploads the record. A CI job needs its own upload step, and this
  repository's CI does not have one yet.
- The 200-run limit is a constant, not a setting.
- Adding the command, the tables and the `ci` field is additive for
  `@vitest-agent/cli`, `@vitest-agent/engine` and `@vitest-agent/mcp`.
  `origin` and `projectKey` are optional in the run schema, so
  `schemas/5.0/run.json` gained them in place.

## Related

- [Roadmap: shared CI history](../roadmaps/shared-ci-history.md)
- [Decision 92 — A run states its scope](./92-run-scope-model.md)
- [Model: SQLite schema](../models/sqlite-schema.md)
- [Interface: the CLI command tree](../interfaces/cli.md)
- [Interface: MCP tools](../interfaces/mcp-tools.md)

[^issue-810]: <https://github.com/spencerbeggs/vitest-agent/issues/810>
[^pr-829]: <https://github.com/spencerbeggs/vitest-agent/pull/829>
[^run-origin-schema]: `../../packages/sdk/src/schemas/RunOrigin.ts`
[^run-origin]: `../../packages/plugin/src/utils/run-origin.ts`
[^run-schema]: `../../schemas/5.0/run.json`
[^agent-report]: `../../packages/sdk/src/schemas/AgentReport.ts`
[^db-command]: `../../packages/cli/src/commands/db.ts`
[^import-run-records]: `../../packages/engine/src/programs/import-run-records.ts`
[^migration-0011]: `../../packages/engine/src/migrations/0011_imported_runs.ts`
[^imported-runs-test]: `../../packages/engine/__test__/imported-runs.test.ts`
[^data-store]: `../../packages/engine/src/services/DataStore.ts`
[^history-tool]: `../../packages/mcp/src/tools/history.ts`
