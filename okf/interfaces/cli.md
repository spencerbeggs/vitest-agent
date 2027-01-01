---
type: Interface
title: "The `vitest-agent` CLI command tree"
description: The stable command/flag/exit-code contract of the vitest-agent bin, as consumed by the agent plugin's hook scripts and by humans on a terminal.
x-okfit-kind: cli
resource: ../../packages/cli/src/commands
tags: [dx, compat]
status: stable
sources:
  - id: db-ts
    resource: ../../packages/cli/src/commands/db.ts
  - id: agent-ts
    resource: ../../packages/cli/src/commands/agent.ts
  - id: record-ts
    resource: ../../packages/cli/src/commands/record.ts
  - id: triage-ts
    resource: ../../packages/cli/src/commands/triage.ts
  - id: wrapup-ts
    resource: ../../packages/cli/src/commands/wrapup.ts
  - id: doctor-ts
    resource: ../../packages/cli/src/commands/doctor.ts
  - id: main-ts
    resource: ../../packages/cli/src/main.ts
  - id: coverage-ts
    resource: ../../packages/cli/src/commands/coverage.ts
  - id: help-surface-e2e
    resource: ../../packages/cli/__test__/bin/help-surface.e2e.test.ts
generated:
  by: okfit/claude-code
  at: 2027-01-01T22:21:12Z
x-okfit-integrity:
  generated:
    body: ea8d79cef8fd610a
---

# The `vitest-agent` CLI command tree

## What this contract covers

The `vitest-agent` bin (published by `@vitest-agent/cli`, re-shipped by the
`@vitest-agent/plugin` carrier — see [the CLI module](../modules/cli.md))
has three kinds of consumer: the agent plugin's `*.sh` hook scripts,
which shell out to it dozens of times per session and parse its stdout/exit
code programmatically, a human on a terminal running `doctor` or `db`
directly, and a CI job that runs `coverage check` as a step and reads its
exit code. This concept documents the promise from both consumers' side:
which commands exist, which flags they accept, what exit code means what,
and what a hook script may rely on staying stable across a minor release.
It does not document how a command is implemented — see
[the CLI module](../modules/cli.md) for that.

## The command tree

```text
vitest-agent                  [--audience human|agent|ci | --human | --agent | --ci]
├── doctor                    [--format markdown|json]
├── db
│   ├── path
│   ├── prune                 [--keep-recent N] [--keep-runs N] [--max-age-days D]
│   ├── reset                 [--yes]
│   ├── query <sql>           [--format table|json]
│   └── import <path...>      [--origin ci|local] [--format markdown|json]
├── coverage
│   ├── check                 [--scope KEY] [--project NAME] [--tolerance strict|standard|lenient] [--allow-regression] [--allow-missed-targets] [--format markdown|json]
│   └── rebaseline            [--scope KEY] [--project NAME] [--format markdown|json]
└── agent
    ├── triage                [--format markdown|json|silent] [--project] [--max-lines]
    ├── wrapup                [--row-id | --chat-id] [--kind] [--user-prompt-hint] [--format markdown|json]
    ├── record
    │   ├── turn               --chat-id [--occurred-at] [--project] [--cwd] <payload-json>
    │   ├── session-start       --chat-id --project --cwd [--agent-kind] [--agent-type] [--parent-chat-id] [--triage-was-non-empty] [--started-at]
    │   ├── session-end         --chat-id [--ended-at] [--end-reason]
    │   ├── tdd-artifact        (--chat-id | --tdd-task-id) [--project] [--cwd] --artifact-kind [--file-path] [--test-case-id] [--test-run-id] [--test-first-failure-run-id] [--diff-excerpt] [--recorded-at] [--suite vitest|bats]
    │   ├── run-trigger         --chat-id [--invocation-method bash|mcp|cli]
    │   ├── run-workspace-changes  --sha [--parent-sha] [--message] [--author] [--committed-at] [--branch] [--project] <files-json>
    │   └── test-case-turns     --chat-id
    ├── register-agent          --host-kind --agent-type --host-session-id --transcript-path --cwd [--parent-agent-id] [--client-nonce] [--project-key]
    ├── end-agent                --agent-id [--ended-at] [--host-session-id] [--cwd] [--project-key]
    └── check-test-path <path>
```

`agent inject-env` and `agent sidecar-path` were removed in issue 815, a breaking
change for any script that called them. The agent plugin's PreToolUse Bash
hook no longer calls the CLI; see [Decision
90](../decisions/90-bash-run-attribution.md).

Root-level `--version` prints `vitest-agent <CURRENT_CLI_VERSION>` (no
`v` prefix). When the bin was launched through the carrier's shim it
appends `via @vitest-agent/plugin <plugin version>`; that suffix is
provenance, not a version to compare, and it may be absent under npm,
yarn or bun, where the hoisted `@vitest-agent/cli` bin can take the
`.bin` slot[^main-ts]. The top-level
tree is exactly four children: `doctor`, `db`, `coverage`, `agent`,
pinned by the CLI surface test[^help-surface-e2e]. `coverage` was added in
7.0 (issue 808, [Decision
94](../decisions/94-coverage-ratchet-and-check.md)) as a gate, not a
report: the pre-2.0 `coverage` report command stays removed, and the name
now means a different thing.

## Audience: `--audience`, `--human`, `--agent`, `--ci`

The root command carries `@effected/cli-kit`'s shared audience flags, so each
is accepted before or after a subcommand: `--audience <human|agent|ci>` or
one of the shorthands `--human`, `--agent`, `--ci`. Giving more than one,
or a value outside the three, is a usage error (exit `64`, stdout
empty)[^main-ts]. With no flag, the environment variable
`VITEST_AGENT_AUDIENCE` (`human | agent | ci`) overrides the detected
audience; with neither, `@effected/env` detects it (an agent shell beats
CI, which beats a human). The audience decides whether the run is
interactive — see `db reset` below. It also decides the diagnostics
format: with `VITEST_REPORTER_LOG_LEVEL` set, an agent or a CI audience
(detected or flagged) gets one NDJSON line per stderr record, the
migrator's records (`Running migration`, `Migrations complete`, emitted
only by a command that opens the project database) included, and
`--human` or a detected person gets plain `HH:MM:SS.mmm DEBUG <message>`
lines[^main-ts]. One edge is the kit's, not a contract: a person with
stderr piped can see plain build-time lines followed by NDJSON runtime
lines. Logging stays opt-in through
`VITEST_REPORTER_LOG_LEVEL` / `VITEST_REPORTER_LOG_FILE` and writes to
stderr only. Root `--help` lists the flag as `--audience choice    Who the
output is for (choices: human, agent, ci)`. Subcommand help, and the help a
usage error prints on stderr, does not list the audience flags; it ends with
a pointer at the parent command instead, such as `Run 'vitest-agent agent
--help' for inherited flags`. The flags work on every command either way.

## `--format`, scoped not universal

Only seven commands carry a `--format` flag, and each has its own axis —
a consumer must not assume the values transfer between commands:

- `db import` — `markdown | json`, default `markdown`[^db-ts].

- `agent triage` and `agent wrapup` — `markdown | json | silent`
  (`triage`) or `markdown | json` (`wrapup`)[^triage-ts][^wrapup-ts].
  `silent` on `triage` suppresses stdout entirely (used when a hook only
  wants the side effect, not the text). Both emit `""` (nothing, not
  `"\n"`) when the underlying markdown is empty, so a hook checking for
  non-empty output can test raw string length.
- `db query` — `table | json`, default `table`[^db-ts].
- `doctor` — `markdown | json`, default `markdown`.
- `coverage check` and `coverage rebaseline` — `markdown | json`, default
  `markdown`[^coverage-ts].
- Every other command emits plain stdout text or JSON by convention, with
  no `--format` flag at all. Do not add one without a design decision — see
  [the CLI module](../modules/cli.md) "Choices absorbed here".

## Exit-code contract

**Process-level codes**, from `@effected/cli-kit`'s `CliRuntime.main`, apply
to every command before any family below: `0` success (a bare `--help`
included), `64` a usage error (a parse error, an unknown subcommand or
flag; help and the parse errors go to stderr and stdout stays empty, so
a hook piping stdout into `jq` sees nothing — an explicit `--help` prints
on stdout), `130` a cancelled interactive prompt (Ctrl-C; one
`vitest-agent: cancelled; nothing written` line on stderr), `1` any other
reported failure — a failure resolving the data path, opening SQLite or
running migrations prints one `vitest-agent: <Tag>: <message>` line on
stderr and exits `1` (the message has control characters stripped and
line breaks folded, so it is always one line). A defect (a bug, not a typed failure) also exits
`1` but prints several stderr lines: `vitest-agent: <message>` (never a
second status marker such as `[FAIL]` after the prefix), a stack
trimmed to the program's own frames, and a final `Please report at
https://github.com/spencerbeggs/vitest-agent/issues` line; a consumer
should match only the leading `vitest-agent:` of the first line. A command that sets its own code (through the kit's
`CliExit`), as the families below do, keeps that
code[^main-ts].

Two disjoint exit-code taxonomies exist under `agent`, and a hook consumer
must know which family a subcommand belongs to before interpreting a
non-zero code.

**The hook family** (`register-agent`, `end-agent`, and — by
convention — anything that calls into `resolveHookPaths` /
`SidecarPlatformLive`): `0` success, `1` registration conflict, `2`
timeout, `3` database error, `4` project identity not resolvable, `5`
unexpected defect. Error detail lands on stderr in the shape `<exit_code>
<error_tag>: <message>`, or `<exit_code> <message>` when the failure has no
tag; the message is always one line[^agent-ts].

**`db reset`** has its own gate-driven codes, evaluated in order: `4` when
`VITEST_AGENT_AGENT_ID` is set in the environment ("agent context" — this is
the load-bearing agent-block, not a generic failure); `5` when the run is
not interactive and `--yes` was not passed; then a `[y/N]` confirmation
prompt, where `0` means deleted or declined (`aborted` on stdout) and `130`
means Ctrl-C[^db-ts]. "Not interactive" is `@effected/cli-kit`'s
`CliInteractive`: stdin or stdout is not a TTY, or the audience is not
human — `--agent` / `--ci`, `VITEST_AGENT_AUDIENCE=agent|ci`, or a shell the
environment detects as an agent's. Inside Claude Code's terminal a human
therefore needs `--yes`, `--human`, or `VITEST_AGENT_AUDIENCE=human` to
reach the prompt: an audience flag or the variable recomputes
interactivity from the TTY facts, so `--human db reset` at a real
terminal prompts even though the shell is detected as an agent's.

**`coverage check`** exits `0` when the gate passes and `1` when it does
not: a total fell below the scope's baseline floor, a coverage target is
missed, or the scope has no recorded coverage. It prints the full report
on stdout either way. `--allow-regression` and `--allow-missed-targets`
each turn one judgement into a report that cannot fail the check; a scope
with no recorded coverage still exits `1` under both[^coverage-ts].

**`coverage rebaseline`** has `db reset`'s agent block and none of its
prompt: `4` when `VITEST_AGENT_AGENT_ID` is set, with stdout empty and one
stderr line containing `human-only`; `1` when the scope has no recorded
coverage; `0` when the baseline was written[^coverage-ts]. It asks for no
confirmation.

**`db query`** has its own pair: `2` for empty / whitespace-only SQL, `3`
for any driver error — a SQL syntax error and a rejected write both surface
as exit `3`, because the read-only connection makes SQLite itself the
enforcement point rather than a parser in the CLI[^db-ts].

**`db import`** (issue 810) loads run records (`run.json`) written on
another machine, CI above all, so the MCP `test_history` tool can report
the tests that failed there. Each `<path>` is a record or a directory
searched at any depth for `run.json`. `--origin` applies only to a record
that names no origin; such a record without the flag is not imported.
It exits `1` when any path could not be imported, after importing the
rest: the default output names each such path on stderr, and `--format
json` lists them in the result's `errors[]` (beside `files`, `imported`,
`skipped`, `pruned`). Importing a record twice writes nothing. One run is
written per project report of a record, under the report's `projectKey`
(falling back to `project`, then `default`). Imported runs are kept apart
from the project's own runs, and each project and origin keeps its newest
200. `db import` and the `ci` field it feeds are experimental in 7.0: the
flags and the shape of what is stored may change in a minor release
([Decision 98](../decisions/98-imported-ci-run-records.md)).

**`check-test-path` is explicitly outside every other family.** It exits
`1` with **no stdout** whenever it cannot stand behind a verdict — no
containing workspace, unreadable workspace patterns, a
`NON_DISCOVERABLE_DIRS` path segment, or a nested `package.json`
boundary — and exits `0` with a JSON verdict on stdout otherwise. It never
reads the Vitest config (issue #801). The verdict is against the
recommended layout only: `invalid` means the path is outside a workspace
`src/` or `__test__/`, not that Vitest never collects it. A caller
must treat "exit 1, empty stdout" as "no opinion, proceed as if the check
was never run" — not as an error to surface to the user[^agent-ts].

**Every `record` subcommand** exits `1` on any failure
(a decode error, a missing session, a resolution failure) with a
human-readable message on stderr prefixed by the subcommand name (e.g.
`record turn: …`), and `0` with a single line of JSON on stdout on
success[^record-ts]. The one exception is `record run-workspace-changes`'s
`<files-json>` argument: it is decoded at parse time as a JSON array of
`{ "filePath", "changeKind" }` with `changeKind` one of `added`,
`modified`, `deleted`, `renamed`, `untracked-modified`, so malformed JSON
or an unknown kind is a usage error (exit `64`, help on stderr, stdout
empty) and nothing is written. The post-commit hook that drives it ignores
the exit code. `doctor` exits `1` when any of its five checks fails,
after still printing the full formatted report.

## stdout/stderr contract for hook consumers

- The hook subcommands (`register-agent`, `end-agent`) and the `record`
  group print exactly one line of JSON to stdout on success and nothing else —
  hook scripts parse it with `jq -r`. Nothing informational is interleaved
  onto stdout; diagnostic and error text goes to stderr only.
- `agent register-agent` stdout: `{"agentId", "conversationId",
  "mainAgentId", "idempotencyKey", "idempotencyHit"}`[^agent-ts].
- `agent record test-case-turns` stdout: `{"updated": N,
  "latestTestCaseId": <id|null>, "latestFailedTestCaseId": <id|null>,
  "latestRunAt": <ISO 8601|null>, "latestRunReason":
  <"passed"|"failed"|"interrupted"|null>}`[^record-ts]. All but `updated`
  describe the latest Vitest invocation in the database, which stores one
  run per project. Both ids count only tests in files edited in the session,
  and the second only tests that failed. `latestRunAt` is when the
  invocation's last run was recorded, so a caller can tell whether its
  command stored one. `latestRunReason` is `failed` when any project failed
  or has a stored unhandled error (which a project's own stored reason
  leaves out), else `interrupted` when any was, else `passed`. An older CLI prints only
  the first two fields.
- `agent check-test-path` stdout on success: `{"verdict", "workspace",
  "suggestedPath"}`; nothing on the fail-open exit-`1` path.
- `db path` prints the resolved absolute path with a trailing newline and
  always exits `0`, even when no `data.db` has been written yet — the path
  is a function of identity, not artifact presence.
- `db prune` prints two plain-text lines: the session-turn prune
  (`Pruned N turn row(s) across M session(s); session rows retained.`),
  then the run prune (`Pruned N run(s) and M orphaned file row(s); kept the
  newest K run(s) per project[, none older than D day(s)].`, or `Run
  retention is disabled ...` when `[retention] enabled = false` and no
  flag was passed). `--keep-runs N` and `--max-age-days D` take positive
  integers (anything else is a usage error, exit `64`) and override the
  matching `[retention]` field of `vitest-agent.config.toml`; with neither
  flag the table's policy applies (default: keep the newest 200 runs per
  project). The manual path ends with `PRAGMA wal_checkpoint(TRUNCATE)`
  so the freed pages reach the main file at once (issue 623).

## The `coverage` commands

`coverage check` runs no tests. It reads the newest recorded coverage of
one scope and judges it twice: against the scope's baseline (its highest
recorded totals, kept in `data.db`) and against `coverageTargets`. Run it
as its own step after a coverage run, so the job shows the test result and
the coverage result as two statuses:

```bash
vitest run --coverage
vitest-agent coverage check
```

- `--scope KEY` picks the scope: `all` (the default, the whole workspace)
  or a key such as `projects=app` or `tags=!e2e`, as `run_tests` and
  `test_trends` report it.
- `--project NAME` picks whose coverage run to read. Without it the
  command reads the project whose coverage run in that scope is newest.
- `--tolerance` sets how far below the baseline a total may sit: `strict`
  allows nothing, `standard` (default) ignores a dip inside the same whole
  percent, `lenient` allows two more points.

`--format json` prints one of two shapes[^coverage-ts]:

- `{ "status": "no-coverage", "ok": false, "scope", "project" }`, with
  `project` `null` when no project has coverage in the scope.
- `{ "status": "checked", "ok", "scope", "project", "source", "totals",
  "regression", "targets", "failed" }`. `source` is the coverage run
  (`runId`, `timestamp`, `scopeKey`, `commitSha`, `branch`, `dirty`,
  `worktreeDir`), `regression` is a `CoverageRegression` (`status` `held |
  regressed | no-baseline`, `tolerance`, `regressed[]`), `targets` is a
  `CoverageVerdict`, and `failed` lists which of `regression` and `targets`
  failed the check.

`coverage rebaseline` sets the scope's baseline to its newest recorded
totals. The baseline only rises by itself, so a deliberate drop needs it
before `check` passes again. `--format json` prints `{ "status":
"rebaselined", "scope", "project", "baseline", "previous" }` (`previous`
is `null` when the scope had no baseline) or `{ "status": "no-coverage",
"scope" }`.

The baseline is local to the database: see [Limitation: coverage check
gaps](../limitations/coverage-check-gaps.md) for what a CI runner with an
empty database gets.

## Which commands open the project database

Every command resolves the project directory the same way —
`VITEST_AGENT_PROJECT_DIR`, then `VITEST_AGENT_REPORTER_PROJECT_DIR`, then
`CLAUDE_PROJECT_DIR`, then the cwd — so `db path`, `db reset`, `db query`,
and `doctor` name the same `data.db` hook-driven recording writes
to[^main-ts]. `check-test-path` classifies relative to that same resolved
directory. Only `doctor`, `db prune`, `db import`, `coverage check`, `coverage rebaseline`,
`agent triage`, `agent wrapup`,
and the `agent record` group open (and, on first use, create and migrate)
that database; `db path`, `db reset`, `db query`, and the hook hot-path
command `check-test-path` never do, and
`register-agent` / `end-agent` open only the stores `--project-key` and
the hook env name[^db-ts][^agent-ts]. A consumer may therefore call
`check-test-path`, or `db reset`, without the CLI holding the project
database open.

## What stays stable vs. what a major may change

**Stable within a minor/patch** (a hook script may rely on these without
watching the changelog): the four top-level command names (`doctor`, `db`,
`coverage`, `agent`); `coverage check`'s `0` / `1` exit codes and the
`status`, `ok` and `failed` keys of its JSON; `coverage rebaseline`'s
`VITEST_AGENT_AGENT_ID` refusal; the `agent` subcommand names and the `record` action names listed
in the tree above; the process-level `0` / `64` / `1` codes and the two
exit-code taxonomies described above and which
subcommands belong to which; the JSON key names in every documented stdout
payload; `--chat-id` / `--parent-chat-id` / `--tdd-task-id` as the
agent-facing id flags across `record` and `wrapup`; `db reset`'s
agent-blocking gate (`VITEST_AGENT_AGENT_ID` refusal, then the
interactive-or-`--yes` gate); the four audience flags and
`VITEST_AGENT_AUDIENCE`.

**A major may change:** adding a new flag to an existing subcommand (always
additive and optional, so this is typically not a break in practice, but a
required new flag would be); the exact wording of a stderr message (hooks
must not pattern-match message text, only the leading `<exit_code>` and,
when present, the `<error_tag>:` after it on the hook family, or the exit
code itself elsewhere); the internal shape of `--suite`'s literal set if a third runner
is ever added (currently closed to `vitest | bats`); whether a currently
utility-only surface (`doctor`, `db`) grows a write path — today the CLI is
read-only except for the `agent` namespace, `db prune` / `db reset` /
`db import`, and
`coverage rebaseline` (its one coverage write), and that split is itself a
design choice recorded in [the CLI module](../modules/cli.md), not a
contractual guarantee to a consumer.

**Explicitly not part of this contract:** test-landscape queries (status,
overview, coverage reports, history, trends) — those never existed on the
CLI in the 2.0 shape and live behind the MCP server's tools instead; see
[the MCP tools interface](mcp-tools.md). `coverage check` is a pass/fail
gate with a short report, not a coverage query: per-file gaps and
uncovered lines come from `test_coverage` and `file_coverage`.

[^db-ts]: `../../packages/cli/src/commands/db.ts:172` (`db` parent), `../../packages/cli/src/commands/db.ts:49` (`reset` gates), `../../packages/cli/src/commands/db.ts:138` (`query` exit codes)
[^agent-ts]: `../../packages/cli/src/commands/agent.ts:13` (exit-code contract comment), `../../packages/cli/src/commands/agent.ts:133` (`register-agent` stdout shape), `../../packages/cli/src/commands/agent.ts:316` (`check-test-path`)
[^record-ts]: `../../packages/cli/src/commands/record.ts:283` (`recordCommand`), `../../packages/cli/src/commands/record.ts:201` (`test-case-turns` stdout shape)
[^triage-ts]: `../../packages/cli/src/commands/triage.ts:19`
[^wrapup-ts]: `../../packages/cli/src/commands/wrapup.ts:25`
[^main-ts]: `../../packages/cli/src/main.ts`
[^coverage-ts]: `../../packages/cli/src/commands/coverage.ts`
[^help-surface-e2e]: `../../packages/cli/__test__/bin/help-surface.e2e.test.ts`
