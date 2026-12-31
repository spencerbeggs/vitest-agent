---
"@vitest-agent/reporter": patch
---

## Bug Fixes

* A run with several projects now reports the failures of every project. Before, a passing last project hid the failures of earlier ones, and the run rendered as passing
