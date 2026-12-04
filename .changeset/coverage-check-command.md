---
"@vitest-agent/cli": minor
---

## Features

### `vitest-agent coverage check`

Reads the newest recorded coverage and exits 1 when a total fell below the scope's baseline or a coverage target is missed. It runs no tests, so a CI job can run it as its own step and report coverage apart from the test result.

```bash
vitest run --coverage
vitest-agent coverage check
```

| Flag | Effect |
| :-- | :-- |
| `--scope <key>` | Check one scope, such as `projects=app` or `tags=!e2e`. Default: the whole workspace |
| `--tolerance strict\|standard\|lenient` | How far below the baseline a total may sit. Default `standard` |
| `--allow-regression` | Report a regression without failing on it |
| `--allow-missed-targets` | Report a missed target without failing on it |
| `--format markdown\|json` | Output format |

The baseline lives in the project database. On a runner that starts with an empty database, the coverage run writes the first baseline from its own totals, so the check holds against itself and only the targets can fail it. Keep the database between runs to gate on a regression. A scope with no recorded coverage fails the check.

### `vitest-agent coverage rebaseline`

Sets a scope's baseline to its newest recorded totals. The baseline only moves up by itself, so run this after a deliberate drop, such as deleting well-tested code. It is for a person: it exits 4 in an agent context, as `db reset` does.
