---
"@vitest-agent/cli": patch
---

## Bug Fixes

* JSON output from `db query`, `db import`, `doctor`, `coverage check`, `coverage rebaseline`, `agent triage`, `agent wrapup` and `agent check-test-path` writes invisible and text-reordering characters as `\uXXXX`. A parser reads back the same data.
