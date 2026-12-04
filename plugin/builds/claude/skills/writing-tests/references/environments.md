# Environments

A test environment decides which globals exist while a file runs. The default is `node`. Vitest also ships `jsdom`, `happy-dom` and `edge-runtime`. Each needs its package installed: `jsdom`, `happy-dom` or `@edge-runtime/vm`.

## Choose the narrowest scope

- **One file needs a DOM:** put a control comment at the top of that file.

  ```ts
  // @vitest-environment jsdom

  import { expect, test } from "vitest";

  test("has a window", () => {
    expect(typeof window).not.toBe("undefined");
  });
  ```

- **A whole group of files needs it:** give the group its own project with `environment` set. Leave the other projects on `node`, which starts faster.
- **Every file needs it:** set `test.environment` in the config.

Do not set a DOM environment for the whole suite because one file reads `document`.

- **`happy-dom` is faster than `jsdom` and implements fewer APIs.** Use the one the project already uses.
- **Browser Mode is not an environment.** Environments exist only for tests that run in Node.js. Tests that need a real browser go in a project configured for Browser Mode.
- **An `unknown extension .css` error from a dependency** means the import chain must be inlined. Add every package in the chain to `server.deps.inline`.

## A custom environment

Write one when the code under test needs globals that no built-in environment provides, and a setup file cannot provide them. Try a setup file first: `test.setupFiles` runs before each test file and is enough to define a few globals.

A custom environment is a package named `vitest-environment-<name>`, or a path to a file. Name it in `environment` or in the control comment. The file's default export has this shape:

```ts
import type { Environment } from "vitest/runtime";

export default <Environment>{
  name: "custom",
  viteEnvironment: "ssr",
  setup() {
    // install globals here
    return {
      teardown() {
        // remove them; runs after all tests that used this environment
      },
    };
  },
};
```

- **Set `viteEnvironment`** to `ssr`, `client` or a custom Vite environment name. It decides how Vite processes the files.
- **Undo in `teardown` everything `setup` installed.**
- **`setupVM` is needed only for the `vmThreads` and `vmForks` pools.**
- **Start from a built-in one when you extend it.** `builtinEnvironments` and `populateGlobal` are exported from `vitest/runtime`.
- **Check these names against the installed Vitest.** The `vitest/runtime` entry and `viteEnvironment` are the Vitest 5 spelling. Read the installed package's types before you write the file.
