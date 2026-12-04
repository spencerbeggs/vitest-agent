# Parallelism

Vitest has two separate levels. A setting for one does nothing to the other.

| Level | Setting | Default |
| --- | --- | --- |
| Across files | `fileParallelism`, `maxWorkers` | files run in parallel, one worker each |
| Inside a file | `test.concurrent`, `describe.concurrent`, `sequence.concurrent` | tests run one after another |

## Files that share an exclusive resource

Some files use a fixed port, a fixed directory or a database without per-test isolation. Such a file fails at random when another file uses the same resource at the same time.

**First try to remove the sharing.** Ask the system for a free port (listen on port `0`), create a temp directory per test, use a database or schema per worker. A file with nothing shared needs no setting.

When the sharing cannot be removed, put those files in a project that runs one file at a time:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "parallel", exclude: ["**/*.sequential.test.ts"], sequence: { groupOrder: 0 } } },
      {
        test: {
          name: "sequential",
          include: ["**/*.sequential.test.ts"],
          fileParallelism: false,
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
```

- **`fileParallelism: false` is the same as `maxWorkers: 1`.**
- **Projects run in parallel with each other.** `sequence.groupOrder` (Vitest 3.2.0) makes the parallel project finish before the sequential one starts. Without it, the first sequential file can overlap a parallel file.
- **Do not set `fileParallelism: false` for the whole suite** to fix a few files. Every file then waits.

## Async tests in one file

`test.concurrent` runs the tests of a file together with `Promise.all`, up to `maxConcurrency` at a time. They stay in the file's one worker.

```ts
import { describe, test } from "vitest";

describe.concurrent("user API", () => {
  test("fetches the profile", async ({ expect }) => {
    expect((await fetchUser(1)).name).toBe("Alice");
  });

  test("fetches the posts", async ({ expect }) => {
    expect(await fetchPosts(1)).toHaveLength(3);
  });
});
```

- **It helps only tests that wait:** on the network, a timer or file I/O. Synchronous tests still run one after another.
- **Take `expect` from the test context** in a concurrent test, as above. Snapshots and assertions on the imported `expect` can be attributed to the wrong test.
- **`beforeEach` and `afterEach` run for each test and can overlap.** A hook that writes shared state is no longer safe.
- **Opt one test out** with `test("name", { concurrent: false }, fn)`.
- **Use it only for tests that share no mutable state.**

<!-- pluginfinity:only claude -->
As the `tdd-task` agent, do not add `.concurrent` to a test inside a TDD cycle. The test-edit hook records it as a `test_weakened` artifact. Propose it to the user as a separate change.
<!-- /pluginfinity:only -->
