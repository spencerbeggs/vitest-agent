# `AgentPlugin` options

`AgentPlugin` takes seven options. All are optional, and most projects set only `coverageTargets`.

```typescript
import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    AgentPlugin({
      // Which output each executor sees. The plugin detects the executor.
      console: { human: "stream", agent: "agent", ci: "passthrough" },
      // Aspirational coverage goals. Enforced minimums go in test.coverage.thresholds.
      coverageTargets: AgentPlugin.COVERAGE_LEVELS.standard.coverageTargets,
    }),
  ],
  test: {
    coverage: {
      provider: "v8",
      thresholds: AgentPlugin.COVERAGE_LEVELS.standard.thresholds,
    },
  },
});
```

## The options

| Option | Default | What it does |
| ------ | ------- | ------------ |
| `console` | `{ human: "passthrough", agent: "agent", ci: "passthrough" }` | The console output for each executor |
| `coverageTargets` | none | Aspirational coverage goals. Reported, never enforced |
| `transport` | `{ kind: "local" }` | Where runs are stored. `local` is the only kind |
| `report` | on for `agent` and `ci`, off for `human` | Report files under `.vitest/<scope>/`. `false` turns them off, and `{ scope: "<name>" }` renames the directory, which defaults to `vitest-agent` |
| `persist` | `true` | Whether a run is recorded in the SQLite database |
| `reporter` | the built-in default reporter | A `VitestAgentReporterFactory` that replaces or adds to the rendering |
| `onRunEvent` | none | A callback that receives every `RunEvent` as the run progresses, in every console mode |

### `console`

Each executor accepts its own set of modes:

| Executor | Modes | Default |
| --- | --- | --- |
| `human` | `passthrough`, `silent`, `stream`, `agent` | `passthrough` |
| `agent` | `passthrough`, `silent`, `agent` | `agent` |
| `ci` | `passthrough`, `silent`, `ci-annotations` | `passthrough` |

- `passthrough`: the plugin prints nothing, and Vitest's own reporters render.
- `silent`: Vitest's reporters are removed and the plugin prints nothing.
- `agent`: one Markdown-flavored final report, written for few tokens.
- `stream`: a live, colored view that owns stdout for the run. `human` only.
- `ci-annotations`: GitHub Actions `::error::` annotations. `ci` only, and opt-in.

Every mode still records the run. The `VITEST_AGENT_CONSOLE` environment variable overrides the mode for one run.

### Coverage is an opt-in run

Leave `coverage.enabled` unset. The config holds the provider, the excludes and the targets, and each run decides whether to collect coverage:

- `vitest run` records the tests and no coverage. It is faster to run and to save.
- `vitest run --coverage` collects coverage, checks `coverage.thresholds` and records the coverage.
- The `run_tests` MCP tool collects coverage only when called with `coverage: true`. It does not inherit `coverage.enabled` from the config.

The script convention is `test` without coverage, and `test:coverage` and `ci:coverage` with `--coverage`.

### `coverageTargets` and thresholds

Coverage is configured in two places:

- **Enforced minimums** go in Vitest's own `test.coverage.thresholds`. A run below them fails.
- **Aspirational goals** go in `AgentPlugin({ coverageTargets })`. They are reported and never fail a run.

`coverageTargets` has the shape of Vitest's thresholds:

- a positive percentage for `lines`, `functions`, `branches` or `statements`
- `100: true`, meaning 100% for every metric. `true` is valid at the key `"100"` only
- a glob pattern mapped to its own metrics, which may also set `perFile`

A top-level `perFile` is not allowed in `coverageTargets`. Set it on `coverage.thresholds.perFile`.

Presets give both halves from one name, so they stay consistent:

- `AgentPlugin.COVERAGE_LEVELS.<level>` returns `{ thresholds, coverageTargets }`. The levels are `none`, `basic`, `standard`, `strict` and `full`.
- `AgentPlugin.COVERAGE_LEVELS_PER_FILE.<level>` is the same with per-file thresholds.
- `AgentPlugin.COVERAGE_AUTOUPDATE.standard`, `.strict` and `.lenient` are functions for Vitest's `coverage.thresholds.autoUpdate`.

The plugin warns when a `coverageTargets` metric has no matching `coverage.thresholds` floor.

### `persist`

`persist: false` skips every database write for a run. The run still renders, still emits every `RunEvent`, and Vitest still enforces thresholds. Without stored history, no test is classified (`stable`, `new-failure`, `persistent`, `flaky`, `recovered`), and coverage has no baseline delta or trend.

- It is never automatic. `CI=true` does not turn persistence off.
- `VITEST_AGENT_PERSIST` overrides the option in either direction: `0`, `false` or `off` disables, and `1`, `true` or `on` enables.
- It is the only switch. A run without coverage is still recorded.

## Options that no longer exist

`format`, `reporterOptions`, `coverageThresholds`, `autoUpdate` and `coverageConsoleLimit` were removed. `/vitest-agent:setup` lists each removed option and where its setting moved.

## Checking the current configuration

The `configure` MCP tool returns the settings stored in the database. They are captured on each test run.

## Common configurations

A quiet agent report, with strict thresholds enforced by Vitest:

```typescript
export default defineConfig({
  plugins: [AgentPlugin({ coverageTargets: AgentPlugin.COVERAGE_LEVELS.strict.coverageTargets })],
  test: { coverage: { thresholds: AgentPlugin.COVERAGE_LEVELS.strict.thresholds } },
});
```

A throwaway CI job that records nothing:

```typescript
AgentPlugin({ persist: false })
```

## Live view for humans

`console.human: "stream"` turns on the default reporter's live view. It
is owned by `DefaultVitestAgentReporter` in `@vitest-agent/reporter`
(the kit's `CliUi.live`, started once per run, closed at Vitest's
close); nothing needs importing, and `@vitest-agent/ui` has no live
mount of its own. Every Ink export lives under `@vitest-agent/ui/ink`
and is loaded lazily by the reporter, never by user config.

```typescript
AgentPlugin({
  console: { human: "stream", agent: "agent" },
})
```

## Custom reporter

A custom reporter is a `VitestAgentReporterFactory`: the plugin calls it
once per run with a resolved `ReporterKit` and routes every
`RenderedOutput` it returns by `target`. `@vitest-agent/reporter` ships
the contract types, the dispatch helpers (`buildDispatchInputs`,
`renderAgentStringForReport`, `renderHumanStringForReport`) and `DefaultVitestAgentReporter` as the
worked reference, so one import covers it:

```typescript
import { AgentPlugin } from "@vitest-agent/plugin";
import {
  DefaultVitestAgentReporter,
  renderAgentStringForReport,
  type ReporterKit,
  type VitestAgentReporterFactory,
} from "@vitest-agent/reporter";

// One dispatched block per project, on stdout, only in "agent" mode.
// `render` receives the run-end kit; the factory's kit is resolved at
// run start, before failures are known.
const perProject: VitestAgentReporterFactory = (_kit: ReporterKit) => ({
  render: (input, renderKit) =>
    renderKit.config.consoleMode === "agent"
      ? input.reports.map((report) => ({
          target: "stdout" as const,
          contentType: "text/plain",
          content: renderAgentStringForReport(report),
        }))
      : [],
});

AgentPlugin({
  console: { human: "stream", agent: "agent" },
  // Keep the default output and add the custom one: a factory may return
  // several reporters; the plugin concatenates their outputs.
  reporter: (kit) => [DefaultVitestAgentReporter(kit), perProject(kit)].flat(),
})
```

A no-op reporter (persistence only, no console output) is
`reporter: () => ({ render: () => [] })`.

## Inline projects (monorepo configs)

Under Vitest 5, an inline project object in `test.projects` inherits the
root config — including its `plugins` array — by default. `AgentPlugin`
therefore reaches an inline project automatically; set `extends: false`
on a project to opt it out, which also drops `AgentPlugin` from that
project since inheritance is how the plugin gets there.
