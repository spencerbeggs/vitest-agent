# @vitest-agent/ai-plugins

## 4.1.15

### Bug Fixes

- Hooks now find the `vitest-agent` CLI from a subdirectory of the project, so turns, test runs and TDD artifacts are still recorded when the session or a subagent has changed directory
- A test that the `tdd-task` agent writes or changes through the shell now counts as its own, so a red or green run of it is accepted as phase evidence
- A Vitest or bats run that fails in the `tdd-task` agent's shell is now recorded as a failed run. Claude Code reports a failed command on a separate hook event, which the plugin did not listen to
- A test run whose exit code is hidden in the `tdd-task` agent's shell, such as `vitest run | tail`, is now recorded as failed when it failed, and a run moved to the background is no longer recorded as passing [#897][#897]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 4.1.14

### Maintenance

- The Claude Code build's `attribute-run` hook is rebundled against the @effected kit 0.33.0. Which commands it attributes is unchanged. [#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 4.1.13

### Bug Fixes

- A Vitest run written after a named-descriptor redirection, such as `{fd}</dev/null vitest run`, is now attributed to the subagent that started it. The hook's command parser (`@effected/shell` 0.7.0) reads `{fd}<file` as a redirection, where it used to take it for the command's name. [#883][#883]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#883]: https://github.com/spencerbeggs/vitest-agent/pull/883

## 4.1.12

### Maintenance

- The Claude Code build's `attribute-run` hook is rebundled against the @effected kit 0.32.2 and Effect 4.2.2. Which commands it attributes is unchanged. [#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

## 4.1.11

### Bug Fixes

- The `UserPromptSubmit` hook no longer times out after 5 seconds on a busy machine. It started the `vitest-agent` CLI twice for every prompt. The prompt is now recorded in the background, and the CLI runs in the foreground only for a prompt that asks about a failing test. [#876][#876]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#876]: https://github.com/spencerbeggs/vitest-agent/pull/876

## 4.1.10

### Maintenance

- The Claude Code build's `attribute-run` hook is rebundled against the @effected kit 0.31.4 and reads only the `scripts` field of the project's `package.json`, with a size limit. Which commands it attributes is unchanged. [#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 4.1.9

### Maintenance

- The Claude Code build's `attribute-run` PreToolUse hook is rebundled against the @effected kit 0.31.3 patch releases it inlines. The hook's behavior is unchanged. [#871][#871]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#871]: https://github.com/spencerbeggs/vitest-agent/pull/871

## 4.1.8

### Maintenance

- Rebuild the Claude Code plugin's PreToolUse Bash hook on the effected kit 0.31.2 release, so the hook bundle ships the kit's current packages. The hook behaves the same. [#868][#868]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#868]: https://github.com/spencerbeggs/vitest-agent/pull/868

## 4.1.7

### Maintenance

- Rebuild the Claude Code plugin's PreToolUse Bash hook on the effected kit 0.30.0 release, so the hook bundle ships the kit's current packages. The hook behaves the same. [#866][#866]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#866]: https://github.com/spencerbeggs/vitest-agent/pull/866

## 4.1.6

### Maintenance

- Rebuild the Claude Code plugin's PreToolUse Bash hook on the effected kit 0.29.14 release, so the hook bundle ships the kit's current packages. The hook behaves the same. [#864][#864]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#864]: https://github.com/spencerbeggs/vitest-agent/pull/864

## 4.1.5

### Maintenance

- Rebuild the Claude Code plugin's PreToolUse Bash hook on the effected kit 0.29.10 release, so the hook bundle ships the kit's current command runner. [#856][#856]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#856]: https://github.com/spencerbeggs/vitest-agent/pull/856

## 4.1.4

### Build System

- Rebuilt the Claude Code `attribute-run` PreToolUse hook on the installed `@pluginfinity/hooks` 0.8.5; the committed bundle still carried 0.8.4. The hook behaves the same.
- Rebuilt it again on the effected kit 0.29.9 patch release, which the hook bundle inlines. The hook behaves the same. [#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 4.1.3

### Maintenance

#### The Claude Code attribution hook is rebuilt on the current kit

- The bundled PreToolUse hook `hooks/pre-tool-use/attribute-run.mjs` is rebuilt with the current `@effected` kit release and Effect 4.2.1. The hook behaves the same. [#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 4.1.2

### Maintenance

#### The Claude Code attribution hook is rebuilt on the current kit

- The bundled PreToolUse hook `hooks/pre-tool-use/attribute-run.mjs` is rebuilt with the current `@effected` kit release. The hook behaves the same. [#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 4.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @pluginfinity/hooks | devDependency | updated | ^0.7.4 | ^0.8.0 |
| pluginfinity | devDependency | updated | ^0.7.4 | ^0.8.0 |

### Maintenance

#### The Claude Code attribution hook is rebuilt on the current kit

- The bundled PreToolUse hook `hooks/pre-tool-use/attribute-run.mjs` is rebuilt with pluginfinity 0.8.0 and the current `@effected` kit release. The hook behaves the same. The kit code it bundles now masks credentials in git config keys and uses the kit's new `effected.<package>.*` span names. [#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 4.1.0

### Features

#### A bundled hook attributes shell test runs

- The Bash hook that marked a Vitest run with the agent that started it is now a bundled Node hook. It no longer calls the `vitest-agent` CLI or a native sidecar binary.

- A run started by the `tdd-task` agent from the shell is attributed to that agent, with the main agent as its parent.

- The hook ships to Claude Code only. A GitHub Copilot session registers no agent yet, so it has no ids to put in front of a command.

- A run that is not the first command is found: `cd packages/a && pnpm vitest run` is attributed.

- The hook needs `node` on `PATH`. Without it the run is still recorded, attributed to the session's main agent.

* The skills and the session context now treat coverage as an opt-in run. They tell agents to pass `coverage: true` to `run_tests` in place of a shell `--coverage` run.
* The `setup` and `configure` skills leave `coverage.enabled` unset in the config they write, and suggest `test`, `test:coverage` and `ci:coverage` scripts.
* The `tdd-cycle` skill runs coverage once, when a goal's last behavior is green, and never inside a cycle. [#819][#819]

- New user-invoked `/vitest-agent:eject` skill, on both Claude Code and GitHub Copilot, that migrates a Vitest config off `AgentPlugin.discover()` to explicit projects and authored tags
- The skill then makes the other changes plugin 7 needs: coverage level presets become numbers, coverage becomes an opt-in run, and the sidecar dependency and its commands are removed

#### A shell Vitest run is no longer steered toward `run_tests`

- The session-start context, the note after a failed run and the `operating-vitest-agent` skill no longer tell an agent to run tests with `run_tests` and keep the shell for exceptions. They now say that a shell `vitest` run and `run_tests` are both recorded and attributed to the session, and that `run_tests` adds the structured result.

- Inside the `tdd-task` agent nothing changes. The denies on `--update`, `--bail`, `-t`, `--last-failed` and `--reporter=silent` stay, and so does the reminder to prefer `run_tests` there, because phase evidence from a shell run is the exit code of the whole command. [#827][#827]

#### The skills teach coverage targets alone

- The `setup` and `configure` skills now write `coverageTargets` as a plain object of numbers and add no native thresholds unless the user asks for a hard gate. `setup` lists the removed coverage level presets with the numbers each one held.

- `operating-vitest-agent` explains the two verdicts `run_tests` returns: the tests, and coverage against targets. A missed target is a signal and never a failed run. [#821][#821]

#### The agent plugin knows the `tag_suggestions` tool

- The tool runs without a permission prompt, as the other read-only tools do. The `test-discovery` skill points to it for deciding which tests belong under `slow` or `flaky`. [#828][#828]

#### A `test-engineer` agent for testing work that is not test-first

- The plugin has a second agent, `vitest-agent:test-engineer`, beside `tdd-task`. The main agent dispatches it for:

- Reviewing a suite or a set of tests, which reports findings and changes nothing

- Adding tests to code that already exists

- Diagnosing and fixing a failing or flaky test

- Raising coverage toward the targets

- Restructuring test configuration, which it proposes and makes only with the user's agreement

- It has no phase gates and opens no TDD task. A feature, a bug fix or a behavior change goes back to the main agent for the `tdd` skill. It reports every test it weakened: a skip, a looser assertion or an updated snapshot.

- It preloads the `operating-vitest-agent` and `writing-tests` skills, and its tools are the file tools, the shell and the MCP server's read and run tools. The session-start context tells the main agent when to use each agent.

- Its Vitest runs are attributed to it: the SubagentStart and SubagentStop hooks now register and end both agents. The `tdd-task` guards and artifact recorders stay silent for it.

- It ships on Claude Code only, as `tdd-task` does. [#832][#832]

#### A `writing-tests` skill for the Vitest features agents skip

- The skill loads when an agent writes or reviews a test and meets one of six situations. Each has a reference page that says when to use the feature and when not to:

- Assertion helpers: `vi.defineHelper` for repeated `expect` groups, and when to write a matcher instead

- Resource cleanup: `using`, `onTestFinished` and fixtures with `onCleanup`

- Conditional mocking: `vi.when` for a mock whose result depends on its arguments

- Isolation: finding an order dependency, and when `isolate: false` is safe

- Parallelism: file parallelism against `test.concurrent`, and a sequential project for files that share a resource

- Environments: the narrowest scope for a DOM, and when a custom environment is needed

- It ships on Claude Code and GitHub Copilot. The `tdd-cycle` skill points the `tdd-task` agent at it. [#832][#832]

### Bug Fixes

- The test-location hook no longer denies a new test file outside `src/` and `__test__/`. It adds a note that names the recommended location and says to confirm with `vitest list` that a project collects the file. Before, a project whose own `include` globs collect another directory had valid test files denied.
- The hook now runs only when a new test file is created. It no longer adds a note on every read or edit of an existing test file.

### Documentation

- The `setup` skill writes a plain `defineConfig` with `AgentPlugin.TAGS` and no longer emits `AgentPlugin.discover()`
- The `configure` skill no longer lists `discoverStrategy` [#814][#814]

* The `test-discovery` skill is rewritten as suggested practice: the recommended layout, when to tag a file, when to add a project, and how to find out why a test was not collected [#818][#818]

#### The operating skill explains stale coverage and the coverage check

- The `operating-vitest-agent` skill tells agents to read `freshness` before acting on stored coverage and to run coverage again when it is `stale`. Its coverage page also covers the `baseline` judgement and `vitest-agent coverage check` as a CI step. [#826][#826]

#### The operating skill explains coverage per scope

- The `operating-vitest-agent` skill says which runs save coverage, how to read a slice's coverage back with `scope`, and that native thresholds apply to a filtered coverage run. [#823][#823]

#### The operating skill explains run scope

- The `operating-vitest-agent` skill's page on running tests says what `scope.key` and `scope.repeatable` mean in a `run_tests` result, and how to read one scope's history. [#822][#822]

### Maintenance

- The `VITEST_AGENT_SIDECAR_BIN` session value is gone, and SessionStart no longer resolves a sidecar binary. [#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#814]: https://github.com/spencerbeggs/vitest-agent/pull/814

[#818]: https://github.com/spencerbeggs/vitest-agent/pull/818

[#819]: https://github.com/spencerbeggs/vitest-agent/pull/819

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#822]: https://github.com/spencerbeggs/vitest-agent/pull/822

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#827]: https://github.com/spencerbeggs/vitest-agent/pull/827

[#828]: https://github.com/spencerbeggs/vitest-agent/pull/828

[#832]: https://github.com/spencerbeggs/vitest-agent/pull/832

## 4.0.1

### Bug Fixes

- The stale MCP server warning (issue #461) now fires only when the install the running server loaded has moved, not on every lockfile change. Before, a lockfile rewrite that moved nothing the server holds still warned. A config-dependency bump or a `git checkout` before any install are two examples.

- The MCP launcher records what the server will load just before it starts it. The record lists `@vitest-agent/plugin`, `@vitest-agent/mcp`, `@vitest-agent/engine`, `vitest` and `vite`, each with its version, its real path and, for a workspace-linked package, its dependency links.

- After an install-like command and on each prompt, the check resolves the same packages again. It warns once when one of them has a new version or a new path, has repointed dependencies, or is gone. The warning names the package and its versions, and tells the agent both symptoms: `reason: "stale-install"`, and every file failing with "Worker forks emitted error".

- A server restart through `/mcp` or `/reload-plugins` now clears the warning by itself. Before, only a new session reset it.

- The hook moved from `hooks/lockfile/check.sh` to `hooks/install-drift/check.sh`. On GitHub Copilot the launcher cannot learn the project, so the check stays silent there.

## 4.0.0

### Breaking Changes

- The skill set shrinks from 18 to 7, and the removed skills no longer exist under their old names. Anything that invokes one by name (for example `/vitest-agent:commit-cycle`) stops resolving.

| Removed skill | Where it went |
| :-- | :-- |
| `commit-cycle`, `decompose-goal-into-behaviors`, `derive-test-name-from-behavior`, `derive-test-shape-from-name`, `interpret-test-failure`, `record-hypothesis-before-fix`, `revert-on-extended-red`, `run-and-classify`, `verify-test-quality` | One `tdd-cycle` skill (with reference pages), preloaded into the `tdd-task` agent |
| `debugging`, `coverage-improvement` | Reference pages of `operating-vitest-agent` |
| `configuration` | Reference page of `configure` |

- Migration: stop invoking the removed names. Start a TDD cycle with the `tdd` skill, which is now only the main-agent dispatch skill. The main agent passes just the goal, and the SubagentStart hook hands the `tdd-task` subagent its `chatId` and `runId`.

- The `tdd-task` agent and the `tdd` and `tdd-cycle` skills no longer ship to GitHub Copilot until its hook payload is measured. Copilot's session-start context also no longer points at MCP tools that cannot see the project.

### Bug Fixes

- A non-test Bash command that merely contains "vitest" or "jest" no longer records a passing-run artifact
- The TDD Bash guard no longer denies unrelated commands such as `git push -u` or `sort -u`, and it gives a specific reason for each rule it applies
- The config guard now covers `MultiEdit`
- The configuration reference and the `configure` example now match the real options
- Skill examples use `tddTaskId`
- Removed the false claim that a Bash Vitest run bypasses persistence
- Session-start context is shorter and less forceful, and failing-run guidance is sent once per session

### Performance

- On Claude Code, the four Bash hooks that only act on test, git and package-manager commands now carry `if` rules, so an unrelated Bash call starts five of the plugin's hooks instead of nine

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| pluginfinity | devDependency | updated | ^0.4.1 | ^0.5.0 |

## 3.3.3

### Features

- `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
- `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
- Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
- `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

### Bug Fixes

- The `interpret-test-failure` skill no longer teaches a `test_history` call with a `subProject` key the server rejects. It now narrows history to one test with `testName` or `modulePath`, instead of searching a whole-project dump.
- The `run-and-classify` skill no longer claims an unknown `run_tests` key is silently dropped. Unknown keys are rejected with the accepted params named.
- The SessionStart context and the `debugging` and `setup` skills no longer suggest an unscoped `run_tests({})`, which outruns the 120 s default `timeout` on a large repo. They scope to one project and name the `timeout` knob for a full suite.
- The `operating-vitest-agent` skill and the `tdd-task` agent now say that every checkout of a repo shares one database, that `run_tests` in a git worktree needs `projectRoot`, and that `test_history` should be narrowed with `testName` or `modulePath`.
- The triage brief's `test_history` line now tells agents to pass `testName` or `modulePath`.

* The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
* The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.

## 3.3.2

### Maintenance

- Rebuilds the Claude Code and Copilot plugins on pluginfinity 0.4.0. The bundled hook library now knows the current Claude Code event set: it skips a `systemMessage` on the events that discard one, and it does not fail closed on `TaskCompleted` or `TeammateIdle`. The Claude Code `hooks.json` also carries the plugin description. The hooks behave the same.

## 3.3.1

### Documentation

- The `operating-vitest-agent` skill's `run_tests` reference documents the new `lastFailed` input, its `no-match` behavior, and the `cache: false` caveat.

## 3.3.0

### Features

- New `ci-caching` skill: how to keep Vitest 5's fs module cache warm in GitHub Actions. It covers moving the cache out of `node_modules` with `VITEST_FS_MODULE_CACHE_PATH`, a rotating `actions/cache` key (a per-run key restored by an OS-plus-lockfile prefix) so the entry keeps learning instead of freezing at its first save, a size cap, restoring but never saving on untrusted fork runs, and measuring cold against warm. It also explains how vitest-agent's tag cache-key generator keeps restored entries correct, and how the same pattern applies to other caches that grow.

### Bug Fixes

- The tdd-task Bash guard also denies a bare trailing `--bail` (accepted by Vitest 5.1 as `--bail=1`) and the `--last-failed` / `--lastFailed` and `--since-last-run` / `--sinceLastRun` rerun flags, which would let an agent mistake a narrowed run for the whole suite.

### Documentation

- The `setup` skill now requires Vitest 5.1 or newer before configuring the plugin, matching the raised peer range of `@vitest-agent/plugin`.

## 3.2.0

### Features

- The `run_tests` hook forwards the invoking agent's working directory as `_callerCwd`, so the MCP server can refuse a call from the wrong worktree (#275). It does so only when the project's `@vitest-agent/mcp` is 5.5.0 or later, which SessionStart resolves and records as `VITEST_AGENT_MCP_VERSION`; an older server would reject the extra key.

* The MCP loader's `npx` fallback is now pinned to `@vitest-agent/mcp@6`, matching the major the hooks target. Projects without a local `vitest-agent-mcp` install fall back to that major. [#659][#659]

### Bug Fixes

- The `run_tests` hook now injects its context even when the session's attribution ids are missing, instead of skipping the call entirely [#658][#658]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#658]: https://github.com/spencerbeggs/vitest-agent/pull/658

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 3.1.0

### Features

#### Lockfile drift warning

- New hooks warn once when the lockfile changes under a running MCP server, so a stale server is restarted instead of failing mysteriously. A fingerprint is taken at SessionStart, re-checked after install commands run through Bash, and as a fallback on each prompt submit.

### Documentation

- The configuration skill's custom-reporter example is rewritten around the real `VitestAgentReporterFactory` surface [#645][#645]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 3.0.2

### Documentation

- The `operating-vitest-agent` skill now says to restart the vitest-agent MCP server after upgrading or rebuilding `@vitest-agent/*`. The long-lived server keeps the modules it loaded at startup, so the next `run_tests` otherwise fails with an ESM link error such as `does not provide an export named ...`. [#627][#627]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#627]: https://github.com/spencerbeggs/vitest-agent/pull/627

## 3.0.1

### Maintenance

- Updates pluginfinity version [#617][#617]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#617]: https://github.com/spencerbeggs/vitest-agent/pull/617

## 3.0.0

### Breaking Changes

- The agent plugin moved from `plugins/claude-code` to `plugin/` and is now built with pluginfinity from one host-neutral source; the Claude Code marketplace installs `plugin/builds/claude`. The tracking package is renamed from `@vitest-agent/claude-code-plugin` to `@vitest-agent/ai-plugins`.
- The `/tdd`, `/setup` and `/configure` commands are now the skills `/vitest-agent:tdd`, `/vitest-agent:setup` and `/vitest-agent:configure`.
- Hook logs moved to `$XDG_STATE_HOME/pluginfinity/vitest-agent/`, and `PLUGINFINITY_DEBUG=1` replaces `VITEST_AGENT_HOOK_DEBUG`.
- The SessionEnd and PreCompact wrap-up messages are removed; Claude Code never displayed them.

### Features

- A GitHub Copilot build (`plugin/builds/copilot`) ships the same hooks, skills, `tdd-task` agent and MCP server. On Copilot the MCP server cannot yet locate the project, so it falls back to `npx` with a non-project database. [#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 2.7.1

### Bug Fixes

- The MCP PreToolUse hook no longer auto-allows a `delete` action on the consolidated `tdd_goal`, `tdd_behavior` and `note` tools. A main-agent delete now reaches Claude Code's standard permission prompt, as Decision d13 promises. Goal and behavior deletes cascade to phase and artifact history. [#565][#565]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#565]: https://github.com/spencerbeggs/vitest-agent/pull/565

## 2.7.0

### Features

- Hook CLI resolution (`detect_vitest_agent_bin`) no longer falls back to `<pm> exec vitest-agent`. The order is now: `VITEST_AGENT_CLI_CMD` override → relative `node_modules/.bin/vitest-agent` → `PATH` → fail open.
- The MCP loader's `npx` fallback is now pinned to `@vitest-agent/mcp@5`, matching the major version shipped by this release.

### Documentation

- Updated remediation documentation to reflect the engine's `hint` field (renamed from `humanHint`) and added guidance to read `structuredContent` only from MCP tool results. [#502][#502]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#502]: https://github.com/spencerbeggs/vitest-agent/pull/502

## 2.6.3

### Bug Fixes

- The `tdd-task` agent no longer tells the model to call `test_errors` with a `format: "xml"` argument. The tool never accepted that argument, and strict input validation rejected the call. The agent now reads the cite-able `id` and `topStackFrameId` values from `structuredContent.errors[]`.
- The `operating-vitest-agent` skill now points agents at `report.consoleLeaks` and `scopedNote` in `structuredContent` instead of a markdown summary line that `@vitest-agent/mcp` no longer emits.
- The `tdd-artifact` PostToolUse hook documents that `run_tests` results arrive as JSON. It still accepts the markdown headline older servers send.

### Documentation

- The plugin README now gives the correct tool count (30) and says tool results are JSON, not markdown. [#488][#488]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#488]: https://github.com/spencerbeggs/vitest-agent/pull/488

## 2.6.2

### Bug Fixes

#### MCP loader prefers the project's installed server

- `bin/start-mcp.sh` and `bin/start-mcp.mjs` exec the project's own `node_modules/.bin/vitest-agent-mcp` when it exists. When it does not, the loader prints a package-manager-specific install line to stderr and falls back to `npx --yes @vitest-agent/mcp`. The loader no longer needs `jq`.

#### Hooks resolve the CLI locally first

- Every lifecycle hook resolves the `vitest-agent` CLI through `detect_vitest_agent_bin`: the `VITEST_AGENT_CLI_CMD` override wins, then the project's relative `node_modules/.bin/vitest-agent`, then `<pm> exec vitest-agent`. [#420][#420]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#420]: https://github.com/spencerbeggs/vitest-agent/pull/420

## 2.6.1

### Documentation

- README instructions for invoking a hook manually now point at `__test__/fixtures/` [#402][#402]

### Refactoring

- Moves the BATS suites and their fixtures to the package root, matching the test layout the rest of the repo follows and the plugin's own `test-discovery` skill prescribes.

- `hooks/__test__/*.bats` and `render-fixture.sh` now live in `__test__/`

- `hooks/fixtures/` now lives in `__test__/fixtures/`

- The suites are unchanged and still run under `bats --recursive plugins` via `pnpm test:bats`. Relative traversal inside them was rewritten to match the new depth: the repo-root walk is one level shallower, hook-script and shared-lib resolution reaches back down through `../hooks`, and fixtures resolve from each test file's own directory.

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#402]: https://github.com/spencerbeggs/vitest-agent/pull/402

## 2.6.0

### Documentation

- `/setup` command now checks for Vitest 5.0 or newer instead of 4.1, matching the plugin's new Vitest 5 floor
- `configuration` skill documents that inline projects inherit the root config (and `AgentPlugin`) by default under Vitest 5, and that `extends: false` opts a project out of both
- `CLAUDE.md`'s command table row for `/setup` now says "Verify Vitest 5.0+" instead of "4.1+" [#380][#380]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.5.6

### Bug Fixes

- Fixed a hook stdout corruption bug (issue #373): Claude Code parses a hook's stdout as a single JSON object, so any stray byte written to fd 1 — including stdout leaked from a spawned `vitest-agent` CLI call that only redirected stderr — corrupted the payload. `hook-output.sh` now fences the real hook stdout onto fd 3 and points fd 1 at stderr, so only its `emit_*` helpers can reach the host.
- Added an `emit_raw` helper for hand-rolled JSON payloads that don't fit the existing `emit_*` shapes (in practice, PreToolUse `updatedInput`). `pre-tool-use/bash.sh`'s Vitest command rewrite and `pre-tool-use/mcp-run-tests.sh`'s `run_tests` `_sessionContext` injection now pipe their payloads through `emit_raw` — without it, the new stdout fence would have silently diverted both payloads to stderr and disabled the rewrite and the injection.
- `session/end-record.sh`'s detached background worker now closes the fenced descriptor (`3>&-`) so it no longer holds open a handle on the host's real stdout pipe, which would have defeated the SessionEnd detach.

### Maintenance

- The plugin moved from `plugin/` to `plugins/claude-code/` and is now versioned through its own private tracking package, `@vitest-agent/claude-code-plugin`. Plugin-only releases no longer bump `@vitest-agent/plugin`, so they no longer trigger an npm build and publish of the Vitest plugin package. Write changesets naming `@vitest-agent/claude-code-plugin` for plugin changes from now on. [#375][#375]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#375]: https://github.com/spencerbeggs/vitest-agent/pull/375
