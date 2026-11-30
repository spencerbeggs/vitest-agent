---
type: Decision
title: One Preloaded TDD Protocol Skill; a Topic Is a Reference Page, Not a Skill
description: The agent plugin keeps the TDD protocol in one skill, tdd-cycle, preloaded into the tdd-task agent, and files a topic as a reference page of the skill whose moment it shares; this replaces nine standalone TDD primitive skills and three standalone reference skills, taking the plugin from 18 skills to 7.
status: stable
tags:
  - tdd
  - dx
  - architecture
generated:
  by: okfit/claude-code
  at: 2026-11-29T22:28:34Z
sources:
  - id: plugin-claude-md
    resource: ../../plugin/CLAUDE.md
  - id: tdd-task-agent
    resource: ../../plugin/agents/tdd-task.md
  - id: tdd-cycle-skill
    resource: ../../plugin/skills/tdd-cycle/SKILL.md
  - id: tdd-skill
    resource: ../../plugin/skills/tdd/SKILL.md
  - id: operating-skill
    resource: ../../plugin/skills/operating-vitest-agent/SKILL.md
  - id: configure-skill
    resource: ../../plugin/skills/configure/SKILL.md
  - id: review-2026-11-29
    resource: review of the agent plugin against pluginfinity 0.5.0, relayed by the repository owner
    last_modified: 2026-11-29
verified:
  - by: human:spencer
    at: 2026-11-29T22:28:34Z
x-okfit-integrity:
  generated:
    body: a58922ad61ae32a2
  verified:
    by: human:spencer
    at: 2026-11-29T22:28:34Z
    content: 755b1c798f39f0ea
---

# One Preloaded TDD Protocol Skill; a Topic Is a Reference Page, Not a Skill

## Context

The plugin shipped 18 skills. Nine were TDD primitives (interpret a
failure, name a test, shape a test, verify test quality, run and classify,
record a hypothesis before a fix, commit a cycle, revert on extended red,
decompose a goal into behaviors), each its own skill so it could be reused
outside the TDD loop. The `tdd-task` agent preloaded all nine plus the
`tdd` skill. That earlier choice was never a concept in this bundle; the
old agent prompt called it "Decision D6", so this Decision supersedes
nothing here.

pluginfinity 0.5.0 introduced budgets for the skill listing and for agent
preloads, and a review on 2026-11-29 found the plugin over them on both
hosts: 15 model-invocable skills against a budget of 8, and a listing of
3,960 characters on Claude Code and 4,065 on Copilot against
3,000.[^review-2026-11-29] The count of 15 is checkable from the old
frontmatter (18 skills, three with `disable-model-invocation`); the
budgets and listing sizes are the review's figures. The review also
found:[^review-2026-11-29]

- The primitives took nine listing slots, though their real reader was
  `tdd-task`, which had them preloaded anyway.
- Their descriptions summarized steps, which invites an agent to act on
  the description in place of the body.
- Their "Reusable outside TDD" sections cited workflows the plugin does
  not have.
- `tdd` was preloaded into the subagent although most of it is the main
  agent's half, which the subagent never acts on.

## Decision

The TDD protocol is one skill, `tdd-cycle`, preloaded into `tdd-task`
(`skills:` in the agent, `user-invocable: false` on the
skill).[^tdd-task-agent] Its body holds what every cycle needs: the three
MCP gates, the test-run rule, test name and shape, and the commit rules.
Detail that belongs to one moment sits in five reference pages
(decomposition, test quality, failure interpretation, phase transitions,
extended red), which are not preloaded; the agent reads each when its
moment arrives.[^tdd-cycle-skill]

The rule behind it: a skill needs its own moment, invocation, or
audience. A topic is a reference page of the skill whose moment it
shares, not a skill of its own.[^plugin-claude-md] The same rule moved
three other skills:

- `debugging` and `coverage-improvement` are reference pages of
  `operating-vitest-agent`.[^operating-skill]
- `configuration` is a reference page of `configure`.[^configure-skill]

`tdd` is the main agent's half only: dispatch `tdd-task`, relay its
progress, clean up.[^tdd-skill]

The result is 7 skills, 5 of them model-invocable on Claude Code (`tdd`,
`tdd-cycle`, `operating-vitest-agent`, `test-discovery`, `ci-caching`).
The `tdd-task` preload is about 2,057 words (the built `tdd-cycle`
`SKILL.md`) where the ten preloaded skills had been about 5,389.

## Alternatives rejected

- **Keep the nine primitives and mark them non-model-invocable.** They
  would leave the listing, but the agent would still preload ten skills,
  and nine files would still have to be kept consistent. The review found
  three of them had already drifted from each other and from the source
  on `tddTaskId`.[^review-2026-11-29]
- **Shorten the descriptions only.** That reduces the listing's size but
  does not address the skill-count budget.

## Consequences

- Twelve skill names are removed (the nine primitives, `debugging`,
  `coverage-improvement`, `configuration`), so anything that invokes one
  by name stops resolving. It ships as a major of
  `@vitest-agent/ai-plugins`.
- `tdd-task` carries the `Skill` tool and a line telling it to load
  `tdd-cycle` when the preload is missing, which happens when it is
  started as a session's main agent.[^tdd-task-agent]
- The TDD agent and its two skills (`tdd`, `tdd-cycle`) set `targets: {
  copilot: false }` and do not ship to Copilot, which gets five skills.
- A new protocol topic goes in as a section or reference page of
  `tdd-cycle`. A new standalone skill has to justify a listing slot
  against the budget.

## Related

- [Module: vitest-agent agent plugin](../modules/claude-code-plugin.md)
- [Decision 80 — Build the Agent Plugin from One pluginfinity Source](80-build-the-agent-plugin-from-one-pluginfinity-source.md)
- [Decision 81 — ai-plugins as a release-only pnpm workspace](81-ai-plugins-as-a-release-only-pnpm-workspace.md)

[^plugin-claude-md]: `../../plugin/CLAUDE.md`
[^tdd-task-agent]: `../../plugin/agents/tdd-task.md`
[^tdd-cycle-skill]: `../../plugin/skills/tdd-cycle/SKILL.md`
[^tdd-skill]: `../../plugin/skills/tdd/SKILL.md`
[^operating-skill]: `../../plugin/skills/operating-vitest-agent/SKILL.md`
[^configure-skill]: `../../plugin/skills/configure/SKILL.md`
[^review-2026-11-29]: review of the agent plugin against pluginfinity 0.5.0, relayed by the repository owner, 2026-11-29
