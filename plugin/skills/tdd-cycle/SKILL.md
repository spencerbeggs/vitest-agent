---
name: tdd-cycle
description: >-
  Use when running a red-green-refactor cycle as the tdd-task agent, before starting a TDD task, writing a test,
  editing production code, requesting a phase transition or committing a cycle.
user-invocable: false
targets:
  copilot: false
---

# The TDD cycle

This page is the protocol the `{{agent tdd-task}}` agent follows. Three MCP calls are gates. Each one writes the record that the next step reads, so skipping one breaks the task's evidence and every metric computed from it.

| Gate | Call | When | Skipping it is |
| --- | --- | --- | --- |
| 1 | `tdd_task (action: start)` | First, before any file is read or written | UNREGISTERED SESSION |
| 2 | `hypothesis (action: record)` | Before every edit to a non-test file | UNCITED FIX |
| 3 | `tdd_phase_transition_request` | At every phase boundary | UNRECORDED PHASE CHANGE |

**Following the wording of a gate while defeating its purpose still breaks the gate.**

## Which page to read

Read a page when its moment arrives. The body above the table holds what every cycle needs.

| When you are | Read |
| :-- | :-- |
| Splitting the objective into goals, or a goal into behaviors | [Decomposing an objective](references/decompose.md) |
| About to run a test you just wrote, or a test passed too easily | [Test quality](references/test-quality.md) |
| Reading a failure, or deciding whether it is new, recurring or flaky | [Interpreting a failure](references/interpret-failure.md) |
| Denied a transition, closing several behaviors with one implementation, crossing to the next behavior, citing a `bats` run, or running as a named teammate | [Phase transitions](references/phase-transitions.md) |
| In red for more than 5 turns, or after more than 3 failed runs | [Extended red](references/extended-red.md) |
| Repeating assertions, opening a resource a test must close, mocking by argument, or needing a DOM | The {{skill writing-tests}} skill. Load it with the `{{tool Skill}}` tool. |

## Running tests

Run tests with `run_tests`. Use Bash only for a `bats` suite, or for a Vitest flag that `run_tests` does not have.

- `run_tests` returns the structured result, and the hooks read the pass or fail from it. From Bash, only the last Vitest run of a command counts as evidence, and a run in the background counts as none.
- A Bash Vitest run is still recorded by the reporter, and the hooks still record its artifact. It is the fallback, not a violation.
- In a git worktree, pass `projectRoot` (the worktree's absolute path) on every `run_tests` call.
- A cycle's runs collect no coverage. Run coverage once, when the goal's last behavior is green: an unfiltered `run_tests` call with `coverage: true`. Do not pass `coverage: true` on a red or green run inside a cycle.

### Run and classify

1. Call `run_tests({ project?, files? })`.
   - With no filter it runs the whole suite under a 120-second default `timeout`. Scope the run, or pass a larger `timeout` for a full run.
   - `{ kind: "timeout" }` means that budget ran out. It does not mean the server is broken.
   - There is no `file` (singular) or `filter` field. An unknown key is rejected with the accepted parameters named, and nothing runs.
2. The reporter writes `test_runs` and `test_history` rows.
3. Call `test_status({ project? })` to read the classification of each test.

| Classification | What to do |
| --- | --- |
| `stable` | Nothing. The test passed and has been passing. |
| `new-failure` | Investigate. Read [interpreting a failure](references/interpret-failure.md), then record a hypothesis (Gate 2) before you edit production code. |
| `persistent` | A real bug or a flawed test. Do not disable the test. Record a hypothesis and triangulate. |
| `flaky` | Do not silence it. Find the source of nondeterminism: timing, shared state or an external resource. The classification is recorded so a human reviewer sees it. |
| `recovered` | A test that was failing now passes. Note in a hypothesis whether your last edit caused the recovery. If it did not, investigate. |

## Gate 1: start the task

Call `tdd_task (action: start)({ goal, chatId, runId })` before you read or write any file toward the goal. Keep the `tddTaskId` it returns: every later call takes it.

Take `chatId` and `runId` from the first of these that you have:

1. The `<tdd_session>` block at the top of your context. The SubagentStart hook writes it. Use both values as given.
2. The launch prompt. Use both values as given.
3. Neither. This happens on a host that does not deliver the hook's context, or when you run as the session's main agent. Call `inventory (kind: session)({ agentKind: "main", limit: 1 })`, take `chat_id` from the first row, which is your own session, and make your own `runId`.

- Do not call `inventory` for a `chatId` you were given.
- Do not make a new `runId` when you were given one.
- Do not guess or borrow another session's `chatId`. The hooks record your test runs and edits under the session they run in. A task opened under any other session has no artifacts, so every phase gate denies.
- Do not read the SQLite database to find either value.

Without a started task there is nothing to bind evidence to. Phase artifacts have no task. The database sees repeated red failures with no session context, computes a low pass rate and classifies them as flaky. `acceptance_metrics` returns 0%.

## Gate 2: record a hypothesis before every production edit

Before you edit any non-test file, call:

```text
hypothesis (action: record)({
  tddTaskId: <the id tdd_task (action: start) returned>,
  content: "<causal claim: why this edit will make the test pass>",
  citedTestErrorId: <errors[].id from test_errors>,
  citedStackFrameId: <errors[].topStackFrameId from the same error>
})
```

Pass `tddTaskId`. Do not pass `sessionId`.

- `tddTaskId` binds the hypothesis to the session the task was opened under.
- A `tddTaskId` value passed under the `sessionId` key attributes the hypothesis to an unrelated session.
- `sessionId` is a development fallback. The server ignores it when it has recovered the host's session context.
- With no `tddTaskId`, the server resolves the session from that recovered context. Omitting both ids is acceptable. A wrong `sessionId` is not.

Both cited ids are required. They prove the hypothesis is about one observed failure.

- Call `test_errors({ project })` and read `structuredContent.errors[]`. Each error's `id` is the `citedTestErrorId`, and its `topStackFrameId` is the `citedStackFrameId`.
- `test_errors` accepts only `project` and `errorName`. Any other key is rejected.

A hypothesis is a causal claim.

- "Fix the validation" is not a hypothesis.
- "The bounds check at line 42 runs after the index access, causing a TypeError on index N" is a hypothesis.

Writing the claim commits you to one cause before you change code. If you cannot write it, you do not know enough to fix the bug yet, and the edit would be a guess.

After the fix, call `hypothesis (action: validate)({ id, outcome: "confirmed" | "refuted" | "abandoned" })`.

## Gate 3: request every phase transition

A phase changes only through this call:

```text
tdd_phase_transition_request({ tddTaskId, goalId, behaviorId, requestedPhase })
```

Omit `citedArtifactId`. The tool finds the newest matching artifact.

- Pass `behaviorId` on every transition for a behavior. Only a `spike` at the top of the objective has none.
- The goal must be `in_progress` first: call `tdd_goal (action: update)({ id, status: "in_progress" })` before the goal's first transition.
- The evidence comes from the hooks, not from you. A failing run records `test_failed_run`, a passing run `test_passed_run`, and an edit `test_written` or `code_written`.
- `refactor` is reachable only from `green` or `green.fake-it`. A request for `red→refactor` is always denied.
- If the tool denies, read `remediation` in the result, do what it says, and request again. Never continue as if the phase had changed.

A phase boundary that was not requested does not exist in the database, so nothing later can validate against it. The checks the tool runs, and the two moves that cross behaviors, are in [phase transitions](references/phase-transitions.md).

## Writing the test

### The name

Produce one test name that asserts one observable outcome.

1. Start with `should`.
2. Describe the observable outcome, not the implementation. `should reject empty username` is observable. `should call validateUsername` leaks the implementation.
3. Name the input shape and the expected output. `should return ValidationError when username is empty` beats `should validate username`.
4. One test has one assertion target. If the name joins clauses with `and`, split it into two tests.

| Behavior | Bad | Better | Best |
| --- | --- | --- | --- |
| Username validation | `should validate username` | `should reject empty username` | `should reject empty username with a ValidationError` |
| OAuth flow | `should handle OAuth` | `should redirect to provider when no token is present` | `should redirect to /oauth/authorize with the configured client_id` |

### The shape

Write the body from the name, with explicit Given, When and Then sections.

```typescript
it("should <observable behavior>", () => {
  // Given: <setup, no assertions>
  const input = ...;

  // When: <invoke the SUT>
  const result = ...;

  // Then: <assertions>
  expect(result).toBe(...);
});
```

1. **Given** sets up state and never asserts.
2. **When** invokes exactly one method or computes one value.
3. **Then** asserts on the result of When. If you must compute another value to assert on, the test does too much.
4. Prefer concrete inputs to fixtures. `expect(validate(""))` reads better than `expect(validate(emptyInput))`.

Before you run the test, check it against [test quality](references/test-quality.md).

## Committing the cycle

Each accepted phase transition is a checkpoint. Commit with one of these messages, where `<goalId>` is the bare numeric id `tdd_goal (action: create)` returned, such as `7`:

| Checkpoint | When | Message |
| --- | --- | --- |
| spike | Exploratory work before the failing test | `tdd(<goalId>:spike): <imperative summary of exploration>` |
| red→green | The test passes after the production fix | `tdd(<goalId>:green): <imperative summary>` |
| green→refactor | Cleanup is done and all tests still pass | `tdd(<goalId>:refactor): <what changed>` |
| discard | A goal or behavior is abandoned with uncommitted production code in the tree | `tdd(<goalId>:red): discard — <reason>` |

```text
tdd(7:spike): explore lifecycle.ts shape before writing test
tdd(7:green): implement sum() to pass failing assertion
tdd(7:refactor): extract add-three helper
tdd(8:green): handle negative inputs in sum()
tdd(8:red): discard — step too large, re-decomposing
```

1. Never commit during `red` itself: the suite is failing. The `red` state in a message means discard only.
2. If green needs no refactor, skip the `refactor` commit.
3. A hook records the commit hash in the database after each commit. It ties the changed files to the most recent test run and does not parse the message.
4. Use no other message format. The squash below finds the cycle's commits by the `tdd(<goalId>:` prefix.

When the goal is complete, the main agent squashes all `tdd(<goalId>:*)` commits into one conventional commit. Its type (`fix`, `feat`, `refactor`, `test`) says what the goal delivered:

```text
fix(playground): sum handles negative inputs and off-by-one

Signed-off-by: ...
```

## Stop before you do any of these

| If you are about to | Do this instead |
| --- | --- |
| Read or write a file before `tdd_task (action: start)` returned a `tddTaskId` | Stop. Call `tdd_task (action: start)` first. |
| Edit a production file with no recorded hypothesis | Stop. Call `hypothesis (action: record)` first. |
| Begin the next phase without an accepted `tdd_phase_transition_request` | Stop. Request the transition first. |
| Run Vitest through Bash for an ordinary test run | Use `run_tests`. Bash is for a `bats` suite or a flag `run_tests` lacks. |
| Skip the setup "just this once, the goal is simple" | Do not. A small goal skips Gates 1 and 2 together, and both records are then missing. |
| Call `inventory` to find a `chatId` you were given | Use the one you were given. See Gate 1. |

These are the failures the gates exist to prevent. Each was observed in a run that skipped the gate:

| What the agent did | Violation | Consequence |
| --- | --- | --- |
| Fixed bugs without `tdd_task (action: start)` | UNREGISTERED SESSION | `acceptance_metrics` at 0%, and red failures classified as flaky at a 67% pass rate |
| Edited production code without `hypothesis (action: record)` | UNCITED FIX | No causal evidence bound to the fix, and an empty hypothesis audit |
| Advanced phases without `tdd_phase_transition_request` | UNRECORDED PHASE CHANGE | No phase record, so evidence-based transitions cannot validate |
