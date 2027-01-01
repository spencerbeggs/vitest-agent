---
"@vitest-agent/reporter": patch
---

## Bug Fixes

* A run with several projects now reports the failures of every project. Before, a passing last project hid the failures of earlier ones, and the run rendered as passing
* The GitHub job summary, the Actions log group and `summary.md` now show unhandled errors. A run that fails in global setup says that no tests ran, instead of a `default` row of zeros
