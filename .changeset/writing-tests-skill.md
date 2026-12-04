---
"@vitest-agent/ai-plugins": minor
---

## Features

### A `writing-tests` skill for the Vitest features agents skip

The skill loads when an agent writes or reviews a test and meets one of six situations. Each has a reference page that says when to use the feature and when not to:

- Assertion helpers: `vi.defineHelper` for repeated `expect` groups, and when to write a matcher instead
- Resource cleanup: `using`, `onTestFinished` and fixtures with `onCleanup`
- Conditional mocking: `vi.when` for a mock whose result depends on its arguments
- Isolation: finding an order dependency, and when `isolate: false` is safe
- Parallelism: file parallelism against `test.concurrent`, and a sequential project for files that share a resource
- Environments: the narrowest scope for a DOM, and when a custom environment is needed

It ships on Claude Code and GitHub Copilot. The `tdd-cycle` skill points the `tdd-task` agent at it.
