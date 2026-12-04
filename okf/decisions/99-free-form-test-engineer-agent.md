---
type: Decision
title: A free-form test engineer agent beside the gated TDD agent, tracked but not gated
description: "The agent plugin ships a second agent, test-engineer, for testing work that is not test-first. The subagent hooks register it so its Vitest runs are attributed to it, every TDD guard and recorder stays silent for it, and its rule against weakening a test without reporting it is wording in the agent body that no hook enforces."
status: draft
tags: [architecture, tdd, dx, testing]
generated:
  by: okfit/claude-code
  at: 2026-12-04T21:45:35Z
sources:
  - id: test-engineer-agent
    resource: ../../plugin/agents/test-engineer.md
    title: The test-engineer agent
  - id: common-sh
    resource: ../../plugin/hooks/lib/vitest-agent/common.sh
    title: va_tracked_agent and va_is_tdd_agent
  - id: start-tdd-sh
    resource: ../../plugin/hooks/subagent/start-tdd.sh
    title: SubagentStart registers both agents
  - id: stop-tdd-sh
    resource: ../../plugin/hooks/subagent/stop-tdd.sh
    title: SubagentStop ends both agents and hands off for tdd-task only
  - id: bash-tdd-sh
    resource: ../../plugin/hooks/pre-tool-use/bash-tdd.sh
    title: The tdd-task flag, snapshot and config denies
  - id: test-quality-sh
    resource: ../../plugin/hooks/post-tool-use/test-quality.sh
    title: The test_weakened recorder
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
    title: Session-start context, which names both agents
  - id: tdd-skill
    resource: ../../plugin/skills/tdd/SKILL.md
    title: The tdd skill sends work that is not test-first to test-engineer
  - id: test-engineer-hooks-bats
    resource: ../../plugin/__test__/test-engineer-hooks.bats
    title: Pins what the hooks do and do not do for test-engineer
  - id: issue-833
    resource: https://github.com/spencerbeggs/vitest-agent/issues/833
    title: "Agent plugin: a general testing agent beside tdd-task"
x-okfit-integrity:
  generated:
    body: 5a232082fb2722fe
---

# A free-form test engineer agent beside the gated TDD agent, tracked but not gated

## Context

The agent plugin had one agent, `tdd-task`. It runs red-green-refactor,
and hooks bind each phase to recorded evidence. Much testing work has no
red phase: a review of a suite, tests for code that already exists, a
failing or flaky test, coverage to raise, a change to projects or tags.
The main agent did that work itself, without the plugin's
context[^issue-833].

Since [Decision 97](./97-shell-runs-first-class.md) only the TDD agent is
gated, and a run from any agent is recorded. Since [Decision
90](./90-bash-run-attribution.md) a tracked subagent's shell runs are
attributed to the subagent. Both left room for an agent that the plugin
tracks and does not gate.

## Decision

**The plugin ships a second agent, `vitest-agent:test-engineer`.** It
takes one piece of testing work that is not test-first and ends with the
work done, or with findings, and a report[^test-engineer-agent]. It has no
phase gates, opens no TDD task and has no TDD lifecycle tool. It preloads
the `operating-vitest-agent` and `writing-tests` skills, runs on the
session's model (`model: inherit`), and ships to Claude Code only.

**The line between the two agents is the red phase.** A feature, a bug
fix in production code or a behavior change is built test-first by
`tdd-task`. `test-engineer` changes nothing for such work and hands it
back to the main agent for the `tdd` skill. The session-start context
and the `tdd` skill tell the main agent which agent takes which
work[^session-start-sh][^tdd-skill].

**The hooks track it and do nothing else for it.** `va_tracked_agent` in
`common.sh` names the agents the subagent hooks act for, `tdd-task` and
`test-engineer`[^common-sh]. `SubagentStart` registers either one and
writes its state file, so the `attribute-run` hook attributes its Vitest
runs to it[^start-tdd-sh]. `SubagentStop` ends either
one[^stop-tdd-sh]. `va_is_tdd_agent` still matches `tdd-task` alone, and
everything that is TDD asks it:

- the `<tdd_session>` block at `SubagentStart` and the `tdd_handoff` note
  at `SubagentStop`
- the `bash-tdd.sh` and `tdd-restricted.sh` guards[^bash-tdd-sh]
- the `tdd-artifact.sh` and `test-quality.sh` recorders[^test-quality-sh]

A bats suite pins each of these as silent for `test-engineer`, and runs
the same payload as `tdd-task` first to show the hook acts
there[^test-engineer-hooks-bats].

**Its rule against weakening a test is wording only.** The agent body
forbids making a failing test pass by a skip, a looser assertion, an
unread snapshot update or an exclusion, unless the report lists it under
"Weakened tests". The body states that no hook checks
this[^test-engineer-agent].

## Alternatives rejected

- **Leave the work with the main agent.** That was the state before. The
  main agent starts without the run history, the MCP tool guidance or the
  `writing-tests` pages in its context[^issue-833].
- **Widen `tdd-task` to take this work.** Its gates need a failing test
  before production code. A review, a coverage gap or a flaky test has no
  red phase, so a phase transition would have no evidence to cite.
- **Leave the new agent untracked.** An untracked subagent's shell
  carries the session's ids, so its runs are attributed to the main
  agent. The issue asked for its runs to be attributed like any tracked
  subagent's[^issue-833].
- **Apply the `tdd-task` guards to it.** `bash-tdd.sh` denies `-t`,
  `--bail`, `-u` and a config edit that adds `coverage.exclude`,
  `setupFiles` or `globalSetup`[^bash-tdd-sh]. Diagnosing one failing test
  and changing test configuration are this agent's work. Those denies
  protect phase evidence, and this agent produces none.
- **Record `test_weakened` for it.** `test-quality.sh` writes a TDD
  artifact, which belongs to a TDD task[^test-quality-sh]. This agent
  opens no task, so the artifact would have nothing to bind to.
- **Enforce the weakening rule with a new hook.** The rule is to report a
  weakening, not to avoid one, because a weakening is sometimes the right
  call. The report is the agent's last message, which no tool hook sees.

## Consequences

- A weakened test that the agent leaves out of its report is not
  detected. A reader of a `test-engineer` report relies on the agent's
  own "Weakened tests" section.
- The `agents` table gains rows of type `claude-code-test-engineer`, and
  the subagent's session row carries the agent type `test-engineer`.
- `va_tracked_agent` is the one list of tracked agents. A new agent that
  runs tests is added there, and gains attribution without any guard.
- `subagent/start-tdd.sh` and `subagent/stop-tdd.sh` keep their names and
  now act for both agents.
- Copilot gets neither agent. Its MCP server cannot see the project, so
  the test engineer would have no record to work from. See [Limitation:
  The Copilot MCP server cannot locate the
  project](../limitations/copilot-mcp-server-cannot-locate-the-project.md).

## Related

- [Decision 97: A shell Vitest run and run_tests are both first class; only the TDD agent is gated](./97-shell-runs-first-class.md)
- [Decision 90: Retire the Sidecar; a Module Hook Attributes Subagent Runs](./90-bash-run-attribution.md)
- [Decision 89: One Preloaded TDD Protocol Skill; a Topic Is a Reference Page, Not a Skill](./89-plugin-skill-granularity.md)
- [Decision D13: MCP permits, agent restricts](./d13-mcp-permits-agent-restricts.md)
- [Module: the agent plugin](../modules/claude-code-plugin.md)

[^test-engineer-agent]: `../../plugin/agents/test-engineer.md`
[^common-sh]: `../../plugin/hooks/lib/vitest-agent/common.sh` (`va_tracked_agent`, `va_is_tdd_agent`)
[^start-tdd-sh]: `../../plugin/hooks/subagent/start-tdd.sh`
[^stop-tdd-sh]: `../../plugin/hooks/subagent/stop-tdd.sh`
[^bash-tdd-sh]: `../../plugin/hooks/pre-tool-use/bash-tdd.sh`
[^test-quality-sh]: `../../plugin/hooks/post-tool-use/test-quality.sh`
[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^tdd-skill]: `../../plugin/skills/tdd/SKILL.md`
[^test-engineer-hooks-bats]: `../../plugin/__test__/test-engineer-hooks.bats`
[^issue-833]: <https://github.com/spencerbeggs/vitest-agent/issues/833>
