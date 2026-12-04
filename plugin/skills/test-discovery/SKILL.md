---
name: test-discovery
description: Use when creating, moving or naming a test file, fixture or snapshot, or when a test is not collected.
paths:
  - "**/__test__/**/*"
  - "**/__fixtures__/**/*"
  - "**/__snapshots__/**/*"
---

# Where tests live, and why one is not collected

A project's `include` globs in the Vitest config decide which files Vitest collects. Nothing in this plugin decides it. This page gives the layout to use when the project has no convention of its own. It also gives the steps to find out why a test did not run.

**Follow the project's own layout when it has one.** Read the `include` and `exclude` of each entry under `test.projects` before you create or move a test file.

## The recommended layout

Put tests in a `__test__/` directory next to `src/`. Coverage is calculated from `src/`.

```text
<package-root>/
├── src/                 source code
└── __test__/
    ├── *.test.ts        test files
    ├── fixtures/        static files the tests read
    ├── snapshots/       Vitest snapshot files
    └── utils/           shared helpers: mocks, extended expect, shared types
```

A project that follows it looks like this:

```ts
import { configDefaults } from "vitest/config";

{
  extends: true,
  test: {
    name: "my-package",
    include: ["packages/my-package/__test__/**/*.{test,spec}.{ts,tsx}"],
    exclude: [...configDefaults.exclude, "packages/my-package/__test__/{fixtures,snapshots,utils}/**"],
  },
}
```

- **Keep `fixtures/`, `snapshots/` and `utils/` directly under `__test__/`.** The `exclude` above names them there, so a test file inside one is not collected. A directory with the same name deeper down, such as `__test__/integration/utils/`, is an ordinary directory.
- **Spread `configDefaults.exclude` into a custom `exclude`.** A custom `exclude` replaces Vitest's default, which is what keeps `node_modules` out.
- **Exclude `fixtures/` and `snapshots/` from coverage, linting and typechecking.** Lint and typecheck `utils/`, but leave it out of coverage.
- **Prefer `__test__/fixtures/` to a `__fixtures__/` directory inside `src/`.** Scattered fixture directories are hard to find.

## Naming and tagging

A test's kind is a tag you write. No file name sets it.

| Kind | File name | Tag |
| --- | --- | --- |
| unit | `*.test.ts` | none |
| integration | `*.int.test.ts` | `@module-tag int` in the file's top comment |
| end-to-end | `*.e2e.test.ts` | `@module-tag e2e` in the file's top comment |

- **Tag a file when its tests need a different timeout or retry count, or when you want to run that kind alone.** The tag definitions in `test.tags` carry the timeout and the retry count. `AgentPlugin.TAGS` is a ready set of `unit`, `int` and `e2e`.
- **Tag every test that spawns a process `e2e`.** Without the tag it gets Vitest's 5 second timeout.
- **The suffix is a convention for readers.** Renaming a file to `*.e2e.test.ts` changes nothing until the tag is in its top comment.
- **Run one kind with a tag filter:** `vitest --tags-filter "e2e or int"`.
- **Ask the record which tests belong under `slow` or `flaky`.** The `tag_suggestions` MCP tool ranks them from recorded runs, with the durations and failures behind each. It also lists tests tagged `slow` that no longer are. It suggests only. You add the tag.

## When to add a project

Add a project when a set of tests needs its own environment, setup files, pool settings or `include` root. One project per workspace package is the usual split. Do not add a project only to separate unit tests from end-to-end tests: a tag does that.

## When a test is not collected

1. Run `vitest list <path-to-file>`. A file that a project collects is printed with its project name.
2. If nothing is printed, compare the path with each project's `include`. A relative glob resolves from the root config's directory.
3. Check each project's `exclude`. A file under an excluded helper directory is skipped.
4. Check the file name against the glob's suffix: `a.tests.ts` does not match `*.test.ts`.
5. Fix the path or the glob, then run `vitest list` again.

## The location note

<!-- pluginfinity:only claude -->
When you create a test file outside `src/` and `__test__/`, a hook adds a note that names the recommended location. The note is advice. It does not read the project's `include` globs, so a file it mentions may be collected. Run `vitest list` to check. Setting `VITEST_AGENT_TEST_LOCATION_HOOK=off` in the environment (`0` and `false` also work) turns the note off for a project with its own layout.
<!-- /pluginfinity:only -->
<!-- pluginfinity:only copilot -->
No hook checks where you create a test file. Run `vitest list` to check that a project collects a new file.
<!-- /pluginfinity:only -->
