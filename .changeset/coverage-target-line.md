---
"@vitest-agent/ui": minor
"@vitest-agent/reporter": minor
---

## Features

### Reports state the coverage verdict

The agent output, the stream view, the GitHub Actions log group and the step summary now print coverage against `coverageTargets` as its own line, apart from the test counts. A missed target names each metric with its total and its target.

- The line also appears under a failing run.
- `Coverage: all metrics meet thresholds` prints only when the config sets a native threshold.
- `synthesizeFromAgentReport` and `SynthesizedCoverage` carry the new `targets` and `filesBelowTarget` fields.
