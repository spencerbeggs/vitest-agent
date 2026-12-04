---
"@vitest-agent/plugin": major
---

## Breaking Changes

### The reporter no longer switches off native thresholds on a filtered run

A filtered coverage run used to have Vitest's `coverage.thresholds` check turned off for it, and turned back on for the next run. That code is removed. Vitest now applies its own check to every coverage run, so a filtered coverage run in a project that sets `coverage.thresholds` fails it.

Coverage is an opt-in run, so this reaches only a run started with `--coverage` and a filter. Collect coverage on an unfiltered run, or leave `coverage.thresholds` unset and rely on `coverageTargets`, which never fail a run.

## Features

### Coverage is recorded per scope

A coverage run with a project or tag filter builds its own trend and baseline, apart from the whole workspace's. A run narrowed by a file filter, a test-name pattern or a watch rerun of some files prints its coverage and saves none of it.
