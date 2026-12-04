---
"@vitest-agent/sdk": major
---

## Breaking Changes

### The `CoverageLevel` module is removed

`CoverageLevel`, `CoverageLevelName`, `CoverageInput`, `resolveCoverageInput` and `validateCoverageConfig` are gone. They existed for the plugin's coverage level presets, which are removed: coverage targets are plain objects of numbers.

## Features

### `CoverageVerdict` judges coverage against targets

`coverageVerdict(report)` and `coverageVerdictOfState(state.coverage)` return a `CoverageVerdict`: `met`, `missed` with each metric below its target, or `not-evaluated` with the reason (`no-coverage`, `no-targets` or `scoped`). `formatCoverageVerdict` states it in one line, and `hasNativeThreshold` says whether the project also set a native gate. A custom reporter can use them to report coverage apart from the test result.

### The coverage event carries the targets

The `CoverageReady` run event and `RenderState.coverage` have three new optional fields, `targets`, `filesBelowTarget` and `gated`, so a renderer can judge coverage from the render state alone.
