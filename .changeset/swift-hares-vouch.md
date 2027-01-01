---
"@vitest-agent/engine": minor
"@vitest-agent/cli": patch
---

## Features

* `DataReader.getLatestTestCaseForSession` takes an optional `{ state: "failed" }`, and the new `DataReader.getLatestInvocation` returns when the latest invocation was recorded and how it ended

## Bug Fixes

* `vitest-agent agent record test-case-turns` also prints `latestFailedTestCaseId`, `latestRunAt` and `latestRunReason`, so the agent plugin can tie a failed run to the test that failed, see a failure that a pipe hid, and ignore a command that recorded no run
* The latest test case of a session is now looked up in every project of the latest invocation. Before, a failing test was missed when another project was stored after its own
