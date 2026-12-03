---
type: Decision
title: Retire the Sidecar; a Module Hook Attributes Subagent Runs
description: "The @vitest-agent/sidecar package, its four per-platform SEA children, the sdk ./dispatch entry and the CLI's agent inject-env / agent sidecar-path are deleted; a pluginfinity TypeScript module hook built on @effected/shell and @effected/env puts the agent ids in front of a Vitest command only for a tracked subagent and ships to Claude Code only, and the reporter falls back to the main agent of the host session."
status: draft
x-okfit-supersedes: 42-three-layer-sidecar-performance-fix.md
tags:
  - architecture
  - performance
  - tdd
  - dx
generated:
  by: okfit/claude-code
  at: 2026-12-03T23:37:07Z
sources:
  - id: attribute-run-hook
    resource: ../../plugin/hooks/pre-tool-use/attribute-run.ts
  - id: attribute-command
    resource: ../../plugin/hooks/lib/vitest-agent/attribute-command.ts
  - id: pluginfinity-config
    resource: ../../plugin/pluginfinity.config.ts
  - id: start-tdd-sh
    resource: ../../plugin/hooks/subagent/start-tdd.sh
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
  - id: resolve-run-attribution
    resource: ../../packages/plugin/src/utils/resolve-run-attribution.ts
  - id: data-reader
    resource: ../../packages/engine/src/services/DataReader.ts
  - id: failure-code
    resource: ../../packages/cli/src/lib/failure-code.ts
  - id: layers-json
    resource: ../../layers.json
  - id: effected-shell
    resource: "npm:@effected/shell"
    title: ShellSyntax.parse and ShellCommand.fromSegment
  - id: effected-env
    resource: "npm:@effected/env"
    title: RuntimeEnv.agentSession and ShellExports.quote (0.14)
  - id: issue-815
    resource: https://github.com/spencerbeggs/vitest-agent/issues/815
x-okfit-integrity:
  generated:
    body: 94c7dad839b9d332
---

# Retire the Sidecar; a Module Hook Attributes Subagent Runs

## Context

A Vitest run is attributed to the agent that started it through three
`VITEST_AGENT_*` variables the reporter reads: `CONVERSATION_ID`,
`AGENT_ID` and, for a subagent, `PARENT_AGENT_ID`. [Decision
42](42-three-layer-sidecar-performance-fix.md) put a PreToolUse Bash hook
(`bash.sh`) in front of every Bash call to prepend them to a Vitest
command. It had three layers: a bash regex prefilter, a skip when the
active agent was the main agent, and a native Node single-executable
binary (`@vitest-agent/sidecar` plus four per-platform `sidecar-*`
packages, resolved once per session as `VITEST_AGENT_SIDECAR_BIN`) for
the residual path. The binary and the CLI's `agent inject-env` fallback
both ran the pure `@vitest-agent/sdk/dispatch` core.

Three facts made that machinery a poor trade:

- **Session identity is already in every Claude Code shell.** pluginfinity's
  session env ([Decision 82](82-session-values-through-pluginfinity-session-env.md))
  sets the conversation and main-agent ids for the whole session, so the
  main agent's Vitest runs are attributed with no rewrite at all.
- **The rewrite only ever had work to do for a subagent, and in practice it
  never did.** The session env set `VITEST_AGENT_AGENT_ID` and
  `VITEST_AGENT_MAIN_AGENT_ID` to the same value, so the Layer 1 skip
  ("active agent is the main agent") fired for every call, a subagent's
  included.
- **Five packages served that one case.** The sidecar resolver, four
  cross-compiled SEA children, a `./dispatch` entry kept free of the Effect
  runtime, two CLI subcommands, a rank-2 and a rank-3 entry in
  `layers.json`, and a build that cross-compiles a Windows binary on every
  host.

## Decision

Delete `@vitest-agent/sidecar`, the four `@vitest-agent/sidecar-*`
packages, the sdk `./dispatch` entry (`dispatch`, `injectEnv`,
`exitCodeForTag`, `DispatchIo`, `DispatchResult`, `InjectEnvInput`), sdk's
`buildEnvPrefix` / `rewriteBashCommand`, and the CLI's `agent inject-env` /
`agent sidecar-path`. `exitCodeForTag` moves into the CLI
(`src/lib/failure-code.ts`), the one caller left[^failure-code]. Seven
publishable packages remain, ranked 1 `sdk`; 2 `ui`; 3 `engine`,
`reporter`; 4 `cli`, `mcp`; 5 `plugin`[^layers-json].

Attribution now works in three places:

1. **A pluginfinity module hook does the prefixing.**
   `plugin/hooks/pre-tool-use/attribute-run.ts` is TypeScript bundled to
   `attribute-run.mjs` and run with `node` (about 50 ms). On Claude Code its
   entry carries the `Bash(*test*)` `if` rule, so the host starts it only for
   a command with `test` in it. The hook ships to Claude Code only: the
   Copilot build leaves it out, because Copilot has no `if` (the hook would
   start `node` on every Bash call) and a Copilot session registers no
   agent, so there are no ids to prefix[^pluginfinity-config]. The source
   handles two cases[^attribute-run-hook]:
   - for a **tracked subagent**: the payload's `agent_id` equals the
     `hostAgentId` that `subagent/start-tdd.sh` writes into the subagent's
     state file[^start-tdd-sh]. The hook prefixes the subagent's own agent id
     and the main agent as its parent.
   - for the **main agent on a host whose shell does not see the plugin's
     session values** (Copilot). The hook prefixes the main agent's ids.
     This branch stays in the source but does not ship, since no build
     that needs it includes the hook.

   The main agent on Claude Code gets no rewrite. The rewrite itself lives in
   `plugin/hooks/lib/vitest-agent/attribute-command.ts`[^attribute-command]:
   it segments the command with `@effected/shell` and puts the assignments,
   each quoted with `@effected/env`'s `ShellExports.quote`, in front of every
   simple command that runs Vitest, as `isVitestInvocation` in
   `@vitest-agent/sdk` recognizes it (which includes a local bin run by name:
   `pnpm vitest`, `yarn vitest`, `bun vitest`). A run that is not the first command
   (`cd pkg && pnpm vitest run`) is found, and the assignments scope to that
   one process. The hook leaves a command alone when it does not parse
   cleanly, when it already carries a `VITEST_AGENT_*` assignment, when it
   is run under `sudo`, or when it is longer than 256 KiB.
2. **The reporter falls back to the host session.** `resolveRunAttribution`
   takes `VITEST_AGENT_AGENT_ID` from the environment when set. Otherwise it
   reads the host session id that `@effected/env` 0.14's
   `RuntimeEnv.agentSession` reports (`CLAUDE_CODE_SESSION_ID` /
   `COPILOT_AGENT_SESSION_ID`) and looks up that session's main agent with
   the new `DataReader.getMainAgentForChat(chatId)`. Failing both, or on a
   failed lookup, the run is `system`[^resolve-run-attribution][^data-reader].
3. **`VITEST_AGENT_SIDECAR_BIN` is gone** from the session env, and
   SessionStart no longer calls `agent sidecar-path`[^session-start-sh].

`SidecarPlatformLive` in the engine keeps its name. It never served the SEA
binary: it is the platform layer of the `agent register-agent` /
`agent end-agent` family, which [Decision D16](d16-sidecar-cli-over-mcp-tool-hooks.md)
calls the CLI sidecar.

## Alternatives rejected

- **Keep the SEA binary and fix the skip.** Rejected. Making Layer 1 tell a
  subagent from the main agent would have let the sidecar do work at last,
  but the ongoing cost stays: five published packages, four
  cross-compiled binaries per release, and a pure `./dispatch` core held
  apart from the Effect runtime, all for a path that now does work only
  for a tracked subagent. A bundled `node` module hook is fast enough at
  about 50 ms, and on Claude Code the `if` rule gates it.
- **Attribute after the fact from a PostToolUse hook.** The idea: let a run
  land as the main agent or `system`, then re-attribute the row once the
  Bash call returns. Rejected because it cannot handle a background run
  (`run_in_background`) whose test run ends after the PostToolUse hook has
  fired, or two subagents running Vitest at the same time, where the hook
  cannot tell which row belongs to which call. The id has to travel with the
  process that writes the row.
- **Prefix only the first command, as `bash.sh` did.** Rejected. A Vitest
  run behind `cd … &&` or `;` was missed. Segmenting with `@effected/shell`
  finds every simple command, so the hook does not need its own shell
  tokenizer.

## Consequences

- [Decision 42](42-three-layer-sidecar-performance-fix.md) is superseded by
  this one. Its latency numbers, in [Sidecar hook
  latency](../measurements/sidecar-hook-latency.md) and [pluginfinity hook
  latency, 2026-10-09](../measurements/pluginfinity-hook-latency-2026-10-09.md),
  are history. [Module: @vitest-agent/sidecar](../modules/sidecar.md) and
  [Interface: @vitest-agent/sdk/dispatch](../interfaces/sdk-dispatch.md) are
  deprecated with it.
- Removing the sdk `./dispatch` subpath and the two sdk utils is a breaking
  change to `@vitest-agent/sdk`. Removing two `agent` subcommands is a
  breaking change to `@vitest-agent/cli`. Both ship as majors with
  changesets.
- A Vitest script under a name with no `test` in it (`pnpm run ci`) is not
  prefixed on Claude Code, because the `if` rule never starts the hook. A
  subagent's run there falls back to the session's main agent through the
  reporter's lookup. This gap is deliberate: the rule saves a `node` start
  on every other Bash call.
- Copilot gets no attribution from this change. The Copilot build does not
  ship the hook, and Copilot's SessionStart registers no agent, so the
  reporter's host-session lookup finds no main agent either and the run is
  `system`; see [Limitation: Copilot sessions carry no agent
  attribution](../limitations/copilot-sessions-carry-no-agent-attribution.md).
  Once Copilot registers a main agent, shipping the hook there is a config
  change: its Copilot branch is already in the source.
- The hook calls no CLI, so `va_cli` resolution is off the per-Bash path.
- A run in a shell that has neither the plugin's session values nor a host
  session variable, such as CI or a person at a terminal, is still `system`.

## Related

- [Decision 82 — Session Values Through pluginfinity Session Env](82-session-values-through-pluginfinity-session-env.md)
- [Decision 87 — Ranked Carrier Package Graph](87-ranked-carrier-package-graph.md)
- [Interface: hook environment contract](../interfaces/hook-env-contract.md)
- [Module: the agent plugin](../modules/claude-code-plugin.md)
- [Module: @vitest-agent/cli](../modules/cli.md)

[^attribute-run-hook]: `../../plugin/hooks/pre-tool-use/attribute-run.ts`
[^attribute-command]: `../../plugin/hooks/lib/vitest-agent/attribute-command.ts`
[^pluginfinity-config]: `../../plugin/pluginfinity.config.ts`
[^start-tdd-sh]: `../../plugin/hooks/subagent/start-tdd.sh`
[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^resolve-run-attribution]: `../../packages/plugin/src/utils/resolve-run-attribution.ts`
[^data-reader]: `../../packages/engine/src/services/DataReader.ts`
[^failure-code]: `../../packages/cli/src/lib/failure-code.ts`
[^layers-json]: `../../layers.json`
