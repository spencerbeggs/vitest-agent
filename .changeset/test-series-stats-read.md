---
"@vitest-agent/engine": minor
---

## Features

### `DataReader.getTestSeriesStats` reads each test's recorded statistics

The new read returns one entry per test: durations, passes, failures, retries and the tags of its newest recorded result. `tags` is `null` when that run is no longer kept. Pass `project` to narrow it.
