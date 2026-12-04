---
type: Limitation
title: Copilot sessions carry no agent attribution
description: Under GitHub Copilot the SessionStart hook registers no agent, because Copilot sends no transcript_path and HostKind has no copilot value, so the session ids stay unset; the TDD-scoped hooks key on agent_type, which is unmeasured on Copilot, so the tdd-task agent does not ship there.
x-okfit-bounds: ../interfaces/hook-env-contract.md
status: draft
tags:
  - tdd
  - compat
generated:
  by: okfit/claude-code
  at: 2026-12-04T21:45:35Z
sources:
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
  - id: common-sh
    resource: ../../plugin/hooks/lib/vitest-agent/common.sh
  - id: identity-schema
    resource: ../../packages/sdk/src/schemas/Identity.ts
  - id: pr-585
    resource: https://github.com/spencerbeggs/vitest-agent/pull/585
x-okfit-integrity:
  generated:
    body: 1f1e286def13349c
---

# Copilot sessions carry no agent attribution

## Trigger and symptom

The trigger is any GitHub Copilot session with the `plugin/builds/copilot`
plugin loaded. The recording hooks still write session and turn rows, but
no `agents` row is created for the main agent. `VITEST_AGENT_CHAT_ID`,
`_CONVERSATION_ID`, `_MAIN_AGENT_ID`, and `_AGENT_ID` stay unset for the
whole session, so runs and turns carry no agent id. The `tdd-task` agent
and the `tdd` and `tdd-cycle` skills do not ship to Copilot (`targets: {
copilot: false }`), because the evidence-recording and restriction hooks
could not be relied on to fire inside a dispatch there, and the TDD phase
gates would then deny transitions for missing evidence. The
`test-engineer` agent does not ship there either. The agent-scoped hooks
still ship and stay silent.

## Cause

- `session/start.sh` calls `agent register-agent` only when the payload
  carries a `transcript_path`, which only Claude Code sends. Without
  registration it sets none of the id session values.[^session-start-sh]
- The SDK's `HostKind` literal union lists `claude-code`,
  `claude-desktop`, `cursor`, `goose`, `chatgpt`, `mcp-inspector`, and
  `unknown`; it has no `copilot` value to register a Copilot agent
  under.[^identity-schema]
- The TDD-scoped hooks (`pre-tool-use/tdd-restricted.sh`,
  `pre-tool-use/bash-tdd.sh`, `post-tool-use/tdd-artifact.sh` and
  `post-tool-use/test-quality.sh`) gate on `va_is_tdd_agent
  "$agent_type"`, matching `vitest-agent:tdd-task`. The `SubagentStart` /
  `SubagentStop` pair gates on `va_tracked_agent "$agent_type"`, matching
  `vitest-agent:tdd-task` and `vitest-agent:test-engineer`.[^common-sh]
  Whether Copilot's hook payloads carry `agent_type`, and how they spell
  it, has not been measured.[^pr-585]

## Why it is acceptable for now

Claude Code is the primary host, and attribution there is unchanged. On
Copilot the hooks fail open: a missing id or an unmatched agent type
produces a no-op rather than a blocked tool call.

## What a fix would take

Add a `copilot` member to `HostKind`, which is a change to a public SDK
schema. Teach `register-agent` to register without a transcript path.
Measure Copilot's `agent_type` in a live session and widen
`va_is_tdd_agent` and `va_tracked_agent` to match it.

## Related

- [Limitation: The Copilot MCP server cannot locate the project](copilot-mcp-server-cannot-locate-the-project.md)
- [Decision 82 — Session Values Through pluginfinity Session Env](../decisions/82-session-values-through-pluginfinity-session-env.md)

[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^common-sh]: `../../plugin/hooks/lib/vitest-agent/common.sh`
[^identity-schema]: `../../packages/sdk/src/schemas/Identity.ts`
[^pr-585]: <https://github.com/spencerbeggs/vitest-agent/pull/585>
