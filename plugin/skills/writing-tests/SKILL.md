---
name: writing-tests
description: >-
  Use when writing or reviewing Vitest tests and you see the same assertions repeated across tests, a spy,
  server or temp file a test must clean up, a mock that depends on its arguments, tests that leak state or
  run slowly, parallel or sequential runs, or code that needs a DOM or custom environment.
---

# Vitest features a test suite should use

Vitest ships a feature for each problem below. A suite that skips them repeats assertion blocks, leaks state between tests and runs slower than it needs to. Use the feature when the situation in the table appears. Do not add one to a suite that does not have the problem.

**Check the project's Vitest version before you use an API.** Each page names the version that introduced it. The version is in the project's `package.json` or lockfile.

| When you see | Read |
| --- | --- |
| The same two or more `expect` calls in several tests | [Assertion helpers](references/assertion-helpers.md) |
| A spy, a stub, a server, a temp file or a connection that a test opens | [Resource cleanup](references/resource-cleanup.md) |
| A mock whose result depends on its arguments, or an `if` chain inside `mockImplementation` | [Conditional mocking](references/conditional-mocking.md) |
| A unit suite that is slow to start, or a test that passes alone and fails in the full run | [Isolation](references/isolation.md) |
| Tests that share a port, a directory or a database, or async tests that wait one after another | [Parallelism](references/parallelism.md) |
| Code under test that needs `window`, `document` or another runtime's globals | [Environments](references/environments.md) |

## Rules that hold across the pages

- **Follow the project's own helpers first.** Read `__test__/utils/` (or the project's equivalent) before you write a helper, a fixture or a matcher. Extend what is there.
- **Put shared helpers and fixtures in one module the tests import.** A helper defined inside one test file is copied into the next one.
- **Clean up in the same place you set up.** A cleanup registered beside its setup cannot be forgotten when the test moves.
- **Change the config for a measured problem only.** Isolation, pool and parallelism settings change how every test in the project runs. Measure the suite before and after.
- **Ask before you add a project, a pool setting or an environment package.** These are the user's decisions. Name the problem and the change you propose.
