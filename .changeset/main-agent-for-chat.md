---
"@vitest-agent/engine": minor
---

## Features

### `DataReader.getMainAgentForChat`

Returns the main agent registered for a host session id, with its conversation, as an `Option`. The reporter uses it to attribute a run whose environment names the session and not the agent.

```ts
const agent = yield* reader.getMainAgentForChat(chatId);
```
