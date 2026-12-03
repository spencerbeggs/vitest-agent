---
"@vitest-agent/engine": patch
---

## Bug Fixes

* `DataReader.getCoverage` now answers from a project's newest run that recorded coverage, and takes the totals and the per-file rows from that one run. Before, it read the newest run of any kind, so a run without coverage after a coverage run returned old totals with no per-file gaps.
* `DataStore.pruneRuns` never removes a project's newest coverage run, so runs without coverage cannot push it out of the retention window.
