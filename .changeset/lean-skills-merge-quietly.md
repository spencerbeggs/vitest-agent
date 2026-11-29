---
"@vitest-agent/ai-plugins": major
---

## Breaking Changes

The skill set shrinks from 18 to 7, and the removed skills no longer exist under their old names. Anything that invokes one by name (for example `/vitest-agent:commit-cycle`) stops resolving.

| Removed skill | Where it went |
| :------------ | :------------ |
| `commit-cycle`, `decompose-goal-into-behaviors`, `derive-test-name-from-behavior`, `derive-test-shape-from-name`, `interpret-test-failure`, `record-hypothesis-before-fix`, `revert-on-extended-red`, `run-and-classify`, `verify-test-quality` | One `tdd-cycle` skill (with reference pages), preloaded into the `tdd-task` agent |
| `debugging`, `coverage-improvement` | Reference pages of `operating-vitest-agent` |
| `configuration` | Reference page of `configure` |

Migration: stop invoking the removed names. Start a TDD cycle with the `tdd` skill, which is now only the main-agent dispatch skill. The main agent passes just the goal, and the SubagentStart hook hands the `tdd-task` subagent its `chatId` and `runId`.

The `tdd-task` agent and the `tdd` and `tdd-cycle` skills no longer ship to GitHub Copilot until its hook payload is measured. Copilot's session-start context also no longer points at MCP tools that cannot see the project.

## Bug Fixes

* A non-test Bash command that merely contains "vitest" or "jest" no longer records a passing-run artifact
* The TDD Bash guard no longer denies unrelated commands such as `git push -u` or `sort -u`, and it gives a specific reason for each rule it applies
* The config guard now covers `MultiEdit`
* The configuration reference and the `configure` example now match the real options
* Skill examples use `tddTaskId`
* Removed the false claim that a Bash Vitest run bypasses persistence
* Session-start context is shorter and less forceful, and failing-run guidance is sent once per session

## Performance

* On Claude Code, the four Bash hooks that only act on test, git and package-manager commands now carry `if` rules, so an unrelated Bash call starts five of the plugin's hooks instead of nine

## Dependencies

| Dependency | Type | Action | From | To |
| :--------- | :--- | :----- | :--- | :- |
| pluginfinity | devDependency | updated | ^0.4.1 | ^0.5.0 |
