---
"@vitest-agent/reporter": patch
---

## Maintenance

### Coverage paths in the GitHub log are shown through the kit's `CliPath`

The `::group::vitest-agent` block and the step summary show a coverage file path relative to the working directory through `@effected/cli-kit`'s `CliPath.shown`, in place of a hand-written helper. A path under the working directory prints relative as before, and a path outside it prints as given. The path is now always one terminal-safe line and joined with `/` on every platform.
