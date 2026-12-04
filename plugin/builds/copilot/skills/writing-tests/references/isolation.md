# Isolation

By default Vitest runs each test file in its own module graph. One file cannot leak state into another. That costs setup time for every file.

Two different problems lead here. Do not mix them up.

## A test passes alone and fails in the full run

Isolation is between files, not between tests in one file. A test that fails only in the full run usually shares state with another test in the same file, or the project already runs with `isolate: false`.

1. Run the file alone, then the single test alone with `-t "<name>"`.
2. Run the suite with `vitest run --sequence.shuffle` twice. Different results mean the tests depend on their order.
3. Find the shared state: a module-level `let`, a cache, a stubbed global or env variable, a spy that was not restored, a listener on `process`.
4. Reset it where it is set. The tools are in [resource cleanup](resource-cleanup.md).

Do not turn isolation on, add `retry`, or mark the test sequential to hide an order dependency. Fix the shared state.

## The unit suite is slow to start

`isolate: false` removes the per-file setup. It is safe for a file that does none of the following:

- mutates module-level state: counters, caches, top-level `let` bindings
- calls `vi.stubGlobal` or `vi.stubEnv`
- patches a prototype such as `Date.prototype`
- registers a listener on `process` or another long-lived emitter
- needs a fresh module instance for a `vi.mock` factory

Apply it to one project, and keep the tests that need isolation in another:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unit", isolate: false, exclude: ["**/*.int.test.ts"] } },
      { test: { name: "integration", include: ["**/*.int.test.ts"] } },
    ],
  },
});
```

- **Verify before you keep the change.** Run the project twice with `--sequence.shuffle`. A result that changes between runs means a file is not safe. Fix that file or leave isolation on.
- **Measure the suite before and after.** Keep the setting only when the run is faster.
- **`isolate` applies to the `threads` and `forks` pools.** The `vmThreads` and `vmForks` pools always isolate.
- **This is a config change the user decides.** Propose it with the timing you measured.
