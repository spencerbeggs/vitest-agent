---
name: configure
description: View the resolved @vitest-agent/plugin configuration
disable-model-invocation: true
---

# Configure @vitest-agent/plugin

Display the project's resolved `@vitest-agent/plugin` configuration. This
command is read-only — it parses the Vitest config and renders what is
set; it never mutates the file. To change a setting, edit
`vitest.config.ts` directly.

## 1. Locate the Vitest config

Look for `vitest.config.ts`, `vitest.config.js`, or `vitest.config.mjs`
at the project root. If none exists, stop and point the user at
`/vitest-agent:setup`.

## 2. Parse the `AgentPlugin({ ... })` call

Read the `AgentPlugin()` call from the `plugins` array. Extract the eight
options: `console`, `coverageTargets`, `transport`, `report`, `persist`,
`reporter`, `onRunEvent` and `discoverStrategy`. Any option not present in
the call is at its default. The defaults and accepted values are in
[`AgentPlugin` options](references/configuration.md).

## 3. Parse `test.coverage`

Read Vitest's native `test.coverage` block. Extract `enabled`,
`provider`, `thresholds`, and `watermarks`.

## 4. Render the two tables

Render the eight-option table and the Vitest coverage block, for
example:

```text
## vitest-agent options (AgentPlugin({ ... }))

| Field            | Value                                                        |
| ---------------- | ------------------------------------------------------------ |
| console          | { human: "stream", agent: "agent", ci: "ci-annotations" }    |
| coverageTargets  | AgentPlugin.COVERAGE_LEVELS.standard.coverageTargets         |
| transport        | { kind: "local" } (default)                                  |
| report           | (default: on for agent and ci, off for human)                |
| persist          | true (default)                                               |
| reporter         | (default: the built-in reporter)                             |
| onRunEvent       | (default: none)                                              |
| discoverStrategy | (default: DefaultDiscoverStrategy)                           |

## Vitest coverage (test.coverage)

| Field      | Value                                           |
| ---------- | ----------------------------------------------- |
| enabled    | true                                            |
| provider   | "v8"                                            |
| thresholds | AgentPlugin.COVERAGE_LEVELS.standard.thresholds |
| watermarks | (default)                                       |
```

For any field left at its default, render `(default)` with a short note
of the default value rather than leaving the cell blank.

## 5. Detect the coverage preset

When `coverageTargets` and `thresholds` match one of the named presets
(`AgentPlugin.COVERAGE_LEVELS.{none|basic|standard|strict|full}`),
render the preset name. When they do not match a preset, render
`"custom"` and a per-metric breakdown of the actual values.

## 6. Point at the manual edit path

End by telling the user which file and line to edit for the
`AgentPlugin` options and for the Vitest coverage block. For what a field
accepts, read them the entry from
[`AgentPlugin` options](references/configuration.md). Do not modify the
config.
