---
"@vitest-agent/ai-plugins": patch
---

## Bug Fixes

* Hooks now find the `vitest-agent` CLI from a subdirectory of the project, so turns, test runs and TDD artifacts are still recorded when the session or a subagent has changed directory
* A test that the `tdd-task` agent writes or changes through the shell now counts as its own, so a red or green run of it is accepted as phase evidence
* A Vitest or bats run that fails in the `tdd-task` agent's shell is now recorded as a failed run. Claude Code reports a failed command on a separate hook event, which the plugin did not listen to
