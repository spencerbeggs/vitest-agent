---
"@vitest-agent/sdk": major
---

## Breaking Changes

### The `./dispatch` entry is removed

`@vitest-agent/sdk/dispatch` existed for the sidecar binary, which is retired. `dispatch`, `injectEnv`, `exitCodeForTag` and the `DispatchIo`, `DispatchResult` and `InjectEnvInput` types are gone with it.

### `buildEnvPrefix` and `rewriteBashCommand` are removed

The main entry no longer exports the two command-rewriting helpers. `isVitestInvocation` and `detectVitestScripts` stay.

- To put environment assignments in front of a Vitest command, segment the command with a shell parser first: the removed helpers matched only a command that started with Vitest, so `cd pkg && vitest run` went unmatched.

## Features

### `isVitestInvocation` matches a local bin run by name

`pnpm vitest`, `yarn vitest` and `bun vitest` now count as Vitest runs. `npm vitest` does not: npm has no such form.
