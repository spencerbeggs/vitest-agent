---
"@vitest-agent/plugin": patch
---

## Bug Fixes

* The error thrown by a failing `AgentPlugin.runScript` now ends its message with a bounded tail of the script's stderr and stdout, so `run_tests` reports why global setup failed and not only the exit code
* The stderr failure summary keeps the assertion line (or, without one, the last line) of a multi-line failure message, not only its first line
* A `vitest run` whose global setup fails now shows the error on stdout and stderr. Before, it printed `0/0 passed` and dropped the error
