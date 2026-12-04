---
"@vitest-agent/plugin": minor
---

## Features

### A run's scope is recorded, not inferred

Each run is recorded with its scope: the project filter and the tag expression, plus the filters a later run cannot repeat. A run with `--tags-filter "!slow"` is a named slice, and every such run has the same scope key in the database. A run with a file filter, a test name pattern, `--changed`, `--related`, `--shard` or `--last-failed`, and a watch rerun of some files, is marked not repeatable.

The reporter no longer compares how many test files started with how many exist. A run is narrowed only when a filter says so.

Coverage on a run that is not the whole suite is unchanged: native thresholds are skipped and the targets verdict is `not-evaluated`.
