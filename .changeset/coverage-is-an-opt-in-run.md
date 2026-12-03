---
"@vitest-agent/ai-plugins": minor
---

## Features

* The skills and the session context now treat coverage as an opt-in run. They tell agents to pass `coverage: true` to `run_tests` in place of a shell `--coverage` run.
* The `setup` and `configure` skills leave `coverage.enabled` unset in the config they write, and suggest `test`, `test:coverage` and `ci:coverage` scripts.
* The `tdd-cycle` skill runs coverage once, when a goal's last behavior is green, and never inside a cycle.
