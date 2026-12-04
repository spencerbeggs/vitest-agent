---
"@vitest-agent/cli": minor
---

## Features

### `vitest-agent db import` loads run records from CI

`db import <path...>` reads run records (`run.json`) written on another machine into the local database. A path is a record, or a directory searched at any depth for `run.json`, which is the layout `gh run download` leaves.

```bash
gh run download --name vitest-agent-run-record --dir ci-records
vitest-agent db import ci-records
```

- Importing a record twice writes it once.
- `--origin ci` or `--origin local` says where a record ran when the record does not, as with one written before plugin 7.
- A path that cannot be imported is named on stderr and the command exits 1. The other paths are still imported.
- `--format json` prints the counts.

Imported runs are kept apart from the project's own runs. Each project keeps its newest 200.

This command is experimental in 7.0. Its flags and the shape of what it stores may change in a minor release.
