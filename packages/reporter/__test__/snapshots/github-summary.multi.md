
## vitest-agent

### Totals

| Project | Passed | Failed | Timed out | Skipped | Duration |
| --- | --- | --- | --- | --- | --- |
| alpha | 4 | 1 | 1 | 0 | 250ms |
| beta | 2 | 0 | 0 | 1 | 1s |
| gamma | 9 | 0 | 0 | 0 | 1m 5s |
| **Total** | 15 | 1 | 1 | 1 | 1m 7s |

### Classifications

| Classification | Count |
| --- | --- |
| new-failure | 1 |
| persistent | 1 |
| flaky | 1 |
| recovered | 1 |

### Coverage

Coverage targets: missed (lines 82.75% of 90%). 2 files are below target. This does not fail the run.

5 file(s) below target.

| File | Coverage |
| --- | --- |
| src/math.ts | stmts 49.75%, branches 38.5%, funcs 53.5%, lines 48.5% |
| src/strings.ts | stmts 62.25%, branches 51%, funcs 66%, lines 61% |
| src/a.ts | stmts 11.25%, branches 0%, funcs 15%, lines 10% |
| src/b.ts | stmts 21.25%, branches 10%, funcs 25%, lines 20% |
| src/c.ts | stmts 31.25%, branches 20%, funcs 35%, lines 30% |

### Trend

Direction: regressing\
Run count: 7\
lines: 88.5 → 82.75 (target: 90)

### Stray output

Stray output: tests wrote 4 lines directly to stdout and stderr, bypassing Vitest's console capture. A child process with inherited stdio is the usual cause; pass `stdio: "pipe"`. 142 bytes recorded.

stderr: `Preparing worktree (new branch 'x')`\
stderr: `HEAD is now at abc123 initial`\
stdout: `Switched to branch 'x'`\
(+1 more)
