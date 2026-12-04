---
"@vitest-agent/ui": patch
---

## Bug Fixes

* The per-project line of the run summary and the tag columns of the live `stream` view now show a lone tag's count when only some of the tests carry it, for example `e2e:4`. A single tag that every test carries is still hidden. Before, a workspace with one tag never showed it, which hid authored tags.
