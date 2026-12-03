---
name: eject
description: Migrate a Vitest config off AgentPlugin.discover() to explicit projects and authored tags
disable-model-invocation: true
---

# Eject from `AgentPlugin.discover()`

`@vitest-agent/plugin` 7 removes automatic configuration: `AgentPlugin.discover()`,
`DiscoverStrategy`, the `discoverStrategy` option and the transform that tagged
each test file by its filename. A config that still calls them does not load.

This skill rewrites the project's Vitest config so it states its own projects
and tags. Work through the steps in order. The aim is the same tests, in the
same projects, with the same tags as before.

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

If the old plugin version is still installed, record what the config resolves
to before you change it, so step 6 has something to compare against:

```sh
npx vitest list --filesOnly --json=before-files.json
```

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
- Add `packages/pkg/src/**/*.{test,spec}.*` to `include` for a package that
  keeps tests beside its source.
- Add `setupFiles: ["packages/pkg/vitest.setup.ts"]` for a package that has
  that file. Discovery wired it for you.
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

Leave the other files untagged unless something filters on `unit`. Search the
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

## 6. Check that nothing was lost

```sh
npx vitest list --filesOnly --json=after-files.json
npx vitest list --tags-filter="e2e or int" --json=tagged.json
```

- Every file and project name in `before-files.json` is in `after-files.json`.
  With no "before" file, compare against the test files on disk instead.
- `tagged.json` lists exactly the files you tagged in step 4.
- The suite passes.

Delete the three JSON files afterwards.

## 7. Tell the user

Say which projects the config now lists, which files you tagged, and anything
you could not carry over. Point out that a new test file is collected only if
a project's `include` matches it, and gets a longer timeout only if it carries
a tag.
