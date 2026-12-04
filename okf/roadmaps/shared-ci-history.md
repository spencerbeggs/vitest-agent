---
type: Roadmap
title: Shared CI history — from an imported artifact to a CI action
description: "The run-record import shipped in 7.0 as an experiment. Its evaluation, the remote ingest design with a D1 backend and a GitHub Action that uploads records were moved out of 7.0 to the CI action milestone. A move of the repository into a vitest-agent GitHub organization is undecided."
status: draft
x-okfit-gate: "Issue 810 has a written finding, issue 811 has a recorded Decision or is dropped with reasons, and issue 830 is decided either way."
stale_after: 2027-03-04T00:00:00Z
tags: [ci, github, architecture]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: issue-810
    resource: https://github.com/spencerbeggs/vitest-agent/issues/810
    title: "Spike: share CI test history through a run-record artifact and an import command"
  - id: issue-811
    resource: https://github.com/spencerbeggs/vitest-agent/issues/811
    title: "Design: remote run-record ingest with a D1 backend"
  - id: issue-830
    resource: https://github.com/spencerbeggs/vitest-agent/issues/830
    title: Consider moving the repository into a vitest-agent organization
  - id: pr-829
    resource: https://github.com/spencerbeggs/vitest-agent/pull/829
    title: Import CI run records and report CI failures in test history
  - id: milestone
    resource: github:spencerbeggs/vitest-agent/milestone/CI%20action
    title: The CI action milestone
x-okfit-integrity:
  generated:
    body: 621b44b8697ab2c1
---

# Shared CI history — from an imported artifact to a CI action

## Gate

This roadmap closes when three things are true. Issue 810 has a written
finding. Issue 811 has a recorded Decision, or is dropped with reasons.
Issue 830 is decided either way.

## Shipped in 7.0, as an experiment

The mechanism is in 7.0 and is recorded in
[Decision 98](../decisions/98-imported-ci-run-records.md):

- `run.json` names its `origin` and each report's `projectKey`.
- `vitest-agent db import` loads records into `imported_runs` and
  `imported_test_failures`.
- `test_history` reports the tests that failed in imported CI runs under
  `ci`.

It shipped so the question "does this test fail in CI?" can be tried in
real use. It is not a settled contract.

## Moved out of 7.0 to the "CI action" milestone

The milestone covers a GitHub Action for Vitest jobs: check runs, step
summaries and run-record upload[^milestone]. Its design follows the
test-pipeline refactor in the effected and okfit repositories.

1. **Evaluate the import (issue 810).** Use it on this repository and one
   large consumer for a few weeks. Write a finding: is the query used,
   what did it cost per CI run, and what a hosted store would need to
   add[^issue-810]. Not started. This repository's CI does not upload the
   record yet, because tests run inside the shared `spencerbeggs/.github`
   release workflow[^pr-829].
2. **Design the remote ingest (issue 811).** Local SQLite stays the store
   the reporter writes and the MCP server reads. After a run, an
   append-only upload would send a run record to an ingest endpoint, with
   D1 behind a small Worker as one backend. Open questions: which tables
   are shareable, authentication and tenancy, the adapter contract, and
   retention and cost[^issue-811]. Gated on the outcome of step 1.
3. **A GitHub Action that uploads records.** Today a job needs a
   hand-written `actions/upload-artifact` step. The action would own it.
   No issue names this work alone yet; it belongs to the milestone.

## Undecided

**Moving the repository into a `vitest-agent` GitHub organization (issue
830).** The action and a separate docs repository suggest
`vitest-agent/vitest-agent`, `vitest-agent/action` and `vitest-agent/dev`.
The move would touch the schema URLs, npm provenance, this repository's
own workspace key, the marketplace id `vitest-agent@spencerbeggs`, the
shared workflows and the docs deploy[^issue-830]. Nothing is decided.

## Findings so far

- A run record is about 1 KB per project when the run passes, plus the
  failing tests and their errors[^pr-829].
- A retried pass is invisible. A test that failed and then passed on a
  retry is a passing test, and the record omits passing tests. A hosted
  store that wants retried passes needs a richer record than `run.json`.
- "Failed in N of M runs" is an inference. The record does not list the
  tests that ran, so a test missing from the failures is read as not
  failed. A scoped CI run, or a test that did not exist yet, counts the
  same way.

## Related

- [Decision 98 — CI run records are imported into their own tables](../decisions/98-imported-ci-run-records.md)
- [Limitation: coverage check gaps](../limitations/coverage-check-gaps.md),
  the same empty-database problem on a CI runner, for the coverage
  baseline.

[^issue-810]: <https://github.com/spencerbeggs/vitest-agent/issues/810>
[^issue-811]: <https://github.com/spencerbeggs/vitest-agent/issues/811>
[^issue-830]: <https://github.com/spencerbeggs/vitest-agent/issues/830>
[^pr-829]: <https://github.com/spencerbeggs/vitest-agent/pull/829>
[^milestone]: `github:spencerbeggs/vitest-agent/milestone/CI%20action`
