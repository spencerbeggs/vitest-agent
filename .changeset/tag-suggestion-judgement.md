---
"@vitest-agent/sdk": minor
---

## Features

### Tag suggestions judged from a test's recorded results

`summarizeTestSeries` folds a test's recorded results into its median and longest duration, its passes, failures and retries. `suggestTags` judges a set of them:

- A test is slow when its median duration reaches `slowThresholdMs` over at least `minRuns` timed results.
- A slow-tagged test is no longer slow only when every recorded duration is below the threshold and its file no longer runs long as a whole.
- A test is flaky when a failure follows a pass, or a pass needed a retry.

```ts
import { suggestTags } from "@vitest-agent/sdk";

const { addSlow, addFlaky, removeSlow } = suggestTags(series, { slowThresholdMs: 2000 });
```

`RunDiagnostics` gains an optional `tagSuggestions` list, and `suggestedActionsFromRunDiagnostics` turns each entry into an `info` action. `tagSuggestionNotices` builds that list and leaves out any tag the project does not define.
