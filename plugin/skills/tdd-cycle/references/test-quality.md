# Test quality

Apply these five heuristics to a test you just wrote, before you run it, and to any test that passed too easily. Each one that triggers needs a closer look.

1. **The test imports the SUT but asserts only on mock return values.** A test that mocks the SUT's collaborators and then asserts that the SUT returns what the mocks returned tests the mock framework. Restructure it so the assertions land on values the SUT transforms, not values it passes through.
2. **The test body has no `expect` on data the SUT returned.** A test that asserts only on mocks (`expect(mockFn).toHaveBeenCalledWith(...)`) tests the call shape, not the behavior. Add an assertion on the SUT's return value.
3. **The test name matches `/should call/` or `/should return what mock returns/`.** Rename it to describe the observable outcome, by the name rules in this skill's `SKILL.md`.
4. **The test was created after the production code it claims to test.** Check the order of the recorded file edits. A test edited after the production file in the same cycle was written to match the implementation, so it cannot fail when the implementation is wrong. This is the strongest of the five signals.
5. **The new test's coverage delta is zero.** It duplicates an existing test, or asserts something the type system already enforces. Re-evaluate it.

## What the hook checks, and what it leaves to you

A PostToolUse hook scans every test-file edit this agent makes. It records a `test_weakened` artifact when the edit contains one of these tokens:

- `it.skip`, `it.todo`, `it.fails`, `it.concurrent`
- the `test.*` and `describe.*` forms of the same
- `.skipIf`, `.todoIf`

The hook detects none of the five heuristics:

- Heuristics 1, 2 and 4 are yours to check after every test you write.
- Heuristic 3 is a manual review of the name.
- Heuristic 5 needs a coverage run.
