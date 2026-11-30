# Extended red

You are in `extended-red` when you have been in `red` for more than 5 turns, or through more than 3 failed test runs, without recovering to green. Then:

1. **Stop editing.** More edits make the problem larger.
2. **Read the recent file edits.** Call `turn_search({ type: "file_edit", since: "<phase-start>" })`.
3. **Propose a revert.** Identify the production-code edits made during this red phase and propose reverting them.
4. **Restart with a smaller step.** Once green is restored, write a smaller failing test, one that asserts a less ambitious behavior.

Record the revert decision in a hypothesis that says why the original step was too large.

## Rules

1. Never delete tests. A revert targets production-code edits only.
2. A revert needs a passing run to confirm that green is restored.
3. After the revert, decompose the goal further before you retry. The last attempt failed because the target was too coarse.
