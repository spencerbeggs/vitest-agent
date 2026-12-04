---
"@vitest-agent/sdk": minor
"@vitest-agent/plugin": minor
"@vitest-agent/reporter": minor
---

## Features

### `run.json` says where the run executed

The run record gains an optional `origin` object, so a record uploaded as a CI artifact describes itself once it leaves the runner.

| Field | Holds |
| :-- | :-- |
| `kind` | `ci` or `local` |
| `provider` | the CI system, for example `github-actions` |
| `runId`, `attempt`, `job` | the CI run's coordinates |
| `commit`, `ref` | the commit and the branch or tag the run tested |

A local run writes `{ "kind": "local" }`. The published `schemas/5.0/run.json` document declares the field. `@vitest-agent/sdk` exports the `RunOrigin` schema, and `ReporterRenderInput` carries `origin` for a custom reporter.

### Every project report names the project it is recorded under

A report in `run.json` gains `projectKey`: the Vitest project name, or `default` for an unnamed project. A single-project run leaves `project` out, so until now its record could not say which project it belonged to. `projectKey` is always written.

A CI job that sets `VITEST_AGENT_PERSIST=0` skips the database and still writes `.vitest/vitest-agent/run.json`, which is the file to upload.
