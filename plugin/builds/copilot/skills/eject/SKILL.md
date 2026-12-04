---
name: eject
description: Migrate a project from @vitest-agent/plugin 6 to 7, starting with a Vitest config that calls AgentPlugin.discover()
disable-model-invocation: true
---

# Eject from `AgentPlugin.discover()`

`@vitest-agent/plugin` 7 removes automatic configuration: `AgentPlugin.discover()`,
`DiscoverStrategy`, the `discoverStrategy` option and the transform that tagged
each test file by its filename. A config that still calls them does not load.

This skill rewrites the project's Vitest config so it states its own projects
and tags. Then it makes the other changes plugin 7 needs. Work through the steps
in order. The aim is the same tests, in the same projects, with the same tags as
before.

A project that never called `AgentPlugin.discover()` starts at step 3 and
skips step 5.

## Before you start

Read the installed version in `node_modules/@vitest-agent/plugin/package.json`.

- **Version 6:** the old config still loads. Record what it resolves to, then
  install version 7 after step 5. Use the project's own package manager for
  each command below.

  ```sh
  npx vitest list --filesOnly --json=before-files.json
  ```

- **Version 7:** the old config does not load, so nothing can be recorded. In
  step 7, compare against the test files on disk.

## 1. Read what the config does today

Read the root Vitest config and note each of these, because each becomes
something you write out:

| In the old config | What it did |
| --- | --- |
| `AgentPlugin.discover()` with no argument | One project per workspace package that has tests, and the `unit`, `int` and `e2e` tags |
| `.extend({ additionalTags })` | More tag definitions |
| `.extend({ classify })` or `classifyByFilename` / `classifyByDirectory` | Which files get which tag |
| `.extend({ buildProject })` | Changes to a project's config, or `null` to leave a package out |
| `discover({ configure: { "<name>": {...} } })` | `test` fields merged into one project |
| `.addProject({ name, path })` | A project for a folder that is not a workspace package |
| `AgentPlugin({ discoverStrategy })` | The same strategy, used to tag files. `false` meant no tagging |

## 2. Write the projects

Replace the `discover()` call with a `projects` array. The default strategy
gave each package this project, with paths anchored at the package:

```ts
{
  extends: true,
  test: {
    name: "@scope/pkg",                       // the package.json name
    environment: "node",
    include: ["packages/pkg/__test__/**/*.{test,spec}.{ts,tsx,js,jsx}"],
    exclude: [
      ...configDefaults.exclude,              // a custom exclude replaces Vitest's
      "packages/pkg/__test__/{fixtures,snapshots,utils}/**",
    ],
  },
}
```

- List only packages that have test files. Discovery skipped the rest.
- A repository with one package got one project, named for the root
  `package.json`. Its paths have no `packages/pkg/` prefix.
- Discovery also excluded `node_modules`, `.git` and `dist` at any depth under
  `src/` and `__test__/`. `configDefaults.exclude` covers the first two. Add
  `packages/pkg/{src,__test__}/**/dist/**` when a package has a nested `dist`.
- Add `packages/pkg/src/**/*.{test,spec}.*` to `include` for a package that
  keeps tests beside its source.
- Add `setupFiles: ["packages/pkg/vitest.setup.ts"]` for a package that has
  that file. Discovery wired the first of `vitest.setup.ts`, `.tsx`, `.js` and
  `.jsx` it found.
- Merge each `configure` entry and each `buildProject` change into the project
  it named. Leave out a package whose `buildProject` returned `null`.
- Write each `.addProject()` entry as one more project.

Many similar projects read better through a small local function in the config
that takes a name and a directory. Keep it in the config file: it is the
project's own convention now, and it can differ per package.

The config no longer needs to be an async function. Use a plain
`defineConfig({ ... })` unless something else in it awaits.

## 3. Write the tags

```ts
test: {
  projects,
  tags: [...AgentPlugin.TAGS, { name: "slow", timeout: 300_000 }],
}
```

`AgentPlugin.TAGS` holds the three definitions discovery registered: `unit`,
`int` (one minute per test) and `e2e` (two minutes, two retries in CI). Add
each `additionalTags` entry as a plain object beside them. `Tag.make(name,
options)` becomes `{ name, ...options }`; Vitest checks the name itself.

Remove `discoverStrategy` from the `AgentPlugin({ ... })` call and every import
of a removed name.

## 4. Put each tag in the file that carries it

Nothing tags a file by its name any more. A test has a tag because its file
says so. For a whole file, add a `@module-tag` line to a comment at the top:

```ts
/**
 * @module-tag e2e
 */
```

- Every `*.e2e.test.*` and `*.e2e.spec.*` file gets `@module-tag e2e`.
- Every `*.int.test.*` and `*.int.spec.*` file gets `@module-tag int`.
- Every file a custom `classify` tagged gets the tag it returned.
- **Tag these files before you run anything.** An untagged `e2e` file falls
  back to Vitest's five-second timeout and loses its retries.

Discovery tagged every other test file `unit`. Leave those files untagged
unless something filters on `unit`. Search the
scripts and CI workflows for `--tags-filter`: a filter such as `unit` matches
nothing once those files carry no tag. Either add `@module-tag unit` to them,
or change the filter to `"!int && !e2e"`.

A tag can now sit on one suite or one test, which a filename never allowed:
`describe("…", { tags: ["slow"] }, () => {})`. Use that where only part of a
file belongs to a category.

## 5. Replace what a custom `buildProject` did at run time

A strategy that chose files by an environment variable, such as a `slow` tier
left out of the default run, was working around tags being tied to filenames.
Prefer a tag and a filter now: tag those tests `slow`, and run
`vitest run --tags-filter "!slow"` in the fast script and
`--tags-filter slow` in the slow one. Keep the old `include` and `exclude`
logic in the config only if the user wants the behavior unchanged.

## 6. Make the other changes plugin 7 needs

Search the repository for each name below and apply the change beside it.

| Found | Change |
| --- | --- |
| `COVERAGE_LEVELS`, `COVERAGE_LEVELS_PER_FILE` | Write the numbers. Set `coverageTargets` to a plain object. Remove a `coverage.thresholds` that read from a level. |
| `coverage.enabled: true` | Remove it and keep the provider and excludes. Add `--coverage` to the scripts that need coverage. A plain run is now recorded without it. |
| `coverage.enabled: false` used to keep a run out of the database | Set `AgentPlugin({ persist: false })` or `VITEST_AGENT_PERSIST=0`. |
| `@vitest-agent/sidecar` in a manifest | Remove the dependency. Nothing replaces it. |
| `agent inject-env`, `agent sidecar-path` | Remove the call. The agent plugin's own hook does the work. |
| `@vitest-agent/sdk/dispatch`, `buildEnvPrefix`, `rewriteBashCommand` | Remove the import. These are gone. |

The old levels held these numbers:

| Level | Lines, functions, statements | Branches |
| --- | --- | --- |
| `none` | 0 | 0 |
| `basic` | 50 | 50 |
| `standard` | 70 | 65 |
| `strict` | 80 | 75 |
| `full` | 90 | 85 |

A level's `coverageTargets` half held the numbers of the next level up, and `full` held its own. A `COVERAGE_LEVELS_PER_FILE` level also set `perFile: true` in its thresholds.

**Ask the user whether coverage may fail a run.** In plugin 7 a missed target
is a separate verdict and never fails the run.

- To fail a CI job on coverage, add `vitest-agent coverage check` as a step
  after the coverage run.
- To keep a hard gate, write literal numbers in `coverage.thresholds`. Vitest
  then applies them to a filtered coverage run too.

## 7. Check that nothing was lost

```sh
npx vitest list --filesOnly --json=after-files.json
npx vitest list --tags-filter="e2e or int" --json=tagged.json
```

- Every file and project name in `before-files.json` is in `after-files.json`.
  With no "before" file, compare against the test files on disk instead.
- `tagged.json` lists exactly the files you tagged in step 4.
- The suite passes.

Delete the JSON files afterwards.

## 8. Tell the user

Say which projects the config now lists, which files you tagged, which step 6
changes you made, and anything you could not carry over. Point out that a new test file is collected only if
a project's `include` matches it, and gets a longer timeout only if it carries
a tag.
