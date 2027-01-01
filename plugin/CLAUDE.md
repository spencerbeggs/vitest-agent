# CLAUDE.md — `plugin/`

This directory is the **vitest-agent agent plugin**, written once and built by [pluginfinity](https://github.com/spencerbeggs/pluginfinity) into a Claude Code plugin and a GitHub Copilot plugin. It is the primary AI integration surface for the whole vitest-agent system: the npm packages collect and store data; the plugin turns that data into agent behavior.

It IS a pnpm workspace member (`pnpm-workspace.yaml` lists `plugin`) but is **not** published to npm. Load the `pluginfinity` and `hooks` skills before touching anything here (the `hooks` skill's `references/scripts.md` covers plugin scripts), and the `persuasion` skill before wording any text an agent reads.

## Identity and distribution

- **Plugin name:** `vitest-agent` on both hosts. Claude Code installs it as `vitest-agent@spencerbeggs` (`.claude/settings.json` `enabledPlugins`); the marketplace lives in the separate `spencerbeggs/bot` repository and must point at `plugin/builds/claude` (and, for Copilot, `plugin/builds/copilot`).
- **Tracking package:** `@vitest-agent/ai-plugins` (`package.json`, `"private": true`, no `publishConfig`). It exists so changesets can version and tag the plugin: `.changeset/config.json` keeps it in `privatePackages: { tag: true, version: true }` and maps its `versionFiles` to both built manifests (`builds/claude/.claude-plugin/plugin.json` and `builds/copilot/plugin.json`, `$.version`). CI bumps `package.json` and both manifests together, then cuts a git tag and GitHub Release with no npm publish. **Write plugin changesets against `@vitest-agent/ai-plugins`**; naming `@vitest-agent/plugin` (the Vitest plugin in `packages/plugin/`) forces a pointless npm publish.
- **Layering:** `layers.json` lists the package under `tooling`.

## Layout

```text
plugin/
├── package.json               # @vitest-agent/ai-plugins (private, GitHub-release tracking only)
├── pluginfinity.config.ts     # name, metadata, session env, every hook entry, the MCP server, per-host overrides
├── tsconfig.json / turbo.json # types:check for the config; `build` runs `pluginfinity build`
├── agents/                    # tdd-task.md (the TDD orchestrator) and test-engineer.md (free-form testing work); both Claude Code only
├── skills/<name>/SKILL.md     # 9 skills, each a router over its references/ (setup and configure were slash commands before pluginfinity)
├── hooks/                     # one script per hook, grouped by event; ships whole to both hosts
│   ├── pre-tool-use/attribute-run.ts # a module hook: TypeScript, bundled by pluginfinity build to attribute-run.mjs
│   └── lib/vitest-agent/      # the plugin's own helpers: attribute-command.ts (the module hook's command rewrite), common.sh (test-run detection; sources shell-scan.sh, find-cli.sh and server-fingerprint.sh), find-cli.sh (CLI resolution), shell-scan.sh (quote-aware command split), mcp-version.sh (injection version gate), server-fingerprint.sh (POSIX sh, also sourced by the MCP launcher: what the running server loaded), safe-mcp-ops.txt (MCP auto-allow list)
├── bin/start-mcp.sh           # MCP launcher (POSIX sh, on pluginfinity's server library)
├── __test__/                  # bats suites for the bash hooks, run against builds/ on both targets; Vitest suites (*.test.ts) for the module hook; fixtures/
└── builds/                    # GENERATED and committed — never edit
    ├── claude/                #   Claude Code plugin (.claude-plugin/plugin.json, hooks/hooks.json, ...)
    └── copilot/               #   Copilot plugin (plugin.json, mcp.json, com.github.copilot/{agents,hooks}/)
```

`hooks/lib/pluginfinity/` and `lib/pluginfinity/` exist only in `builds/`: pluginfinity writes the hook, server, log and session-env libraries there. Never vendor them into the source.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm --filter @vitest-agent/ai-plugins build` | `pluginfinity build` — regenerate `builds/` (also part of `pnpm run build`) |
| `pnpm --filter @vitest-agent/ai-plugins build:check` | `pluginfinity build --check` — fail when `builds/` is stale |
| `pnpm --filter @vitest-agent/ai-plugins validate` | `pluginfinity validate` — each host's own manifest check |
| `pnpm --filter @vitest-agent/ai-plugins test:bats` | `bats --recursive __test__` (also `pnpm test:bats` at the root) |
| `pnpm vitest run --project @vitest-agent/ai-plugins` | The module hook's Vitest suites (`attribute-command.test.ts`, `attribute-run.test.ts`), part of the root `pnpm run test` |
| `pnpm --filter @vitest-agent/ai-plugins lint:prose` | `pluginfinity lint --max <N>` — the sentence rules over skills and agents; fails when the finding count rises above the recorded `N`. Lower `N` when you fix findings. Not part of pre-push |
| `pnpm claude` / `pnpm copilot` | Run a host with the local build loaded (`--plugin-dir plugin/builds/<host>`) |
| `pnpm exec pluginfinity logs [--debug]` | Read the hook/server/script logs (`error.log`, `debug.log`) |

Rebuild after every source change and commit `builds/` with it. `builds/**` is excluded from Biome and markdownlint so no formatter rewrites it. Logs live in `${XDG_STATE_HOME:-~/.local/state}/pluginfinity/vitest-agent/`; `PLUGINFINITY_DEBUG=1` is the one debug switch (it replaced `VITEST_AGENT_HOOK_DEBUG` and the `/tmp/vitest-agent-hook-*.log` files).

## MCP loader

Both hosts start `sh ${PLUGIN_ROOT}/bin/start-mcp.sh --noop=1`. The launcher sources pluginfinity's `server.sh` and:

1. Resolves the project with `server_project_dir` — `CLAUDE_PROJECT_DIR` on Claude Code — and exports `VITEST_AGENT_REPORTER_PROJECT_DIR` so the server keys the right `data.db`. A Copilot MCP server starts in the plugin root and cannot learn the project at all (measured by pluginfinity on Copilot CLI 1.0.92); the launcher logs that and falls back to its working directory.
2. Records what the server will load (`va_server_record`, `hooks/lib/vitest-agent/server-fingerprint.sh`) at `<data>/mcp-server/<cksum of the project's physical path>/<pid>`: a `session` line (`CLAUDE_CODE_SESSION_ID`, which Claude Code sets for an MCP server and which equals the hooks' `session_id`), then one `pkg` line each for `@vitest-agent/plugin`, `@vitest-agent/mcp`, `@vitest-agent/engine`, `vitest` and `vite`: the version, a checksum of the symlinks in the package's own `node_modules` (`-` for none; only a workspace link has them) and the realpath. `exec` keeps the pid, so the record names the running server, and a restart (`/mcp`, `/reload-plugins`) writes a fresh one with no hook firing. Only for a known project, so never on Copilot. Fails open.
3. Execs `<project>/node_modules/.bin/vitest-agent-mcp` when it is executable — the bin the `@vitest-agent/plugin` carrier links into every consumer (issue #412). Arguments pass through verbatim.
4. Otherwise prints a not-installed block with the package-manager-specific install line on **stderr** (`packageManager` field via grep/sed, no `jq`; then `pnpm-lock.yaml`, `bun.lock`, `bun.lockb`, `yarn.lock`; default npm) and `exec npx --yes @vitest-agent/mcp@6 "$@"` — pinned to the major the hooks were written for (Decision 30). It deliberately does not use the library's `server_exec_bin`, which would dispatch through the detected package manager.

Nothing but the server may write to stdout. Bumping `--noop=N` in `pluginfinity.config.ts` (then rebuilding) is how to make `/reload-plugins` restart the server after `pnpm ci:build`; revert it before committing.

## Hooks

Every hook is a `script` entry in `pluginfinity.config.ts`, except `pre-tool-use/attribute-run.ts`, a `module` entry (TypeScript that pluginfinity bundles to `.mjs` and runs with `node`, about 50 ms). Entries are written in Claude Code's event names and matchers; pluginfinity writes `hooks/hooks.json` for Claude Code and `com.github.copilot/hooks/hooks.json` for Copilot. Each bash script starts:

```bash
set -euo pipefail
. "$(dirname "$0")/../lib/pluginfinity/hook.sh"        # generated library: input, response, logging, session env
. "$(dirname "$0")/../lib/vitest-agent/common.sh"      # this plugin's helpers
hook_require_input
```

Rules that bite here:

- **Read input only with `hook_input`** (it also reads Copilot's camelCase payloads and tool_input key aliases). **Answer once** with `hook_noop`, `hook_context`, `hook_deny`, `hook_allow "" '<json>'`, `hook_system_message`, `hook_raw`. Never `exit 2`, never your own `trap … EXIT`.
- **No stdout fence any more.** The library writes the response to stdout, so every CLI call must capture (`$(...)`) or redirect (`>/dev/null 2>&1`) its output. `__test__/hook-output.bats` runs every hook against a CLI that spams stdout and fails if anything leaks (issue #373).
- **Never fold stderr into a jq-parsed capture** (`2>&1`): pnpm's config WARN on stderr corrupts the JSON (`__test__/session-env-warn.bats`).
- **Branch on `hook_supports`, never on the host.** Copilot has no PreToolUse context, no UserPromptSubmit output and no system messages; scripts skip work whose result neither host can show.
- **CLI resolution** is `va_cli` (`find-cli.sh`, which `common.sh` sources and `end-record-worker.sh` sources alone): `VITEST_AGENT_CLI_CMD` → the nearest `node_modules/.bin/vitest-agent` from `<dir>` up to the repository root (issue #796; printed RELATIVE; call sites `cd` first and expand it unquoted) → `vitest-agent` on `PATH` → fail, and every call site falls back to `hook_noop`. Hooks never dispatch through a package manager and never `npx`.
- `common.sh` also anchors `VITEST_AGENT_PROJECT_DIR` to `hook_session_dir` (an explicit value wins; it is deliberately not a session-env name) and unsets every empty session-env name, so the CLI sees "unset" rather than "". `va_mcp_op` strips this plugin's MCP prefix on either host (`mcp__plugin_vitest-agent_mcp__`, `mcp-`, or the settings.json `mcp__vitest-agent_mcp__`). `va_state_dir` is the plugin data dir.
- **One quote-aware split of a command.** `va_command_stages` (`lib/vitest-agent/shell-scan.sh`) splits a Bash command into its simple commands by the shell's own quoting rules: single quotes and a quoted heredoc body are literal, double quotes keep `;`/`|`/`&` literal but still substitute, `$(…)` and backticks hold commands of their own, and a `sh -c '…'` or `eval '…'` string is scanned in place. The test-run detector and the snapshot guard both use it. Never split a command with a character substitution: `git commit -m 'run`pnpm test`'` is the case that goes wrong. A command it cannot parse ends in `unparsed`; evidence recorders treat that as not a run, guards fail closed.
- **One definition of a test run.** `va_test_run_segments` (`common.sh`) names each of those commands that runs tests (`vitest` or `bats`); `va_is_test_run_cmd`, `va_is_vitest_cmd` and `va_is_bats_cmd` wrap it. `_va_command_words` finds the real command word behind assignments and wrappers (`env`, `sudo`, `timeout`, `xargs`), and `_va_inner_command` asks it for the shell word of a `sh -c` string rather than keeping a wrapper list of its own, and `_va_skip_flags` knows which package-manager flags take a value under which manager (`-w` does under npm, not under pnpm). `bash-tdd.sh`, `test-run.sh` and `tdd-artifact.sh` all ask it, so a command that only names vitest (`git add vitest.config.ts`) is never a run. Never add a second regex.
- **A note that repeats is sent once per session**: `va_note_marker <name> <chat_id>` names its marker under `va_state_dir`; `end-record-worker.sh` removes them.

### Session env

`pluginfinity.config.ts` declares `VITEST_AGENT_CHAT_ID`, `_CONVERSATION_ID`, `_MAIN_AGENT_ID`, `_AGENT_ID` and `_MCP_VERSION` (all default `""`). `session/start.sh` sets them with `hook_env_set` after `register-agent` (`_MCP_VERSION` from `va_mcp_version` in `lib/vitest-agent/mcp-version.sh`, independent of registration); every later hook reads them as plain variables, and on Claude Code the model's Bash tool sees them too (pluginfinity appends them to `CLAUDE_ENV_FILE`). This replaced the hand-written `~/.claude/session-env/<id>/vitest-agent-hook.sh` + `source_session_env` bridge for hooks.

**One hand-written file stays:** `start.sh` still writes `~/.claude/session-env/<chat_id>/vitest-agent-hook.sh`, because the published MCP server reads it (`recoverSessionContextFromSessionEnv` in `@vitest-agent/engine`) to recover attribution after a boot race or `/reload-plugins`. It is an interface of the server, written only where `hook_supports server-project` (Claude Code). Retire it once the engine reads pluginfinity's session values.

`VITEST_AGENT_TDD_TASK_ID` (issue #144 escape hatch), `VITEST_AGENT_CLI_CMD` and `VITEST_AGENT_TEST_LOCATION_HOOK` stay ambient-only overrides.

### Hook table

| Script | Event (matcher) | Behavior |
| --- | --- | --- |
| `session/start.sh` | `SessionStart` (all sources, 30 s) | On Claude Code a tier-2 `<important>` block (`<vitest_agent_reporter>`, which names both agents and the work that goes to each, + `<vitest_agent_operating_facts>`) and the triage brief as context, on a host whose MCP server cannot see the project (`hook_supports server-project` fails: Copilot) a short note that tests run through the shell; `record session-start`; `register-agent` (needs a transcript path, which only Claude Code sends); session-env ids; MCP recovery file |
| `user-prompt-submit/record.sh` | `UserPromptSubmit` | Records the prompt turn through a detached worker (`record-worker.sh`); on Claude Code, for a prompt its bash pattern matches, adds the failure-related nudge (`wrapup --kind user_prompt_nudge`) |
| `install-drift/check.sh` | `PostToolUse` (`Bash`, `if`-filtered) and `UserPromptSubmit` | Install drift under the running MCP server (issue #461): on PostToolUse only after an install-like command (`va_is_install_cmd`: pnpm/npm/yarn/bun install/add/update/remove, git checkout/switch/pull/merge/rebase, whose git hooks often install), on every prompt as the fallback. Finds the launcher's record for this session's server (`va_server_record_find`: same `session` id, else the newest live one for the project, as after `/clear`; a record whose pid has exited is removed), resolves the same packages now (`va_server_packages`), and warns when one the server loaded has a new version, a new realpath, repointed dependency links or is gone: a systemMessage for the user and a `<stale_mcp_server>` context naming what moved and both symptoms (`reason: "stale-install"`, `Worker forks emitted error` with `total: 0`). Warns once per distinct drift (`<record>.warned`); a lockfile change that moves none of those packages is silent; no record (Copilot) is a no-op; acts once per tool call (`va_claim_call`) |
| `pre-tool-use/mcp.sh` | `PreToolUse` (this plugin's MCP tools) | Auto-allows tools in `lib/vitest-agent/safe-mcp-ops.txt`, except `action: "delete"`, which falls through to the permission prompt (issue #526) |
| `pre-tool-use/mcp-run-tests.sh` | `PreToolUse` (`run_tests`, `test_history`) | Allows with `_sessionContext` (session env, so the in-process reporter attributes the run) and `_callerCwd` (payload cwd, issue #275) added, each independently; `_callerCwd` only when `VITEST_AGENT_MCP_VERSION` is at least `VA_MCP_CALLER_CWD_MIN` (an older server's strict input rejects the key); no-op only when neither is available. For `test_history` it adds only `_callerCwd`, gated on `VA_MCP_HISTORY_CALLER_CWD_MIN` (issue #769) |
| `pre-tool-use/tdd-restricted.sh` | `PreToolUse` (`tdd_goal`/`tdd_behavior`) | Inside `vitest-agent:tdd-task`: denies goal/behavior deletes, naming the `status: 'abandoned'` update to use instead |
| `pre-tool-use/record.sh` | `PreToolUse` (all) | Records the tool_call turn |
| `pre-tool-use/bash-tdd.sh` | `PreToolUse` (`Bash\|Edit\|Write\|MultiEdit`) | Inside tdd-task. On a Vitest run segment only (`va_test_run_segments`): denies `--update`, `-u`, `--reporter=silent`, `--bail`, `-t`, `--testNamePattern`, `--last-failed`/`--lastFailed`, `--since-last-run`/`--sinceLastRun`, each with its own reason. Denies a Bash command that mentions a snapshot (`.snap` as a whole extension, issue #247, or `__snapshots__`) unless every command in that pipeline is a known reader (`_snapshot_stage_reads`: a reader allowlist, read after `_va_command_words` drops assignments and wrappers; a reader's own output flag, in-place mode or output operand makes it a write, and a tool that runs code or writes an operand by position, such as `awk`, `perl` or `xxd`, is not on the list), a `.snap` edit, and a config edit adding `coverage.exclude`/`setupFiles`/`globalSetup` (`content`, `new_string` and MultiEdit's `edits[].new_string`). Nudges toward `run_tests` (context, Claude Code only) |
| `pre-tool-use/test-location.sh` | `PreToolUse` (`Write`) | Lexical prefilter, then `agent check-test-path`; when a new test file is created outside the recommended layout it adds a `<test_location_note>` and never denies (Claude Code only; where PreToolUse context is not shown the CLI is not called); fails open; `VITEST_AGENT_TEST_LOCATION_HOOK=off\|0\|false` disables it |
| `pre-tool-use/attribute-run.ts` | `PreToolUse` (`Bash`, `if`-filtered) | Module hook. Puts `VITEST_AGENT_CONVERSATION_ID=… VITEST_AGENT_AGENT_ID=…` (plus `VITEST_AGENT_PARENT_AGENT_ID` for a subagent) in front of every simple command that runs Vitest (`lib/vitest-agent/attribute-command.ts`, which segments the command with `@effected/shell`). Acts for a tracked subagent (the payload `agent_id` matches a state file's `hostAgentId`) and for the main agent on a host whose shell does not see the session values (Copilot; the Copilot build leaves the hook out today, since a Copilot session registers no agent and so has no ids); the main agent on Claude Code gets no rewrite. Calls no CLI. On a rewrite, allows with the whole tool input carried over and `command` replaced |
| `post-tool-use/test-run.sh` | `PostToolUse` (`Bash`, `if`-filtered) | Records run-trigger and test-case turns for Vitest runs (`va_is_vitest_cmd`; not bats); failure guidance as context once per session, only where the MCP server can see the project |
| `post-tool-use/git-commit.sh` | `PostToolUse` (`Bash`, `if`-filtered) | Records commit metadata (`record run-workspace-changes`) |
| `post-tool-use/record.sh` | `PostToolUse` (all) | Records tool_result and file_edit turns |
| `post-tool-use/tdd-artifact.sh` | `PostToolUse` (all; tdd-task only) and `PostToolUseFailure` (`Bash`) | Claude Code sends a Bash command that exits non-zero, as a red run does, to `PostToolUseFailure` only. Records a `file_edit` turn and `test_written` for each test file a Bash command changed (`va_shell_edited_tests`: uncommitted per `git status` and newer than the start mark `bash-tdd.sh` leaves; at most five), before it looks up the test case. Records no run when the latest stored run is older than the Bash call (no test ran), ties a failed run only to a test that failed, records a zero exit as failed when the stored run failed (`vitest run \| tail`), records nothing for a call moved to the background, and takes a failed bats call only when bats printed a failure. Records `test_written` / `code_written` / `test_passed_run` / `test_failed_run` (a Bash test run per `va_test_run_segments`, bats with `--suite bats`, issue #360/#363; `run_tests` by header or `report.reason`); forwards `VITEST_AGENT_TDD_TASK_ID` |
| `post-tool-use/test-quality.sh` | `PostToolUse` (all; tdd-task only) | Records `test_weakened` on `it.skip`/`.todo`/`.fails`/`.skipIf`/… in test files |
| `stop/record.sh` | `Stop` | Records the firing; on Claude Code shows the stop wrap-up as a system message |
| `pre-compact/record.sh` | `PreCompact` | Records the firing (neither host shows PreCompact output) |
| `subagent/start-tdd.sh` | `SubagentStart` (this plugin's agents: `va_tracked_agent`, so tdd-task and test-engineer) | Parent bootstrap + synthetic subagent session row (`--agent-type <agent>`); `register-agent --agent-type claude-code-<agent> --parent-agent-id`; per-dispatch state file at `<data>/active-subagents/<chat_id>/<ts>-<pid>.json` (with `hostAgentId`, the host's id for the subagent, which `attribute-run.ts` matches). For tdd-task only it answers with a `<tdd_session>` context block carrying `chatId` (the payload's session id) and `runId` (the dispatch's `<ts>-<pid>`) for the agent's `tdd_task` start, even when the CLI is missing; no session id means no block. test-engineer gets no block |
| `subagent/stop-tdd.sh` | `SubagentStop` (this plugin's agents) | Pairs oldest state file by agent type → `end-agent` (no `--host-session-id`); for tdd-task only, records the `tdd_handoff` wrap-up on the parent session |
| `session/end-record.sh` | `SessionEnd` | Fast shim over `end-record-worker.sh`: on true exits detaches it (`nohup … &`, every fd redirected) so the host's teardown abort cannot cancel persistence; on `clear`/`resume` runs it synchronously. The worker records the turn and session end, `end-agent` for the main agent, and removes the session's active-subagents state, the per-session lockfile fingerprint older versions wrote, and once-only note markers |
| `elicitation/session-id.sh`, `elicitation/result-record.sh` | `Elicitation`, `ElicitationResult` | Claude Code only (`fallback: "omit"`): answers the server's session-id elicitation |

### `if` rules on the Bash hooks

Four Bash hooks act on few commands, so on Claude Code each carries an `if` permission rule (`BASH_IF` in `pluginfinity.config.ts`): the rule is checked in-process and a Bash call that matches none spawns no process for that script. A plain `ls` runs 5 of this plugin's hooks instead of 9 (`pre-tool-use/record.sh`, `bash-tdd.sh`, `post-tool-use/record.sh`, `tdd-artifact.sh`, `test-quality.sh`).

| Script | `if` | Why it is a superset of the script's own filter |
| --- | --- | --- |
| `pre-tool-use/attribute-run.ts` | `Bash(*test*)` | A Vitest run names `vitest` or a `test` script; both contain `test` |
| `post-tool-use/test-run.sh` | `Bash(*est*)` | `va_is_vitest_cmd` wants `vitest`, `jest` or a `test` script; one rule, so one run |
| `post-tool-use/git-commit.sh` | `Bash(*git *)` | The script wants the substring `git commit` or `git push` |
| `install-drift/check.sh` (PostToolUse only) | `Bash(*npm*)`, `Bash(*yarn*)`, `Bash(*bun*)`, `Bash(*npx*)`, `Bash(*corepack*)`, `Bash(*git*)` | `va_is_install_cmd` wants one of those names; no single substring covers them |

Rules for changing them:

- **The script's own filter stays.** `if` only saves the spawn: Copilot has no `if` (it gets each script once, unfiltered, through `onlyIf(false, …)`), and an older Claude Code may ignore the field.
- **A rule set must be a superset** of what the script accepts. Widen the rule in the same change as the script's filter; `__test__/hook-if.bats` runs commands each filter accepts against the built rules.
- **One rule is one pattern**, so a script with several rules has several entries and may be started once per matching entry for one tool call. `onlyIf` gives each of those entries its rule as a trailing `--if=<rule>` argument, which the script ignores, so no two handlers share command plus args and a host that drops identical handlers cannot collapse them (`hook-output.bats` pins it). A script that records or warns claims the call first (`va_claim_call <name>`, an atomic `mkdir` keyed on `tool_use_id`); `install-drift/check.sh` does. Prefer one substring that covers the script.
- **Never on a non-tool event** (the `UserPromptSubmit` entry of `install-drift/check.sh` has none), never on `bash-tdd.sh` (a guard whose matcher also covers the edit tools), and never on the record-everything hooks.
- **Unverified without a live session:** that a leading-wildcard rule matches as a substring, that `*` spans a newline inside one subcommand (a multi-line `git commit -m`), and whether Claude Code deduplicates handlers at all (the entries are distinct, and `va_claim_call` covers a double run, so neither answer breaks the hook). The minimum Claude Code version for `if` is not documented.

On Copilot the three MCP-scoped PreToolUse entries carry no matcher (how Copilot spells a plugin MCP tool in a hook payload is unmeasured); the scripts filter with `va_mcp_op`. Copilot applies Claude matcher semantics to Claude tool names for its native tools, so the other matchers stay.

## Agents and skills

`agents/tdd-task.md` (`vitest-agent:tdd-task`) drives red-green-refactor with evidence-bound phase transitions. It preloads one skill, `tdd-cycle` (`skills:`), and its body tells it to load that skill with the `Skill` tool when the preload is missing (`claude --agent` preloads nothing). `context: fork` was dropped in the migration: it is a skill field, not an agent field, and a subagent always starts with a fresh context. Dispatch it as an unnamed background subagent (a named teammate splits the task from its artifacts); the SubagentStart hook hands it its `chatId` and `runId`.

`agents/test-engineer.md` (`vitest-agent:test-engineer`, issue #833) does testing work that is not test-first: a review, tests for code that already exists, a failing or flaky test, coverage, test configuration. It has no phase gates and no TDD lifecycle tool, and it hands a feature, a bug fix or a behavior change back to the main agent for the `tdd` skill. It preloads `operating-vitest-agent` and `writing-tests` (1,923 words), links the three `operating-vitest-agent` pages, loads `test-discovery` on demand, and runs on the session's model (`model: inherit`).

What the hooks do for each agent:

| | `tdd-task` | `test-engineer` |
| --- | --- | --- |
| Registered at SubagentStart, runs attributed by `attribute-run.ts`, ended at SubagentStop | yes | yes |
| `<tdd_session>` block, `tdd_handoff` note | yes | no |
| `bash-tdd.sh`, `tdd-restricted.sh` guards | yes | silent |
| `tdd-artifact.sh`, `test-quality.sh` recorders | yes | silent |
| `test-location.sh` note, the record hooks, the MCP auto-allow | every agent | every agent |

`va_tracked_agent` (`common.sh`) names the agents SubagentStart registers; `va_is_tdd_agent` still gates everything that is TDD. A new agent that runs tests goes in `va_tracked_agent` only. `__test__/test-engineer-hooks.bats` pins the table. Nothing checks test-engineer's rule against weakening a test without reporting it: that rule is wording in the agent body.

Nine skills:

| Skill | Reached by | Hosts | Holds |
| --- | --- | --- | --- |
| `tdd` | the model, and `/vitest-agent:tdd <goal>` | Claude Code | The main agent's half: dispatch `tdd-task`, relay progress, clean up; one paragraph sends work that is not test-first to `test-engineer` |
| `tdd-cycle` | preload into `tdd-task` (`user-invocable: false`) | Claude Code | The agent's half: the three MCP gates, the test-run rule, test name and shape, commits; `references/` for decomposition, test quality, failure interpretation, phase transitions, extended red |
| `operating-vitest-agent` | the model, and preload into `test-engineer` | both | Router for driving the MCP tools; `references/` for running tests, debugging a failure, improving coverage |
| `test-discovery` | the model (`paths` narrows it) | both | The `__test__/` layout |
| `ci-caching` | the model | both | Vitest's fs module cache in GitHub Actions |
| `writing-tests` | the model, a pointer from `tdd-cycle`, and preload into `test-engineer` | both | Router for the Vitest features agents skip; `references/` for assertion helpers, resource cleanup, conditional mocking, isolation, parallelism, environments |
| `setup` | the user (`disable-model-invocation: true`) | both | Wire `AgentPlugin` into a project |
| `configure` | the user (`disable-model-invocation: true`) | both | Show the resolved configuration; `references/configuration.md` is the `AgentPlugin` option reference |
| `eject` | the user (`disable-model-invocation: true`) | both | Migrate a project from plugin 6 to 7: a config off the removed `AgentPlugin.discover()` to explicit projects and authored tags, then the coverage and sidecar changes |

The nine former TDD primitives, `debugging`, `coverage-improvement` and `configuration` are now sections or reference pages of the skills above, not skills. A new `SKILL.md` needs its own moment, invocation or audience; a topic is a reference page. Name tools, skills and agents in bodies with pluginfinity tokens (`{{skill configure}}`) where the spelling differs per host.

### Per host

- **Claude Code** gets everything.
- **Copilot** gets the hooks, the MCP server and seven skills, and no agent. `tdd-task`, `test-engineer`, `tdd` and `tdd-cycle` set `targets: { copilot: false }`: how Copilot's hook payloads name the agent is unmeasured, so the tdd-task guards cannot be relied on there, and its MCP server cannot see the project, which leaves `test-engineer` without the record it works from. The session-start context on Copilot says so and mentions neither agent. The agent-scoped hooks still ship; they match on `agent_type` and stay silent.

## Hot-reload cost matrix

| What changed | Action required |
| --- | --- |
| Hook script, skill or agent markdown | `pluginfinity build`; then nothing (next invocation) |
| `safe-mcp-ops.txt` | `pluginfinity build`; next tool call |
| `pluginfinity.config.ts` hooks | `pluginfinity build` + `/reload-plugins` |
| MCP server args (`--noop`) | `pluginfinity build` + `/reload-plugins` restarts the server |
| MCP server, engine or SDK source | `pnpm ci:build` + `/reload-plugins` |
| Database schema / migration | `pnpm ci:build` + delete `data.db` (and `-wal`/`-shm`) + `/reload-plugins` |
| Manifest metadata, new servers | Full host restart |

## Dogfood

The plugin is verified by dispatching the tdd-task agent against `playground/` (intentional defects; `playground/src/lifecycle.ts` keeps `return a + b + 1`). Guide: `.claude/skills/dogfood/SKILL.md`. `pnpm claude` loads `plugin/builds/claude`.

## Design docs

- [`../okf/modules/claude-code-plugin.md`](../okf/modules/claude-code-plugin.md) — the plugin Module concept.
- [`../okf/decisions/d16-sidecar-cli-over-mcp-tool-hooks.md`](../okf/decisions/d16-sidecar-cli-over-mcp-tool-hooks.md), [`../okf/decisions/d17-claude-env-file-auto-source-and-hook-self-source-bridge.md`](../okf/decisions/d17-claude-env-file-auto-source-and-hook-self-source-bridge.md), [`../okf/decisions/d21-conversation-tree-fallback-and-task-id-escape-hatch.md`](../okf/decisions/d21-conversation-tree-fallback-and-task-id-escape-hatch.md), [`../okf/decisions/30-plugin-mcp-loader-execs-the-consumer-s-node-modules-bin.md`](../okf/decisions/30-plugin-mcp-loader-execs-the-consumer-s-node-modules-bin.md) — the rationale behind hook design, evidence binding and the loader.
