---
"@vitest-agent/ai-plugins": minor
---

## Bug Fixes

* The test-location hook no longer denies a new test file outside `src/` and `__test__/`. It adds a note that names the recommended location and says to confirm with `vitest list` that a project collects the file. Before, a project whose own `include` globs collect another directory had valid test files denied.
* The hook now runs only when a new test file is created. It no longer adds a note on every read or edit of an existing test file.

## Documentation

* The `test-discovery` skill is rewritten as suggested practice: the recommended layout, when to tag a file, when to add a project, and how to find out why a test was not collected
