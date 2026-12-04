---
type: Decision
title: A shell Vitest run and run_tests are both first class; only the TDD agent is gated
description: "The agent plugin no longer tells an agent to run tests through the run_tests MCP tool. A shell vitest run and run_tests are both recorded and attributed to the session, and run_tests is offered for its structured result. Inside the tdd-task agent the flag denies and the run_tests reminder stay, because phase evidence depends on them."
status: stable
tags: [architecture, tdd, dx, mcp]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
    title: Session-start context, which says both ways of running are recorded
  - id: test-run-sh
    resource: ../../plugin/hooks/post-tool-use/test-run.sh
    title: The note after a failed shell run
  - id: operating-skill
    resource: ../../plugin/skills/operating-vitest-agent/SKILL.md
    title: Fact 1 of the operating-vitest-agent skill
  - id: bash-tdd-sh
    resource: ../../plugin/hooks/pre-tool-use/bash-tdd.sh
    title: The tdd-task flag denies and the run_tests reminder
  - id: bash-tdd-bats
    resource: ../../plugin/__test__/bash-tdd.bats
    title: Pins that a shell run outside tdd-task gets no context
  - id: resolve-run-attribution
    resource: ../../packages/plugin/src/utils/resolve-run-attribution.ts
    title: Attribution of a run from the environment or the host session
  - id: issue-812
    resource: https://github.com/spencerbeggs/vitest-agent/issues/812
    title: Stop steering every test run through run_tests; keep the TDD gates
  - id: pr-827
    resource: https://github.com/spencerbeggs/vitest-agent/pull/827
    title: Stop steering shell test runs toward run_tests
x-okfit-integrity:
  generated:
    body: 2835c6b0696060a7
  verified:
    by: human:spencer
    at: 2026-12-04T21:02:48Z
    content: 9c4fa3d7c2c5a266
verified:
  - by: human:spencer
    at: 2026-12-04T21:02:48Z
---

# A shell Vitest run and run_tests are both first class; only the TDD agent is gated

## Context

The reporter records a run however Vitest is started, so a shell `vitest
run` already lands in the database. Through plugin 6 three texts still
presented the MCP runner as the required way to run tests: the
session-start context, the once-per-session note after a failed shell run,
and fact 1 of the `operating-vitest-agent` skill. Each told an agent to use
`run_tests` and keep the shell for a `bats` suite or a missing flag. That
added friction for little gain[^issue-812].

Two 7.0 changes removed the remaining reasons to prefer one path. A shell
run is attributed to the session's agent without a rewrite
([Decision 90](./90-bash-run-attribution.md)). Coverage is asked for the
same way on both paths, `--coverage` in the shell and `coverage: true` on
`run_tests` ([Decision 96](./96-coverage-opt-in-run.md)).

## Decision

**Both ways of running tests are first class.** The session-start context,
the failed-run note and the operating skill now say that a shell `vitest`
run and `run_tests` are both recorded and both attributed to the session.
An agent runs tests whichever way fits the
task[^session-start-sh][^test-run-sh][^operating-skill].

**`run_tests` is offered, not required.** Its advantage is the structured
result: nothing has to be parsed from output. The texts say that and no
more.

**An agent outside TDD gets no corrective context.** A plain `pnpm vitest
run` from a session with no `tdd-task` agent passes through the PreToolUse
hooks with nothing added. A bats test pins this[^bash-tdd-bats].

**The TDD gates stay as they were.** `pre-tool-use/bash-tdd.sh` acts only
inside the `vitest-agent:tdd-task` agent. It still denies `-u` / `--update`,
`--reporter=silent`, `--bail`, `-t` / `--testNamePattern`, `--last-failed`
and `--since-last-run`, and it still adds the `<run_tests_nudge>` reminder
there[^bash-tdd-sh]. The `tdd-cycle` skill is unchanged.

**Attribution is the same on both paths.** A run from the main agent's
shell on Claude Code carries `actor_type = agent` with the session's agent
and conversation ids, as a `run_tests` run does. The ids reach the shell
through the session env, the `attribute-run` hook covers a tracked
subagent, and the reporter falls back to the host
session[^resolve-run-attribution][^pr-827].

## Alternatives rejected

- **Keep steering to `run_tests` everywhere.** The steering text cost
  context in every session and corrected a choice that had no wrong answer.
  The run is recorded either way.
- **Drop the reminder inside `tdd-task` too.** Phase evidence from a shell
  run is the exit code of the whole command, and a pipe replaces it. A
  `run_tests` result names the tests and their states. The reminder still
  earns its place in that one agent.
- **Drop the flag denies.** Each denied flag weakens the signal a phase
  transition relies on: a rewritten snapshot, a hidden failure, a skipped
  test. They protect evidence, not a preferred tool.
- **Deny shell Vitest runs so every run is structured.** A deny breaks
  scripts that wrap Vitest (`pnpm test`, `turbo run test`), bats suites and
  flags `run_tests` does not take.

## Consequences

- Shell runs and MCP runs appear in the same history. A reader cannot
  assume a recorded run came from `run_tests`.
- A shell run reports only what its output shows. An agent that wants the
  structured result reads it back with `test_status` or `test_errors`, or
  reruns with `run_tests`.
- On GitHub Copilot a shell run is recorded but attributed to `system`,
  because a Copilot session registers no agent. See [Limitation: Copilot
  sessions carry no agent
  attribution](../limitations/copilot-sessions-carry-no-agent-attribution.md).
- Issue 812 also asked which hooks pluginfinity's newer features could
  replace. That review is not part of this choice.

## Related

- [Decision 90 — Retire the Sidecar; a Module Hook Attributes Subagent Runs](./90-bash-run-attribution.md)
- [Decision D13 — MCP permits, agent restricts](./d13-mcp-permits-agent-restricts.md)
- [Module: the agent plugin](../modules/claude-code-plugin.md)
- [Interface: hook environment contract](../interfaces/hook-env-contract.md)

[^issue-812]: <https://github.com/spencerbeggs/vitest-agent/issues/812>
[^pr-827]: <https://github.com/spencerbeggs/vitest-agent/pull/827>
[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^test-run-sh]: `../../plugin/hooks/post-tool-use/test-run.sh`
[^operating-skill]: `../../plugin/skills/operating-vitest-agent/SKILL.md`
[^bash-tdd-sh]: `../../plugin/hooks/pre-tool-use/bash-tdd.sh`
[^bash-tdd-bats]: `../../plugin/__test__/bash-tdd.bats`
[^resolve-run-attribution]: `../../packages/plugin/src/utils/resolve-run-attribution.ts`
