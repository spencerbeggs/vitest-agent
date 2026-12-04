---
"@vitest-agent/ai-plugins": minor
---

## Features

### A `test-engineer` agent for testing work that is not test-first

The plugin has a second agent, `vitest-agent:test-engineer`, beside `tdd-task`. The main agent dispatches it for:

- Reviewing a suite or a set of tests, which reports findings and changes nothing
- Adding tests to code that already exists
- Diagnosing and fixing a failing or flaky test
- Raising coverage toward the targets
- Restructuring test configuration, which it proposes and makes only with the user's agreement

It has no phase gates and opens no TDD task. A feature, a bug fix or a behavior change goes back to the main agent for the `tdd` skill. It reports every test it weakened: a skip, a looser assertion or an updated snapshot.

It preloads the `operating-vitest-agent` and `writing-tests` skills, and its tools are the file tools, the shell and the MCP server's read and run tools. The session-start context tells the main agent when to use each agent.

Its Vitest runs are attributed to it: the SubagentStart and SubagentStop hooks now register and end both agents. The `tdd-task` guards and artifact recorders stay silent for it.

It ships on Claude Code only, as `tdd-task` does.
