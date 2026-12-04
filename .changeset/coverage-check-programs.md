---
"@vitest-agent/engine": minor
---

## Features

### Coverage check and rebaseline programs

`coverageCheckEffect` reads the newest recorded coverage of one scope and judges it against the scope's baseline and the coverage targets. Its `ok` field is what a caller turns into an exit code. `coverageRebaselineEffect` sets a scope's baseline to its newest totals, for a deliberate drop.

### The run a coverage read came from

`DataReader.getCoverageSource(project, scopeKey?)` returns the run `getCoverage` answers from: its id, time, scope, commit, branch and checkout. Coverage is an opt-in run, so this is often not the project's newest run.
