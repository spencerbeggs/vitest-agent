# @vitest-agent/plugin

[![npm](https://img.shields.io/npm/v/@vitest-agent/plugin?label=npm&color=cb3837)](https://www.npmjs.com/package/@vitest-agent/plugin)
[![License: MIT](https://img.shields.io/badge/License-MIT-4caf50.svg)](https://opensource.org/licenses/MIT)
[![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178c6.svg)](https://www.typescriptlang.org/)

Vitest plugin that turns your test suite into a live data source for LLM coding agents. Handles persistence, failure classification, coverage policy enforcement and a configurable reporter chain — the CLI and MCP server ship as dependencies and are wired automatically.

## Features

- **`AgentPlugin`** — drop into `vitest.config.ts`; auto-detects human, agent and CI executors and adapts console output accordingly
- **Tag presets** — `AgentPlugin.TAGS` defines `unit`, `int` (one minute per test) and `e2e` (two minutes, retried in CI), ready to spread into `test.tags`; your config states its own projects, and a test carries a tag because its file says so
- **Coverage targets** — `coverageTargets` is a plain object of numbers. Coverage below a target is reported as its own verdict and never fails the run. For a hard gate, set Vitest's native `coverage.thresholds` as literal numbers; `COVERAGE_AUTOUPDATE` tolerance functions plug into its `autoUpdate`
- **Failure classification** — persists per-test errors, computes failure signatures, classifies tests as stable, new-failure, persistent, flaky or recovered across runs
- **Custom reporters** — pass any `VitestAgentReporterFactory` as the `reporter` option; the default wires `DefaultVitestAgentReporter` from `@vitest-agent/reporter`
- **`onRunEvent` tap** — optional read-only callback receiving every `RunEvent` in parallel with the renderer, safe to throw from

## Install

```bash
npm install --save-dev @vitest-agent/plugin
# or
pnpm add -D @vitest-agent/plugin
```

`@vitest-agent/cli` and `@vitest-agent/mcp` ship as regular dependencies of the plugin, so they install with it on every package manager.

## Quick start

```ts
import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    AgentPlugin({
      console: { human: "stream", agent: "agent" },
      coverageTargets: { lines: 80, functions: 80, branches: 75, statements: 80 },
    }),
  ],
  test: {
    tags: [...AgentPlugin.TAGS],
    coverage: { provider: "v8" },
  },
});
```

Coverage is an opt-in run: `vitest run` records the tests alone, and `vitest run --coverage` (or the `run_tests` MCP tool with `coverage: true`) collects and records coverage too. A coverage run reports two verdicts: the test result, and coverage against your targets. A missed target never fails the run.

Tag a test file by putting `@module-tag e2e` in a comment at its top, or a single test with `test("…", { tags: ["e2e"] }, …)`.

Upgrading from 6.x? `AgentPlugin.discover()` and `DiscoverStrategy` are gone. The agent plugin's `/vitest-agent:eject` skill rewrites a config to explicit projects and authored tags.

## Documentation

Full guide, configuration reference and the Claude Code plugin docs live at [vitest-agent.dev/guide](https://vitest-agent.dev/guide).

## License

[MIT](LICENSE)
