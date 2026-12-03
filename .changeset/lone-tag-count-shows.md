---
"@vitest-agent/ui": patch
---

## Bug Fixes

* The per-project line of the run summary now shows a lone tag's count when only some of the project's tests carry it, for example `e2e:4`. A single tag that every test carries is still hidden. Before, a project with one tag never showed it, which hid authored tags.
