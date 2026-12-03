---
"@vitest-agent/plugin": major
---

## Breaking Changes

### Automatic configuration is removed

`AgentPlugin.discover()` and everything behind it are gone, along with the Vite transform that tagged each test file by its filename suffix. A Vitest config that still calls them no longer loads. Write `test.projects` and `test.tags` yourself.

Removed from the public API:

* `AgentPlugin.discover()`, `DiscoverBuilder`, `DiscoverResult`, `AddProjectInput`
* `discoverProjects`, `applyProjectOverrides`, `DiscoverProjectsOptions`, `DiscoverProjectsResult`, `ProjectConfigureMap`, `ProjectTestOverrides`
* `DiscoverStrategy`, `DefaultDiscoverStrategy` and their option and input types
* `classifyByDirectory`, `classifyByFilename`, `combineClassifiers`, `findTestFiles`
* `Tag`, `TagOptions`, `InjectTagsResult`
* the `WalkerSyncOps` type re-export
* the `discoverStrategy` option of `AgentPlugin()`

### Tests are no longer tagged by filename

A test carries a tag only because its file says so: `@module-tag e2e` in a comment at the top of the file, or a `tags` option on a test or suite. An untagged `*.e2e.test.ts` now gets Vitest's default 5 s timeout and no retries.

**Migration:** write the projects and tags into your config, then tag each file that relied on its suffix. The agent plugin's `/vitest-agent:eject` skill does the rewrite for you.

```ts
import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [AgentPlugin()],
	test: {
		tags: [...AgentPlugin.TAGS],
	},
});
```

## Features

### `AgentPlugin.TAGS`

`AgentPlugin.TAGS` (also the named export `TAGS`) holds the definitions for the three usual kinds of test: `unit`, `int` (60 s timeout) and `e2e` (120 s timeout, 2 retries in CI). Spread it into `test.tags` beside your own tags.

## Dependencies

| Dependency | Type | Action | From | To |
| :--------- | :--- | :----- | :--- | :-- |
| magic-string | dependency | removed | ^1.4.5 | — |
| @effected/workspaces | dependency | removed | catalog:effected:exact | — |
| @effected/workspaces | devDependency | added | — | catalog:effected |
