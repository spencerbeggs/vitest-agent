---
"@vitest-agent/ai-plugins": minor
---

## Features

### A shell Vitest run is no longer steered toward `run_tests`

The session-start context, the note after a failed run and the `operating-vitest-agent` skill no longer tell an agent to run tests with `run_tests` and keep the shell for exceptions. They now say that a shell `vitest` run and `run_tests` are both recorded and attributed to the session, and that `run_tests` adds the structured result.

Inside the `tdd-task` agent nothing changes. The denies on `--update`, `--bail`, `-t`, `--last-failed` and `--reporter=silent` stay, and so does the reminder to prefer `run_tests` there, because phase evidence from a shell run is the exit code of the whole command.
