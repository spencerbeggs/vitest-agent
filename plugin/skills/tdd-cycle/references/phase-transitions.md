# Phase transitions

Every transition goes through `tdd_phase_transition_request`. This page holds what the tool checks, the two moves that cross behaviors, what a `bats` run proves, and what to do when artifacts land under another session.

## The call

| Field | Required | Meaning |
| --- | --- | --- |
| `tddTaskId` | yes | The id `tdd_task (action: start)` returned |
| `goalId` | yes | The goal, which must be `in_progress` |
| `requestedPhase` | yes | The phase to enter |
| `behaviorId` | for a behavior | The behavior being transitioned. Only a `spike` at the top of the objective has none |
| `citedArtifactId` | no | Omit it. The tool resolves the newest matching artifact for the session |
| `citedArtifactKind` | no | The artifact kind to look up. The default is the kind the transition requires |

- `spike→red` needs no artifact, so neither an id nor a kind applies.
- An accepted result echoes `citedArtifactId` and `citedArtifactSource`, so you can see which row was used. The source is `explicit-id`, `explicit-kind`, `transition-derived` or `none`.
- When a transition is accepted with a `behaviorId` and the behavior is `pending`, the tool promotes the behavior to `in_progress` in the same call. Call `tdd_behavior (action: update)` only for the final `done` or `abandoned`.

## What the tool checks

A denial carries a typed `denialReason` and a `remediation`. Read the remediation, do what it says, and request again.

**Goal.** `goalId` must exist and the goal must be `in_progress`. The denial reasons are `goal_not_found` and `goal_not_in_progress`.

**Behavior**, when `behaviorId` is supplied. The behavior must exist and belong to the named goal. The denial reasons are `behavior_not_found` and `behavior_not_in_goal`.

**Evidence.** The cited `test_failed_run` must meet three conditions:

1. It was recorded in the current phase: its `phase_id` matches the open phase. A test first written in an earlier phase, such as a spike, and run again inside red is fine.
2. Its test was written in this session.
3. For `red→green`, the test was not already failing on main.

**Behavior match.** The artifact's `behavior_id` must equal the requested `behaviorId` on these transitions only:

- `red→green`
- `green→refactor`

It is not enforced on `refactor→red` or `red.triangulate→green`. `red.triangulate→green` also waives condition 1.

**Green cannot be skipped.** `red→refactor`, `red.triangulate→refactor` and `spike→refactor` are always denied with `refactor_without_passing_run`, whatever artifact is cited. A valid `test_passed_run` left over from another behavior's cycle does not change that. Request `red→green`, citing a `test_failed_run`, and then `green→refactor`, citing the `test_passed_run` that follows.

## Two moves that cross behaviors

Request each in one call, with `citedArtifactId` omitted so the tool finds the row.

**Triangulation: one implementation satisfies several behaviors.** Only the first behavior's test really fails. The later ones pass as soon as the shared code lands, so they can never produce their own `test_failed_run`.

1. Enter `red.triangulate`, not `red`, for each behavior in the batch.
2. For each later member, request `red.triangulate→green` with that member's `behaviorId`.
3. The tool resolves the batch's real failing run, from an earlier member, and accepts it.

The kind, specific-test, session and not-already-failing-on-main checks still apply, so the batch must have produced at least one real failing run. Do not skip green with a `red→refactor` request: it is denied, and it would leave no `green` phase row.

**The next behavior.** Request `refactor→red` once, with the new `behaviorId`. The prior behavior's `test_passed_run` is resolved and accepted, because this transition's evidence is the cycle that just finished. Do not request `refactor→red` with no `behaviorId` and then rebind with `red→red`.

## A `bats` run as evidence

A shell hook's only tests may be `.bats` files. A `bats` run through Bash records an artifact from the command's exit code, as a Vitest run does.

These commands count as a `bats` run:

- `bats <path>`, at the start of the command or after `&&`, `;` or `|`
- `pnpm exec bats <path>`, `npx bats <path>`, `bunx bats <path>`
- a package script whose name contains `bats`, such as `pnpm run test:bats`, `npm run test:bats`, `bun run test:bats` or `yarn test:bats`

`bats --version` runs no tests and records nothing.

The artifact differs from a Vitest one in two ways:

- It has no test case, because the database holds no test-case row for a `bats` test.
- It is marked as the `bats` suite.

The tool accepts a `bats` artifact for `red→green` and `green→refactor`. It checks that the artifact's `phase_id` matches the open phase, and skips the written-in-this-session check, which needs a test case. A Vitest artifact with no test case is still denied with `missing_artifact_evidence`.

## Artifacts recorded under another session

An artifact is attached to a phase, and the phase to a task. The recorder finds your open task by walking up from the session your hooks run in to its parent session.

- An unnamed background subagent has a parent link to the session that dispatched it, so the walk always finds the task.
- A detached session has no parent to walk to. A named-teammate dispatch is one.

Two mitigations exist:

1. **The conversation fallback, which needs no action.** When the walk finds nothing, the recorder also considers open tasks of sessions that share this session's `conversation_id`. If your session and the one that opened the task share a conversation, evidence binding works as usual.
2. **An explicit task id, only after a denial that names the problem.** A denial whose `remediation.hint` says artifacts were recorded "under a different session of this conversation" means the fallback did not find your task. Usually `conversation_id` was never set for one of the two sessions. Set `VITEST_AGENT_TDD_TASK_ID=<tddTaskId>` in your environment, using your own `tddTaskId`. The artifact hook then writes each artifact straight to that task and skips session resolution.

Do not set the variable before such a denial. It overrides the resolution that normally gets this right.
