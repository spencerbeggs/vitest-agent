---
"@vitest-agent/engine": minor
"@vitest-agent/cli": patch
---

## Features

* `DataReader.getLatestTestCaseForSession` takes an optional `{ state: "failed" }`, and the new `DataReader.getLatestRunTimestamp` returns when the latest run was recorded

## Bug Fixes

* `vitest-agent agent record test-case-turns` also prints `latestFailedTestCaseId` and `latestRunAt`, so the agent plugin can tie a failed run to the test that failed and ignore a command that recorded no run
