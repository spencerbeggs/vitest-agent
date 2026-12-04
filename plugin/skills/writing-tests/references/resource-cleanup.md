# Resource cleanup

A test that opens something must close it, whether the test passes or fails. A spy left installed, a server left listening or a file left on disk makes a later test fail. That test's own code does not show the reason.

Pick the narrowest tool that fits:

| The resource | Use |
| --- | --- |
| A spy, a `vi.fn` or a `vi.doMock` needed for part of one test | `using` |
| Anything one test opens, on a runtime without `using` | `onTestFinished` |
| A resource several tests need: a server, a temp directory, a database | a fixture with `onCleanup` |
| The same reset in every test of a file | `afterEach`, or the `restoreMocks` config |

## `using`: cleanup when the block ends

`vi.spyOn`, `vi.fn` and `vi.doMock` return a disposable (Vitest 3.2.0). Declare it with `using` and Vitest restores it when the block exits.

```ts
import { expect, it, vi } from "vitest";

it("mocks fetch for the login call only", async () => {
  await preloadConfig(); // real fetch

  {
    using fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"ok":true}'));
    await login("alice", "secret");
    expect(fetchSpy).toHaveBeenCalledOnce();
  }

  await reportSuccess(); // real fetch again
});
```

- **`using` needs TypeScript 5.2 or later and a runtime with Explicit Resource Management.** Node.js 24 has it. Check the project's `engines` and `tsconfig.json` target first.
- **Only `using` can end a mock in the middle of a test.** `afterEach` and `onTestFinished` both run after the test ends.

## `onTestFinished`: cleanup beside the setup

```ts
import { expect, it, onTestFinished, vi } from "vitest";

it("logs the message", () => {
  const spy = vi.spyOn(console, "log").mockImplementation(() => {});
  onTestFinished(() => spy.mockRestore());

  debug("message");
  expect(spy).toHaveBeenCalled();
});
```

It runs after the test completes, on a pass and on a failure.

## A fixture: setup and cleanup shared by many tests

Extend `test` with a fixture when several tests need the same resource. The fixture is created only for a test that names it, and `onCleanup` runs when its scope ends.

```ts
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as baseTest } from "vitest";

export const test = baseTest.extend("tempDir", async ({}, { onCleanup }) => {
  const dir = await mkdtemp(join(tmpdir(), "suite-"));
  onCleanup(() => rm(dir, { recursive: true, force: true }));
  return dir;
});
```

```ts
import { test } from "./utils/test.js";

test("writes the report", async ({ tempDir }) => {
  await writeReport(tempDir);
});
```

- **Call `onCleanup` once in a fixture.** For two cleanups, write two fixtures and let one depend on the other.
- **Set `{ scope: "file" }` or `{ scope: "worker" }` for a resource that is expensive to create.** Pass it as the second argument to `.extend`. The default scope is one test.
- **The builder form `.extend(name, fn)` is the form the Vitest 5 guide recommends.** Read the project's installed version before you use it. Older versions take the object form `test.extend({ name: async ({}, use) => { ... } })`.

## Suite-wide resets

Set `restoreMocks: true` in the config only when most tests install spies. For a handful of spies, `using` or `onTestFinished` keeps the cleanup in the test that needs it.

`vi.stubEnv` and `vi.stubGlobal` are not undone by `restoreMocks`. Call `vi.unstubAllEnvs()` and `vi.unstubAllGlobals()` in the cleanup, or set `unstubEnvs` and `unstubGlobals` in the config.
