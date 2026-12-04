---
"@vitest-agent/plugin": minor
---

## Features

### A run suggests the slow and flaky tags it has evidence for

After a run is recorded, the reporter checks the history of the run's projects. When a test looks slow or flaky and lacks the tag, or carries `slow` and no longer needs it, the run's suggested actions say so, with one example and its evidence. `run_tests` returns the same actions.

The suggestion appears only for a tag the project defines in `test.tags`. A project with no `slow` or `flaky` tag sees nothing new. No test file is edited.
