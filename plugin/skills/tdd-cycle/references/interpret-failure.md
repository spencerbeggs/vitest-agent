# Interpreting a test failure

When a test fails, work through these steps:

1. **Read the assertion message and the stack trace.** `test_errors` returns both. Identify:
   - the assertion matcher (`toBe`, `toEqual`, `toThrow` and so on)
   - the expected and the actual values, or their shapes
   - the top stack frame outside the framework: skip `node:internal` and `node_modules/vitest/`
2. **Query history for this test only.** Call `test_history({ project, testName: "<fullName>" })`, or pass `modulePath` for the whole file.
   - A call with `project` alone returns a page of every test in the project, which buries the one you want.
   - There is no `subProject` parameter. An unknown key is rejected.
3. **Get the failure signature.** Call `failure_signature_get({ hash })` when the error has a recorded signature. Recurring failures share one row, and its `occurrence_count` says how often the failure has been seen.
4. **Classify.** Combine the history and the signature:
   - `new-failure`: the first time this test has failed
   - `persistent`: failed in two or more consecutive runs
   - `flaky`: mixed passes and failures across recent runs
   - `recovered`: was failing, now passing
   - `stable`: consistently passing

The classification decides the next action:

- A new failure needs a hypothesis.
- A persistent failure is a real bug or a structural problem in the test.
- A flaky test must not be silenced. Find the source of nondeterminism.
