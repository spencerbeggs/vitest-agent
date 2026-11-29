---
"@vitest-agent/sdk": minor
"@vitest-agent/engine": minor
"@vitest-agent/mcp": minor
"@vitest-agent/plugin": patch
"@vitest-agent/ai-plugins": patch
---

## Features

- `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
- `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
- Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
- `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

## Bug Fixes

- The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
- The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.
