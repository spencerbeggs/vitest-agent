---
"@vitest-agent/sdk": minor
---

## Features

* New `excerptFailureMessage` export picks the lines of a failure message worth showing in a summary: the first line, then the assertion (or the last line when none reads as one). Pass it a message free of ANSI escapes

```typescript
import { excerptFailureMessage } from "@vitest-agent/sdk";

const { lines, omitted } = excerptFailureMessage(message);
// lines: the trimmed lines to show
// omitted: how many non-blank lines were left out
```
