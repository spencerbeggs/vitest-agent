---
"@vitest-agent/engine": minor
---

## Features

### `RecordError` for hook record programs

The engine now exports `RecordError`, a tagged error (`_tag: "RecordError"`) with a `message` field. The hook record programs `recordSessionEnd`, `recordTurnEffect`, `recordTddArtifactEffect`, `recordTddArtifactByTaskIdEffect` and `dispatchRecordTddArtifactEffect` fail with it instead of a plain `Error` when their input is refused, such as an unknown or closed chat or TDD task.

Their error channel narrows from `Error` to `DataStoreError | RecordError`, and `recordSessionStart` narrows to `DataStoreError`. Messages are unchanged and `RecordError` is still an `Error` subclass, so existing handlers keep working. You can now tell a refused input apart from a storage failure with `Effect.catchTag("RecordError", ...)`.
