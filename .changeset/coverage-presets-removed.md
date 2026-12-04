---
"@vitest-agent/plugin": major
---

## Breaking Changes

### The coverage level presets are removed

`AgentPlugin.COVERAGE_LEVELS`, `AgentPlugin.COVERAGE_LEVELS_PER_FILE`, their standalone exports and the `CoverageLevelPreset` type are gone. So are the `CoverageLevel`, `CoverageLevelName`, `CoverageInput`, `resolveCoverageInput` and `validateCoverageConfig` re-exports. Write the numbers:

```ts
export default defineConfig({
  plugins: [AgentPlugin({ coverageTargets: { lines: 80, functions: 80, branches: 75, statements: 80 } })],
  test: { coverage: { provider: "v8" } },
});
```

- Replace `COVERAGE_LEVELS.<level>.coverageTargets` with the numbers you want as targets. The old levels were `basic` 50 for every metric, `standard` 70 with branches 65, `strict` 80 with branches 75, and `full` 90 with branches 85. A level's `coverageTargets` half held the numbers of the next level up.
- Remove `coverage.thresholds: COVERAGE_LEVELS.<level>.thresholds` unless you want a run to fail on coverage. If you do, write the numbers there too. Vitest's `autoUpdate` can then raise them in your config file, which it could not do through a preset.
- `AgentPlugin.COVERAGE_AUTOUPDATE` stays.

### A target with no threshold raises no warning

The `TARGET_WITHOUT_THRESHOLD` warning is removed. `coverageTargets` with no `coverage.thresholds` is the recommended setup. A target set below a threshold you did configure is still an error.

## Features

### Coverage against targets is its own verdict

A run now reports two results: the tests, and coverage against `coverageTargets`. Coverage below a target never fails the run, so a run with passing tests exits 0 and says which targets it missed:

```text
Coverage targets: missed (lines 62.5% of 70%). 3 files are below target. This does not fail the run.
```

- A filtered run reports `Coverage targets: not evaluated (filtered run).`, because its totals cover only the files that ran.
- `Coverage: all metrics meet thresholds` now prints only when the config sets a native threshold.
