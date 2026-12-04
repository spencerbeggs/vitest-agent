---
"@vitest-agent/sdk": minor
---

## Features

### Coverage judged against its recorded baseline

`coverageRegression` judges a coverage report against the baseline it carries, the highest totals its scope has recorded. It answers `held`, `regressed` with the metrics that fell, or `no-baseline`. A tolerance sets how far below the baseline a total may sit:

| Tolerance | A total passes when it reaches |
| :-- | :-- |
| `strict` | the baseline itself |
| `standard` (default) | the baseline rounded down to a whole percent |
| `lenient` | two points below that |

```ts
import { coverageRegression, formatCoverageRegression } from "@vitest-agent/sdk";

const judged = coverageRegression(report, "standard");
console.log(formatCoverageRegression(judged));
// Coverage baseline: regressed (lines 78.4% is below 80%).
```

`judgeCoverageRegression` and `coverageBaselineFloor` do the same from bare totals, and the `CoverageRegression`, `CoverageTolerance` and `RegressedCoverageMetric` schemas describe the result.
