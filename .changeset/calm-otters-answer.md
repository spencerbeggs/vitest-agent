---
"@vitest-agent/mcp": minor
---

## Features

* `project` is now optional on `test_errors`, `test_history` and `test_trends`. They use the only recorded project when you omit it; when several are recorded, the refusal lists their names
* `tdd_goal` and `tdd_behavior` `get` results now include `ok: true`, like every other success result
* A `run_tests` timeout result can now carry `runningFiles`, the test files that had not finished

## Bug Fixes

* `run_tests` now ends shortly after its `timeout` budget when a worker is stuck in synchronous code
