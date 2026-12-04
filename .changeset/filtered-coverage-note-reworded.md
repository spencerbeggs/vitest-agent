---
"@vitest-agent/sdk": minor
"@vitest-agent/ui": minor
---

## Bug Fixes

### The filtered-coverage note no longer says thresholds were skipped

`formatScopedCoverageNote` returns `Coverage is from a filtered run (2 of 47 test files)`. The earlier text said coverage thresholds were skipped, which is no longer true: Vitest applies its native check to a filtered coverage run.

A report for a filtered run now lists the threshold violations and glob shortfalls it has, the same as a whole run.
