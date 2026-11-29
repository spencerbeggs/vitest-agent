---
"@vitest-agent/ai-plugins": patch
"@vitest-agent/engine": patch
---

## Bug Fixes

- The `interpret-test-failure` skill no longer teaches a `test_history` call with a `subProject` key the server rejects. It now narrows history to one test with `testName` or `modulePath`, instead of searching a whole-project dump.
- The `run-and-classify` skill no longer claims an unknown `run_tests` key is silently dropped. Unknown keys are rejected with the accepted params named.
- The SessionStart context and the `debugging` and `setup` skills no longer suggest an unscoped `run_tests({})`, which outruns the 120 s default `timeout` on a large repo. They scope to one project and name the `timeout` knob for a full suite.
- The `operating-vitest-agent` skill and the `tdd-task` agent now say that every checkout of a repo shares one database, that `run_tests` in a git worktree needs `projectRoot`, and that `test_history` should be narrowed with `testName` or `modulePath`.
- The triage brief's `test_history` line now tells agents to pass `testName` or `modulePath`.
