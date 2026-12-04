---
type: Limitation
title: The coverage check has no baseline on a fresh database, and judges targets only for the whole workspace
description: "The coverage baseline lives in the local data.db, so a CI runner with an empty database has no earlier baseline and the check gates on targets alone. Targets are not evaluated for a scope other than the whole workspace, and there is no per-glob aggregate verdict. Freshness is judged in the checkout the run recorded, over at most 500 changed files, and dates a removed file by its directory."
status: draft
x-okfit-bounds: ../interfaces/cli.md
tags: [testing, ci]
sources:
  - id: coverage-check
    resource: ../../packages/engine/src/programs/coverage-check.ts
  - id: coverage-verdict
    resource: ../../packages/sdk/src/utils/coverage-verdict.ts
  - id: coverage-freshness
    resource: ../../packages/mcp/src/tools/_coverage-freshness.ts
generated:
  by: okfit/claude-code
  at: 2026-12-04T16:35:45Z
x-okfit-integrity:
  generated:
    body: 45573c3f13e7a116
---

# The coverage check has no baseline on a fresh database, and judges targets only for the whole workspace

`vitest-agent coverage check` and the MCP coverage tools read what the
project's `data.db` holds ([Decision
94](../decisions/94-coverage-ratchet-and-check.md)). Five edges follow.

**No baseline on a fresh database.** The baseline is a row in the local
`data.db`, not a file in the repository. *Trigger:* a CI runner that
starts with an empty database, or a new clone on a machine that has never
run coverage. *Symptom:* the coverage run in that job writes the first
baseline from its own totals, so the regression judgement is `held`
against itself (`no-baseline` when the scope has coverage rows and no
baseline row), and the check gates on the targets
alone[^coverage-check]. A real drop since the last
CI run passes. *Acceptable* because the targets still gate, and a
developer machine or a runner with a persisted database does compare.
*Fix:* restore `data.db` from a CI cache before the coverage run and save
it after, or add a way to export and import a baseline. Neither is built.

**Targets are not evaluated for a narrower scope.** *Trigger:* `coverage
check --scope <key>` or `test_coverage` with a `scope` other than `all`.
*Symptom:* the targets verdict is `not-evaluated` with reason `scoped`,
which does not fail the check, so a scoped check gates on regression
only[^coverage-verdict]. *Acceptable* because targets are project-wide
numbers and a slice's totals are lower by construction ([Decision
93](../decisions/93-coverage-per-scope.md)). *Fix:* per-scope targets,
which nothing asks for yet.

**No per-glob aggregate verdict.** *Trigger:* a `coverageTargets` glob
pattern. *Symptom:* the check judges the global totals and counts files
individually below their target. It cannot say whether a glob's files
meet the glob's numbers in aggregate, because `file_coverage` stores only
the files below a bar, not every file. *Fix:* persist every file's
totals, or the per-glob aggregate, in a new migration.

**Freshness describes the run's checkout, with a cap.** *Trigger:* a
`test_coverage` or `file_coverage` read from a git worktree other than
the one the coverage run was recorded in, or a checkout with more than
500 changed source files. *Symptom:* `freshness` compares the files of
the run's recorded `git_worktree_dir`, so it says nothing about edits in
the caller's own worktree. Only the first 500 changed source files have
their modification time read, so a `test_coverage` read does not report a
file past that[^coverage-freshness]. `file_coverage` narrows to the file
it was asked about before the cap, so that file is always judged. A run
recorded outside a git checkout, or a checkout git cannot read, answers
`unknown`. *Acceptable* because `source` always names the run's time,
commit and branch, which the caller can compare with its own state.

**A file removed before a dirty run can read as stale after a sibling
changes.** A removed file has no modification time, so freshness bounds
its removal by the modification time of its nearest directory that still
exists[^coverage-freshness]. *Trigger:* a source file removed before a
coverage run on a dirty checkout, then a file added to or removed from
that same directory after the run. *Symptom:* the directory's
modification time moves past the run's timestamp, so the removed file is
listed in `changedFiles` and the read is `stale`, though the run measured
the checkout without it. *Acceptable* because the next coverage run
clears it, and the error is on the side of rerunning. A run on a clean
checkout is not affected: any removal against its commit came after it.

[^coverage-check]: `../../packages/engine/src/programs/coverage-check.ts`
[^coverage-verdict]: `../../packages/sdk/src/utils/coverage-verdict.ts`
[^coverage-freshness]: `../../packages/mcp/src/tools/_coverage-freshness.ts`
