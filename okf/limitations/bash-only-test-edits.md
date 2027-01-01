---
type: Limitation
title: Some shell writes of a TDD test file are not recorded as edits
description: "The tdd-artifact hook records the test files a Bash command changed by asking git status, so a file that is committed by the same command, ignored, written in the background or given an old mtime gets no edit record, and red to green is denied with missing_artifact_evidence."
x-okfit-bounds: ../modules/claude-code-plugin.md
tags: [tdd, mcp]
sources:
  - id: data-reader-live
    resource: ../../packages/engine/src/layers/DataReaderLive.ts
  - id: common-sh
    resource: ../../plugin/hooks/lib/vitest-agent/common.sh
  - id: record-hook
    resource: ../../plugin/hooks/post-tool-use/record.sh
  - id: tdd-artifact-hook
    resource: ../../plugin/hooks/post-tool-use/tdd-artifact.sh
  - id: validate-phase-transition
    resource: ../../packages/sdk/src/utils/validate-phase-transition.ts
status: draft
generated:
  by: okfit/claude-code
  at: 2027-01-01T20:44:10Z
x-okfit-integrity:
  generated:
    body: f1cfd032792db760
---

# Some shell writes of a TDD test file are not recorded as edits

## Condition

An artifact gets its `test_case_id` only when the session has a
`file_edits` row for the test file[^data-reader-live]. Edit, Write and
MultiEdit name the file, so their hook writes the row[^record-hook]. A Bash
command does not, so after each Bash call of the `tdd-task` agent
`tdd-artifact.sh` asks `git status` for uncommitted test files and records
those written since the call started[^tdd-artifact-hook][^common-sh]. That
covers a heredoc, `sed` or a script. It misses a test file that:

- the same command also commits, because git then reports it clean
- git ignores, or that is not in the git checkout the call ran in
- a background command writes after the call has returned
- is written with an old modification time (`mv`, `cp -p`)
- comes after the fifth file one command changed
- is not named `*.test.*` or `*.spec.*` with a `ts`, `tsx`, `js` or `jsx`
  extension

The reverse also happens: when somebody else changes an uncommitted test
file while the command runs, the edit is recorded as this session's.

## Symptom

When the file has no other edit record in the session, the run's artifact
is recorded without a `test_case_id`. A Vitest artifact with no test case
is run-level, so `tdd_phase_transition_request` denies red to green with
`missing_artifact_evidence`[^validate-phase-transition]. The remediation
says to run a specific failing test, but running it again changes nothing.
Green to refactor, which needs a `test_passed_run`, is denied the same way.

To continue, change the test file once with Edit or Write, then run the
test again so that a new artifact is recorded, and cite that one. Another
small shell edit works too, unless git cannot see the file or the hook does
not take its name for a test file.

## Why it is acceptable

A missing edit record denies rather than passes, and the way out is one
edit and one run.

The hook asks git because the alternatives are worse. The command text
does not reliably name the files, since a script, a codemod or a variable
hides them. A walk of the tree would count ignored files and the files a
checkout or a pull rewrote, which nobody in the session wrote; git reports
those ignored or clean. The limit of five exists because each file costs
two CLI starts, and a command that changes more is a formatter or a
codemod, not an agent writing its next test.

## Related

- [Decision D11: TDD Phase-Transition Evidence Binding](../decisions/d11-tdd-phase-transition-evidence-binding.md)
- [Module: claude-code-plugin](../modules/claude-code-plugin.md#evidence-binding)
- [Module: cli](../modules/cli.md) (`agent record test-case-turns`)

[^tdd-artifact-hook]: `../../plugin/hooks/post-tool-use/tdd-artifact.sh` (`record_shell_edits`)
[^common-sh]: `../../plugin/hooks/lib/vitest-agent/common.sh` (`va_shell_edited_tests`, `va_is_test_file`)
[^data-reader-live]: `../../packages/engine/src/layers/DataReaderLive.ts` (`getLatestTestCaseForSession`)
[^record-hook]: `../../plugin/hooks/post-tool-use/record.sh`
[^validate-phase-transition]: `../../packages/sdk/src/utils/validate-phase-transition.ts`
