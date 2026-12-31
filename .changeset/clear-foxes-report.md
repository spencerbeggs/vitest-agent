---
"@vitest-agent/ui": patch
---

## Bug Fixes

* A run that errors before any test starts now says that no tests ran and shows the first error with its location, instead of `0/0` totals
* Failing-run output now lists unhandled errors and always includes the counts line
* Multi-line failure messages keep their assertion line, and point to the `test_errors` MCP tool when lines are cut
