---
type: Limitation
title: A TDD test edited only through Bash is not accepted as evidence
description: "An artifact gets its test_case_id only when the session has a file_edits row for the test file, which only Edit, Write and MultiEdit create, so a test written through Bash is denied red to green with missing_artifact_evidence."
x-okfit-bounds: ../modules/claude-code-plugin.md
tags: [tdd, mcp]
sources:
  - id: data-reader-live
    resource: ../../packages/engine/src/layers/DataReaderLive.ts
  - id: record-hook
    resource: ../../plugin/hooks/post-tool-use/record.sh
  - id: tdd-artifact-hook
    resource: ../../plugin/hooks/post-tool-use/tdd-artifact.sh
  - id: validate-phase-transition
    resource: ../../packages/sdk/src/utils/validate-phase-transition.ts
status: draft
generated:
  by: okfit/claude-code
  at: 2026-12-31T18:48:10Z
x-okfit-integrity:
  generated:
    body: e5ab11819d16d819
---

# A TDD test edited only through Bash is not accepted as evidence

## Condition

The `tdd-task` agent writes or changes a test file only through Bash (a
heredoc, `sed`, a script), and no Edit, Write or MultiEdit call has touched
that file in the session.

After a test run, the `tdd-artifact.sh` hook asks the CLI for the session's
latest test case and records it on the artifact[^tdd-artifact-hook].
`getLatestTestCaseForSession` finds that test case through `file_edits`: it
returns one only when its test file was edited in the
session[^data-reader-live]. Only the hook for Edit, Write and MultiEdit
writes a `file_edits` row[^record-hook], so for this file it finds none.

## Symptom

The `test_failed_run` artifact is recorded without a `test_case_id`. A
Vitest artifact with no test case is run-level, so
`tdd_phase_transition_request` denies red to green with
`missing_artifact_evidence`[^validate-phase-transition]. The remediation
says to run a specific failing test, but running it again changes nothing.
Green to refactor, which needs a `test_passed_run`, is denied the same way.

To continue, change the test file once with Edit or Write, then run the
test again so that a new artifact is recorded, and cite that one.

## Why it is acceptable, and what would fix it

The check is what ties a cited test to the session that wrote it, so a
missing edit record denies rather than passes. The way out is one edit and
one run. It is not fixed. A fix would record a `file_edits` row for a test
file that a Bash command changed, or anchor the test case to the session by
other means than the edit.

## Related

- [Decision D11: TDD Phase-Transition Evidence Binding](../decisions/d11-tdd-phase-transition-evidence-binding.md)
- [Module: cli](../modules/cli.md) (`agent record test-case-turns`)

[^tdd-artifact-hook]: `../../plugin/hooks/post-tool-use/tdd-artifact.sh` (`latest_test_case_arg`)
[^data-reader-live]: `../../packages/engine/src/layers/DataReaderLive.ts` (`getLatestTestCaseForSession`)
[^record-hook]: `../../plugin/hooks/post-tool-use/record.sh`
[^validate-phase-transition]: `../../packages/sdk/src/utils/validate-phase-transition.ts`
