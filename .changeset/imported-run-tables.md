---
"@vitest-agent/engine": minor
---

## Features

### Imported run records have their own tables

Migration `0011_imported_runs` adds `imported_runs` and `imported_test_failures`. `DataStore.importRuns` writes run records from another machine into them, once per record, and keeps the newest 200 runs of each project and origin. `DataReader.getImportedHistory` answers which tests failed in them. `importRunRecordsEffect` reads the files, and `importedRunsOf` maps one record to rows.

No reader of `test_runs` or `test_history` sees an imported run.
