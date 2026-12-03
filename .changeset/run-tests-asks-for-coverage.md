---
"@vitest-agent/mcp": major
---

## Breaking Changes

### `run_tests` collects coverage only when asked

`run_tests` no longer inherits `coverage.enabled` from the project's Vitest config. A call collects coverage only with the new `coverage: true` parameter. Every other call records the tests and no coverage, which is faster to run and to save.

```json
{ "coverage": true }
```

- Pass `coverage: true` on the run whose coverage you want `test_coverage` or `file_coverage` to answer from. Leave that run unfiltered: coverage from a filtered run covers only the files that ran.
- `scopedNote` is now set only on a filtered run that collected coverage. A filtered run without coverage returns `null`.
