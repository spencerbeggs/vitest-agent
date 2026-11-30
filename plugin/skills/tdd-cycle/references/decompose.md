# Decomposing an objective into goals, then behaviors

Given an objective such as `"add login validation"`, produce a small set of goals, then split each goal into behaviors. A goal is a coherent slice of the objective that can be tested as a unit. A behavior is one red-green-refactor cycle.

Decomposition is your job. No server tool does the splitting. Create each goal and behavior with its own `tdd_goal (action: create)` or `tdd_behavior (action: create)` call, so the ids you carry through phase transitions and progress events are persisted ids.

## Process

1. **Read the objective.** Decide what the user wants and what success looks like in observable terms.
2. **Identify goals.** Group related observable outcomes.
   - A typical objective has 1 to 5 goals: one if it is already atomic, three to five if it spans several concerns.
   - For each goal, call `tdd_goal (action: create)({ tddTaskId, goal: <text> })` and keep the returned `goalId`.
   - The field is `tddTaskId`, the id `tdd_task (action: start)` returned. It is not `sessionId`.
3. **For each goal, identify behaviors.** Call `tdd_behavior (action: create)({ goalId, behavior: <text>, suggestedTestName?, dependsOnBehaviorIds? })` for each one. Pass `dependsOnBehaviorIds` when a behavior cannot be tested until another passes.
4. **Push the progress events.** Push `goals_ready` after all goals are created. Push `behaviors_ready` for a goal after all its behaviors are created.

## What counts as one goal

A goal is **one coherent slice of the objective**. Test it with these questions:

- Could a reasonable person describe the slice in one sentence with no `and`?
- Does the slice span several inputs and outputs under one concern? "Validate the login form" covers empty, invalid, short and valid inputs under one concern.
- Would splitting the slice produce two pieces that share state or setup? If so, keep one goal with several behaviors.

Split a goal whose `and` links unrelated concerns:

- "Add login validation **and** rate-limit the endpoint" is two goals.
- "Validate empty, short, and valid passwords" is one goal with three behaviors.

## What counts as one behavior

A behavior is **one observable outcome** in one red-green-refactor cycle. Test it with these questions:

- Can it be one `it("should ...")` test name?
- Does the test have one assertion, or a tight set asserting one outcome?
- Would the production change be one small edit of 5 to 30 lines?

Split a behavior that contains `and`, or that implies several test files or several production changes. A clarifying clause is not a separator: "validate the password, distinct from the email check, against the policy" is one behavior.

Good:

- "throws RangeError when index >= array.length"
- "rejects empty token"
- "returns the cached value on second call within 5s"

Needs a split:

- "rejects empty token and accepts valid token" is two behaviors.
- "validates input and persists to DB and emits event" is three behaviors, probably under different goals.

## Rules

1. **Each behavior asserts one observable outcome.** Split one that contains a non-clarifying `and`.
2. **Encode data dependencies with `dependsOnBehaviorIds`.** Every id must belong to the same goal. An id from another goal is refused with a `BehaviorNotFoundError` result.
3. **A repeated create returns the existing row.** Calling `tdd_goal (action: create)({ tddTaskId, goal })` or `tdd_behavior (action: create)({ goalId, behavior })` again with the same values is an idempotent replay, so a retry after a transport failure is safe.
4. **Drop work with a status, not a delete.** A hook denies a goal or behavior delete from this agent. Call `tdd_goal (action: update)({ id, status: "abandoned" })` or `tdd_behavior (action: update)({ id, status: "abandoned" })`.
