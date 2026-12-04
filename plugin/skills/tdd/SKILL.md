---
name: tdd
argument-hint: "<goal>"
description: >-
  Use when the user asks for a feature, a bug fix or a behavior change that the project's Vitest suite can test, or
  runs /vitest-agent:tdd <goal>, to hand the work to the tdd-task agent and follow its progress.
targets:
  copilot: false
---

# TDD: dispatch the tdd-task agent

This page is for the main agent. Do not run the red-green-refactor cycle yourself: the `{{agent tdd-task}}` agent has the MCP tools and the protocol that bind each phase to its evidence. Your part is to dispatch it, relay its progress, and clean up.

**Use this page only for work built test-first:** a feature, a bug fix or a behavior change. Reviewing tests, adding tests to code that already exists, a failing or flaky test, raising coverage and changing the test configuration have no red phase. Dispatch `{{agent test-engineer}}` for those, with the task in the launch prompt.

## Dispatch

Start `{{agent tdd-task}}` as a plain background subagent:

- `subagent_type: "{{agent tdd-task}}"`
- `run_in_background: true`
- no `name` and no team argument
- the user's goal in the launch prompt

The SubagentStart hook gives the subagent its `chatId` and a `runId` for this dispatch, so the launch prompt needs neither.

**Dispatch it as a subagent, never as a named teammate.**

- An unnamed background subagent is registered under this session and shares its `conversation_id`. The test runs and edits it makes are recorded under this session, where its task is opened, so the phase gates find their evidence.
- A named teammate is an independent session with its own `conversation_id` and no parent link. Its task opens under one session and its artifacts land under another. Every `tdd_phase_transition_request` then denies with `missing_artifact_evidence`.

### If you must dispatch a named teammate

A named teammate is not started as this session's subagent, so do not rely on the hook for its `chatId`. Supply one in the launch prompt:

1. Call `inventory (kind: session)({ agentKind: "main", limit: 1 })` and take `chat_id` from the first row as `chatId`.
2. Make a `runId` that no earlier dispatch used, such as `` `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` ``.
3. Pass `goal`, `chatId` and `runId` in the launch prompt.

Two mitigations then cover the split between the task and its artifacts:

1. **The conversation fallback, which is automatic.** The artifact recorder also looks for an open task among sessions that share the teammate's `conversation_id`. The newest open task wins, and a task opened by a main session is preferred when several are open. It works only when `conversation_id` is set for both sessions, which depends on how each session was registered.
2. **An explicit task id, as the last resort.** Set `VITEST_AGENT_TDD_TASK_ID=<tddTaskId>` in the teammate's environment. Every artifact is then written straight to that task's open phase, and neither session resolution nor the fallback runs. Use it only when a `tdd_phase_transition_request` denial's `remediation.hint` says artifacts landed under "a different session of this conversation".

## Follow the progress

The subagent calls `tdd_progress_push` at each milestone, and the server stores every event. No event is delivered to you: the server cannot send the channel notification Claude Code listens for, so no `<channel source="mcp">` tag ever arrives. Do not wait for one.

**Read the subagent's narration.** It narrates each milestone in plain text. Relay each one to the user in a short sentence:

| Milestone | Events | Tell the user |
| --- | --- | --- |
| Goals found | `goals_ready`, `goal_added` | The goals, or the new one |
| A goal or behavior starts | `goal_started`, `behavior_started`, `behavior_added` | Which one is active, with its `[G<n>.B<m>] <behavior>` label |
| A phase changes | `phase_transition` | The behavior and its new phase |
| A behavior or goal finishes | `behavior_completed`, `goal_completed` | That it is done. For a goal, name its finished behaviors |
| A behavior or goal is abandoned | `behavior_abandoned`, `goal_abandoned` | The `reason` |
| The run is blocked | `blocked` | The `reason` and the `failureSignatureHash`. Say this at once, even mid-narration |
| The run ends | `session_complete` | The outcome (`succeeded`, `blocked` or `abandoned`) and the goals covered |

**Poll when the narration is quiet**, or before you report status. `tdd_task (action: get)(id)` returns the whole tree of goals and behaviors with the current phase. `tdd_task (action: resume)(id)` returns only a short status summary. The background completion notification tells you the dispatch has finished.

## Clean up

The run is over when the completion notification arrives, or when `tdd_task (action: get)` shows the task ended.

- A plain background subagent finishes by itself.
- Stop a named or persistent agent with `TaskStop`, and any agent you end early. Do not leave a dispatched agent idle once you have its result.
- When the goal is complete, squash its `tdd(<goalId>:*)` commits into one conventional commit whose type (`fix`, `feat`, `refactor`, `test`) says what the goal delivered.

If the session has terminal-automation tools, such as an iTerm integration, you may give the run its own pane and tidy it afterwards. This is optional. Never let it delay the TDD work.
