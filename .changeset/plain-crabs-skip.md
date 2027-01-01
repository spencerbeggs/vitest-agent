---
"@vitest-agent/engine": patch
---

## Bug Fixes

* `vitest-agent db import` skips a run record's report of an error that stopped the run before any test was collected, so it adds no empty `default` project
