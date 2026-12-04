---
"@vitest-agent/ai-plugins": minor
---

## Features

### The skills teach coverage targets alone

The `setup` and `configure` skills now write `coverageTargets` as a plain object of numbers and add no native thresholds unless the user asks for a hard gate. `setup` lists the removed coverage level presets with the numbers each one held.

`operating-vitest-agent` explains the two verdicts `run_tests` returns: the tests, and coverage against targets. A missed target is a signal and never a failed run.
