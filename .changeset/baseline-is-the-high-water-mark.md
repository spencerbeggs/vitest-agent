---
"@vitest-agent/plugin": minor
---

## Features

### The coverage baseline is no longer capped at the target

Each coverage run advances the baseline of its scope in the project database. The baseline is now the highest totals the scope has recorded. Before, it stopped at `coverageTargets`, so a drop from 95% to 75% under a 70% target left no trace. `vitest-agent coverage check` and the `test_coverage` tool judge a run against it.

No config file is rewritten. `AgentPlugin.COVERAGE_AUTOUPDATE` stays for projects that opt in to Vitest's native `coverage.thresholds.autoUpdate`.
