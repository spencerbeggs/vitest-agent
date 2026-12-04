---
name: setup
description: Set up @vitest-agent/plugin in the current project
disable-model-invocation: true
---

# Setup @vitest-agent/plugin

Wire `@vitest-agent/plugin` into this project's Vitest configuration and
add it to the config. Work through the seven steps below in
order. The flow is deterministic — verify each prerequisite, then make a
small number of edits to one config file.

## 1. Verify Vitest 5.1 or newer

Read the project's `package.json` and any workspace-root `package.json`.
Find the installed `vitest` version. If `vitest` is missing, or the
version is below 5.1, stop and tell the user to install it first, e.g.
`pnpm add -D vitest@latest`. Do not continue until Vitest 5.1+ is
present — the plugin requires it.

## 2. Verify `@vitest-agent/plugin`

Look for `@vitest-agent/plugin` in `dependencies` or `devDependencies` of
the project `package.json`. If it is missing, install it as a dev
dependency with the project's package manager (npm / pnpm / yarn / bun —
detect from the lockfile or the `packageManager` field). The plugin's
MCP loader (`bin/start-mcp.sh`) requires the package to be present in
the user's `node_modules`.

## 3. Verify a coverage provider

Check for `@vitest/coverage-v8` or `@vitest/coverage-istanbul`. If
neither is installed, install `@vitest/coverage-v8` as a dev dependency
by default. The canonical config below sets `coverage.provider: "v8"`;
if the user already has the istanbul provider, keep their choice and
adjust the emitted `provider` value to match.

## 4. Detect the existing config shape

Look for `vitest.config.ts`, `vitest.config.js`, or `vitest.config.mjs`
at the project root. Keep what is there: its `projects`, `tags`, `include`
and `exclude` are the project's own and this skill does not rewrite them.
A config that calls `AgentPlugin.discover()` is from before version 7.
Stop and tell the user to run `/vitest-agent:eject` first.

## 5. Add the plugin to the config

Add the plugin, its tag definitions and the coverage settings. For a
project with no config yet, write this file:

```ts
import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    AgentPlugin({
      coverageTargets: { lines: 80, functions: 80, branches: 75, statements: 80 },
    }),
  ],
  test: {
    tags: [...AgentPlugin.TAGS],
    coverage: {
      provider: "v8",
    },
  },
});
```

Leave `coverage.enabled` unset. Coverage is an opt-in run: a plain run
records tests only, and `vitest run --coverage` or a `run_tests` call with
`coverage: true` collects coverage. Offer these scripts in `package.json`,
and leave out any name the project already defines:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:coverage": "vitest run --coverage",
    "ci:coverage": "CI=true vitest run --coverage"
  }
}
```

`AgentPlugin.TAGS` defines `unit`, `int` (one minute per test) and `e2e`
(two minutes, two retries in CI). Nothing applies a tag for the user. A
test carries one because its file says so: a `tags` option on the test or
suite, or a `@module-tag e2e` line in a comment at the top of the file. In an existing config, spread `AgentPlugin.TAGS` beside the tags
already there, and leave out any name the project already defines.

A monorepo needs a `projects` entry per package. Ask the user before
writing one. `/vitest-agent:eject` step 2 shows the shape.

`AgentPlugin` takes seven options: `console`, `coverageTargets`,
`transport`, `report`, `persist`, `reporter` and `onRunEvent`.
`coverageTargets` is the only one this skill ever
emits. Leave the other six at their defaults. The plugin wires its
built-in default reporter and the live view internally. Write
`coverageTargets` as a plain object of numbers. The values above are a
sensible start, and the user edits them to suit the project.

`coverageTargets` is the whole coverage setup. A coverage run reports
the test result and, apart from it, a coverage verdict against the
targets. A missed target never fails the run.

Do not add `test.coverage.thresholds` unless the user asks for a hard
gate. Native thresholds fail a full run that falls below them. When the
user wants one, write each threshold as a literal number, at or below
its target, so Vitest's `autoUpdate` can rewrite it. The
[`AgentPlugin` options](${CLAUDE_PLUGIN_ROOT}/skills/configure/references/configuration.md)
page shows the shape.

## 6. Migrate removed options when upgrading

If the existing config uses any removed option or helper, replace or
strip it, and surface the change in the final summary. The source file is
git-tracked, so write the rewrite directly rather than prompting for a
diff preview. Removed options and their migration
targets:

- `reporter: eventSourcedReporter` and `createLiveInk` (and their
  `@vitest-agent/ui` imports) — gone; neither symbol exists. The plugin
  injects `DefaultVitestAgentReporter` from `@vitest-agent/reporter`,
  which owns the live view: drop the option and set
  `console.human: "stream"` if the live view is wanted. A custom
  reporter is a `VitestAgentReporterFactory` from the same package.
- `onRunEvent: live.event` — drop it with `createLiveInk`; the option
  itself still exists as a plain `RunEvent` tap.
- `coverageThresholds` at the `AgentPlugin` level — gone. Keep its
  numbers as `coverageTargets`, or as Vitest's native
  `test.coverage.thresholds` when the user wants a hard gate.
- `AgentPlugin.COVERAGE_LEVELS` and `AgentPlugin.COVERAGE_LEVELS_PER_FILE`
  (and the standalone `COVERAGE_LEVELS` / `COVERAGE_LEVELS_PER_FILE`
  imports) — removed in 7.0. Replace each reference with the plain
  numbers it stood for, from the table below. A `_PER_FILE` level's
  `thresholds` also set `perFile: true`. Write the
  `thresholds` numbers only when the user wants the hard gate. Otherwise
  drop the `thresholds` reference.
- `autoUpdate` — replaced by Vitest's native
  `test.coverage.thresholds.autoUpdate`, or the
  `AgentPlugin.COVERAGE_AUTOUPDATE` functions.
- `consoleMode`, `consoleOutput`, `detail` — superseded by the single
  `console` field.
- `format`, `mcp`, `coverageConsoleLimit`, `omitPassingTests`,
  `githubActions`, `githubSummary`, `githubSummaryFile`, `projectFilter`,
  the nested `reporterOptions` wrapper, `cacheDir`, `logLevel`, and
  `logFile` — all removed in 2.0. Drop them; none has a replacement on
  the `AgentPlugin` options surface.

The removed levels as numbers, in the order lines, functions, branches,
statements:

| Level | `coverageTargets` | `thresholds` |
| --- | --- | --- |
| `none` | 50, 50, 50, 50 | 0, 0, 0, 0 |
| `basic` | 70, 70, 65, 70 | 50, 50, 50, 50 |
| `standard` | 80, 80, 75, 80 | 70, 70, 65, 70 |
| `strict` | 90, 90, 85, 90 | 80, 80, 75, 80 |
| `full` | 90, 90, 85, 90 | 90, 90, 85, 90 |

## 7. Confirm to the user

Print a short summary of what changed (config written or rewritten,
dependencies installed, removed options replaced). Suggest running an
initial test to populate the database — `run_tests({ project: "<name>" })` via
the MCP server (a full suite needs a `timeout` sized for it; the default
is 120 s), or the project's test script. Point the user at `/vitest-agent:configure`
for the read-only view of the resolved settings.
