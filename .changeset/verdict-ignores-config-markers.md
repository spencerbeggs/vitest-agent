---
"@vitest-agent/cli": minor
---

## Bug Fixes

* `vitest-agent agent check-test-path` no longer reads the Vitest config. It used to exit 1 with no verdict when the config had no file or carried a `discoverStrategy` or `.addProject(` marker. It now renders a verdict in both cases. The verdict is against the recommended layout only: `invalid` means the path is outside `src/` and `__test__/`, not that Vitest never collects it.
