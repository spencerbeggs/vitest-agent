# @vitest-agent/cli

The `effect/cli`-based bin `vitest-agent` (no `-cli` suffix): utility-only
since 2.0 — `doctor`, `db` (`path` / `prune` / `reset` / `query` / `import`),
`coverage` (`check` / `rebaseline`: recorded coverage against its baseline
and targets, as a CI status), and the
`agent` namespace for hook-driven plumbing (`triage`, `wrapup`, `record`,
`register-agent`, `end-agent`, `check-test-path`). Test-landscape queries
live in the MCP server. It never runs tests or calls AI providers. Rank 4:
depends on `@vitest-agent/engine` and `@vitest-agent/sdk`; never on
`@vitest-agent/mcp`. The plugin carrier re-ships the bin as a shim over
`@vitest-agent/cli/main`.

This file orients; the design knowledge lives in the bundle. Load
[`okf/modules/cli.md`](../../okf/modules/cli.md) before changing anything
below `src/`.

## Layout

```text
src/
  bin.ts             -- shebang shim: import { main } from "./main.js"; main();
  main.ts            -- owns the process; published at `./main`; CliRuntime.main
                        over CliAudience.run(rootCommand) with a root platform
                        that opens NO database
  index.ts           -- side-effect-free barrel: exports only CURRENT_CLI_VERSION
  version.ts         -- CURRENT_CLI_VERSION (the one process.env.__PACKAGE_VERSION__ read)
  commands/          -- thin effect/cli Command wrappers; the only non-entry
                        files allowed to read `process`
    doctor.ts db.ts coverage.ts agent.ts record.ts triage.ts wrapup.ts
  layers/project-data.ts -- ProjectDir service + ProjectDataLive (the engine's
                        PlatformLive, built lazily per command)
  lib/               -- pure formatters and renderers; tests live here
    format-doctor.ts format-db-query.ts format-coverage-check.ts
    version-formatter.ts render-failure.ts
    failure-code.ts  -- exitCodeForTag + failureCode for the agent
                        register-agent / end-agent exit codes
```

The entry contract (`bin.ts` / `main.ts` / `index.ts` / `version.ts`) is
[Convention: front-end entry
contract](../../okf/conventions/front-end-entry-contract.md). The hook
programs (`registerAgentEffect`, `endAgentEffect`, `record*`,
`resolveHookPaths`) live in `@vitest-agent/engine`'s `programs/`.
Commands take the resolved project directory
and env from the `ProjectDir` service (`layers/project-data.ts`, provided
once by `main.ts` from `resolveProjectDir`) rather than re-reading
`process`; the exception is the `--cwd` flag defaults (`process.cwd()`, in
`record` and `commands/flag-defaults.ts`). Output goes through Effect's `Console.log` /
`Console.error` and cli-kit's `CliFormat.printJson(value, { indent: 0 })`
(plus `escape: "invisible"` when the JSON holds text the CLI did not write),
never `process.stdout` / `process.stderr` writes.

## Must-know rules

- **Keep the root platform inside `CliRuntime.main`'s `platform` and the
  database on `Command.provide(ProjectDataLive)`**, attached only to
  `doctor`, `db prune`, `db import`, `coverage check` / `rebaseline`, `agent triage` /
  `wrapup` / `record`. `db path` /
  `reset` / `query` and the hook hot-path commands open no project database.
  Do not swap the entry to `Effect.runPromise`.
- **Exit codes and failure rendering are the kit's**: `0` success, `64`
  usage error (help and parse errors on stderr, stdout empty — hooks pipe
  `agent *` stdout into `jq`), `130` cancelled prompt, `1` any other
  reported failure. The `register-agent` / `end-agent` family
  (`lib/failure-code.ts`) and `db` carry their own documented taxonomies; codes go through `CliExit.set`, never `process.exit` (no
  handler under `src/` calls it). A handler writes its stderr line, sets
  the code, and succeeds — a failure would carry its own code that beats
  the `CliExit` cell. `CliExit.report(code, line)` and
  `CliExit.reportCause(cause, codeOf)` do all three; reuse `record.ts`'s
  `reportFailure` (over `report`) or `agent.ts`'s `orReportCause` (over
  `reportCause`, with `lib/failure-code.ts` as `codeOf`). An interrupt-only
  cause writes nothing and re-interrupts.
- **Subcommand help collapses inherited flags.** `env.helpFlags: {
  inheritedFlags: "summary" }` in `main.ts` is program-wide: subcommand help
  and the help a usage error prints drop the audience flags for a line such
  as `Run 'vitest-agent agent --help' for inherited flags`, naming the
  parent command. Root `--help` still lists them, and they still work.
- **`--format` is scoped, not universal**: `agent triage` / `agent wrapup`
  (`markdown|json|silent`), `db query` (`table|json`), `doctor`, `db import` and the
  two `coverage` commands (`markdown|json`). Nothing else gets one without a design decision.
- **Read-only by default.** The CLI reads through `DataReader`; a new query
  belongs in the engine's `DataReader`, never in SQLite reached from here —
  except `db query`, which is read-only by design. Mutations belong to the
  reporter, the MCP server, the `agent` namespace's recording path, or
  `db import`, which writes run records into the imported tables only.
- **`coverage check` exits 1 when the gate fails**: a regression against
  the scope's baseline, a missed target, or no recorded coverage. The
  judgement is the engine's `coverageCheckEffect`; the command only prints
  it. **`coverage rebaseline` is the CLI's one coverage write and is
  human-only**: exit 4 under `VITEST_AGENT_AGENT_ID`, because an agent that
  lowers the baseline makes its own regression pass.
- **`db reset` is human-only**: exit 4 under `VITEST_AGENT_AGENT_ID`, exit 5
  when not interactive without `--yes`, otherwise a `Prompt.Confirm`.
- **Boundary**: `process` only in `main.ts` and `commands/**`; `lib/` stays
  pure (thread `env` / `cwd` in); nothing under `src/` imports
  `@vitest-agent/mcp`, `plugin`, `reporter`, or `ui`
  (`__test__/boundaries.test.ts`).
- **Tests live next to `lib/` functions, not commands.** Add a
  `lib/format-<name>.ts` + `.test.ts` pair only for non-trivial structured
  output; keep the lib function callable with a typed options object,
  without `effect/cli`.
- **Spawned e2e suites use `__test__/utils/cli-test.ts`** (`CliTest` over a
  hermetic sandbox, nothing inherited from the host env): `runCli` for one
  run, `openSession()` for several runs against one data dir; pass
  `expectExit` to `session.run` to reject with the kit's `CliTestFailure`,
  which carries the child's stderr, on any other ending. `vitest.setup.ts` builds
  the bin first; name the file `.e2e.test.ts`.
- **Agent-facing id flags** are `--chat-id` / `--parent-chat-id` /
  `--tdd-task-id` (`record`) and `--chat-id` / `--row-id` (`wrapup`).

## Design references

- [`okf/modules/cli.md`](../../okf/modules/cli.md) — entry contract,
  `db` group, the `agent` namespace, the `record` subcommand pattern
  (including `test-case-turns` as the mutate-and-read pattern), platform
  layers, working conventions.
- [`okf/interfaces/cli.md`](../../okf/interfaces/cli.md) — the stable
  command/flag/exit-code and stdout contract from the hook consumer's side.
- [`okf/decisions/72-adopt-the-effected-front-end-kit.md`](../../okf/decisions/72-adopt-the-effected-front-end-kit.md)
  — why `main.ts` runs on `@effected/cli-kit`'s `CliRuntime.main`.
- [`okf/decisions/61-fail-open-on-non-default-discovery-via-lexical-config-detection.md`](../../okf/decisions/61-fail-open-on-non-default-discovery-via-lexical-config-detection.md)
  — history: `check-test-path` once failed open on discovery markers in the
  config. Since #801 it never reads the config, its verdict is against the
  recommended layout only, and the hook that calls it only advises.
- [`okf/limitations/spawn-sync-e2e-gap.md`](../../okf/limitations/spawn-sync-e2e-gap.md)
  — the `agent record session-start/turn/session-end` path has no spawned
  e2e.
- [`okf/gotchas/effect-provide-inherits-memo-map.md`](../../okf/gotchas/effect-provide-inherits-memo-map.md)
  — read before providing a layer inside a command handler (why
  `register-agent` / `end-agent` use `Effect.provide(..., { local: true })`).
- [`okf/models/sqlite-schema.md`](../../okf/models/sqlite-schema.md) — for a
  new `DataReader` query or formatter types.
