// CLI db command -- manage the vitest-agent database.

import { layer as sqliteClientLayer } from "@effect/sql-sqlite-node/SqliteClient";
import { Cancelled, CliExit, CliFormat, CliInteractive, Fmt } from "@effected/cli-kit";
import { DataStore, VitestAgentConfigFile, importRunRecordsEffect, resolveDataPath } from "@vitest-agent/engine";
import { RunRetentionPolicy, VitestAgentConfig } from "@vitest-agent/sdk";
import { Console, Effect, FileSystem, Option, Schema, String as Str } from "effect";
import { Argument, Command, Flag, Prompt } from "effect/cli";
import { SqlClient } from "effect/sql/SqlClient";
import { ProjectDataLive, ProjectDir } from "../layers/project-data.js";
import { formatDbQuery } from "../lib/format-db-query.js";

const pathCommand = Command.make("path", {}, () =>
	Effect.gen(function* () {
		// The project directory comes from the `ProjectDir` service (main.ts's
		// `resolveProjectDir`), so `db path` reports the file hook-driven
		// recording writes to. No database is opened.
		const { dir } = yield* ProjectDir;
		const dbPath = yield* resolveDataPath(dir);
		yield* Console.log(dbPath);
	}),
).pipe(Command.withDescription("Print the resolved database path"));

// prune -----------------------------------------------------------------------

const keepRecentOption = Flag.withDefault(Flag.Int("keep-recent"), 30).pipe(
	Flag.withDescription("Number of most-recent sessions to keep in full"),
);

/** A whole number of runs or days, at least one — the same bound the `[retention]` table enforces. */
const PositiveInt = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));

const keepRunsOption = Flag.Int("keep-runs").pipe(
	Flag.withSchema(PositiveInt),
	Flag.optional,
	Flag.withDescription(
		`Newest runs to keep per project (overrides [retention] keepRuns; default ${RunRetentionPolicy.DEFAULT_KEEP_RUNS})`,
	),
);

const maxAgeDaysOption = Flag.Int("max-age-days").pipe(
	Flag.withSchema(PositiveInt),
	Flag.optional,
	Flag.withDescription("Also drop runs older than this many days (overrides [retention] maxAgeDays)"),
);

/**
 * The run-retention policy a manual prune applies: the config's policy
 * (default when the table is absent; none when `enabled = false`), with
 * either flag overriding its field. A flag re-enables a disabled policy —
 * the person asked for a prune by name.
 */
const resolveRunRetention = (
	configured: Option.Option<RunRetentionPolicy>,
	keepRuns: Option.Option<number>,
	maxAgeDays: Option.Option<number>,
): Option.Option<RunRetentionPolicy> => {
	if (Option.isNone(keepRuns) && Option.isNone(maxAgeDays)) return configured;
	const base = Option.getOrElse(configured, () =>
		RunRetentionPolicy.make({ keepRuns: RunRetentionPolicy.DEFAULT_KEEP_RUNS }),
	);
	const age = Option.isSome(maxAgeDays) ? maxAgeDays.value : base.maxAgeDays;
	return Option.some(
		RunRetentionPolicy.make({
			keepRuns: Option.getOrElse(keepRuns, () => base.keepRuns),
			...(age !== undefined && { maxAgeDays: age }),
		}),
	);
};

const pruneCommand = Command.make(
	"prune",
	{ keepRecent: keepRecentOption, keepRuns: keepRunsOption, maxAgeDays: maxAgeDaysOption },
	({ keepRecent, keepRuns, maxAgeDays }) =>
		Effect.gen(function* () {
			const store = yield* DataStore;
			const sql = yield* SqlClient;
			const configFile = yield* VitestAgentConfigFile;

			const sessions = yield* store.pruneSessions(keepRecent);
			yield* Console.log(
				`Pruned ${sessions.prunedTurns} turn row(s) across ${sessions.affectedSessions} session(s); session rows retained.`,
			);

			// Run retention (issue 623): the config's [retention] policy, or the
			// flags over it. Manual path only: checkpoint the WAL afterwards so
			// the freed pages reach the main file and the -wal shrinks now
			// rather than at the next connection's close.
			const config = yield* configFile.loadOrDefault(new VitestAgentConfig({}));
			const policy = resolveRunRetention(RunRetentionPolicy.fromConfig(config), keepRuns, maxAgeDays);
			if (Option.isNone(policy)) {
				yield* Console.log("Run retention is disabled ([retention] enabled = false); no runs pruned.");
				return;
			}
			const runs = yield* store.pruneRuns(policy.value);
			yield* sql`PRAGMA wal_checkpoint(TRUNCATE)`;
			const age = policy.value.maxAgeDays === undefined ? "" : `, none older than ${policy.value.maxAgeDays} day(s)`;
			yield* Console.log(
				`Pruned ${runs.prunedRuns} run(s) and ${runs.prunedFiles} orphaned file row(s); kept the newest ${policy.value.keepRuns} run(s) per project${age}.`,
			);
		}),
).pipe(
	Command.withDescription(
		"Drop old sessions' turn history (keeps the last N in full) and apply the run-retention policy to test runs",
	),
	Command.provide(ProjectDataLive),
);

// reset -----------------------------------------------------------------------

const yesOption = Flag.Boolean("yes").pipe(
	Flag.withDefault(false),
	Flag.withDescription("Skip the interactive confirmation prompt"),
);

const resetCommand = Command.make("reset", { yes: yesOption }, ({ yes }) =>
	Effect.gen(function* () {
		// Gate 1: agent context blocking. The env is the one main.ts resolved
		// the project directory from, not a second read of `process`.
		const { dir, env } = yield* ProjectDir;
		const agentId = env.VITEST_AGENT_AGENT_ID;
		if (agentId !== undefined && agentId.length > 0) {
			yield* Console.error("db reset is human-only; use db prune or run from a human terminal");
			return yield* CliExit.set(4);
		}

		// Same project directory as every other command (see `db path`).
		const dbPath = yield* resolveDataPath(dir);

		// Gate 2: a run that may not prompt a person needs --yes. `CliInteractive`
		// is the kit's one decision: a human audience (no --agent / --ci /
		// VITEST_AGENT_AUDIENCE=agent|ci) with a terminal on stdin AND stdout.
		// An audience flag recomputes it from the TTY facts, so `--human` at a
		// real terminal in an agent-detected shell (Claude Code's) prompts.
		if (!yes && !(yield* CliInteractive)) {
			yield* Console.error(
				"db reset requires --yes when the run is not interactive (stdout or stdin is not a TTY, or the audience is not human)",
			);
			return yield* CliExit.set(5);
		}

		// Gate 3: interactive confirmation (only when interactive and no --yes).
		// Core's prompt over the kit's gated `Terminal`; Ctrl-C is `Cancelled`
		// (exit 130, "cancelled; nothing written").
		if (!yes) {
			const confirmed = yield* Prompt.run(Prompt.Confirm({ message: `Wipe ${dbPath}?`, initial: false })).pipe(
				Effect.catchTag("QuitError", () => Effect.fail(Cancelled.make({ reason: "interrupt" }))),
			);
			if (!confirmed) {
				yield* Console.log("aborted");
				return;
			}
		}

		// Perform deletion of data.db and its -shm / -wal companions
		const fs = yield* FileSystem.FileSystem;

		yield* fs.remove(dbPath).pipe(Effect.catch(() => Effect.void));
		yield* fs.remove(`${dbPath}-shm`).pipe(Effect.catch(() => Effect.void));
		yield* fs.remove(`${dbPath}-wal`).pipe(Effect.catch(() => Effect.void));

		yield* Console.log(`Deleted database at ${dbPath}`);
	}),
).pipe(Command.withDescription("Wipe the database (human-only; blocked in agent contexts)"));

// query -----------------------------------------------------------------------

const queryFormatOption = Flag.Literals("format", ["table", "json"]).pipe(
	Flag.withDefault("table"),
	Flag.withDescription("Output format for query results"),
);

const sqlArg = Argument.String("sql").pipe(
	Argument.withDescription("Read-only SQL statement to execute against data.db"),
);

const queryCommand = Command.make("query", { sql: sqlArg, format: queryFormatOption }, ({ sql, format }) =>
	Effect.gen(function* () {
		if (!Str.hasNonWhitespace(sql)) {
			yield* Console.error("db query: missing sql");
			return yield* CliExit.set(2);
		}

		// Same project directory as every other command (see `db path`).
		const { dir } = yield* ProjectDir;
		const dbPath = yield* resolveDataPath(dir);

		// The connection is opened read-only; SQLite enforces the
		// invariant, so any mutation surfaces as a driver error rather
		// than needing parse-time SQL validation here.
		yield* Effect.gen(function* () {
			const client = yield* SqlClient;
			const rows = yield* client.unsafe<Record<string, unknown>>(sql);
			yield* format === "json"
				? CliFormat.printJson(rows, { indent: 0, escape: "invisible" })
				: Console.log(formatDbQuery(rows));
		}).pipe(
			Effect.provide(sqliteClientLayer({ filename: dbPath, readonly: true })),
			Effect.catch((error) => Console.error(`db query: ${Fmt.errorText(error)}`).pipe(Effect.andThen(CliExit.set(3)))),
		);
	}),
).pipe(Command.withDescription("Run a read-only SQL query against the database"));

// import ----------------------------------------------------------------------

const importPathsArg = Argument.String("path").pipe(
	Argument.withDescription("A run record (run.json), or a directory searched at any depth for run.json files"),
	Argument.atLeast(1),
);

const importOriginOption = Flag.Literals("origin", ["ci", "local"]).pipe(
	Flag.optional,
	Flag.withDescription("Where the runs executed, for a record that does not say (one written before plugin 7)"),
);

const importFormatOption = Flag.Literals("format", ["markdown", "json"]).pipe(
	Flag.withDefault("markdown"),
	Flag.withDescription("Output format for the import summary"),
);

const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? "" : "s"}`;

const importCommand = Command.make(
	"import",
	{ paths: importPathsArg, origin: importOriginOption, format: importFormatOption },
	({ paths, origin, format }) =>
		Effect.gen(function* () {
			const result = yield* importRunRecordsEffect({ paths, origin: Option.getOrUndefined(origin) });
			if (format === "json") {
				yield* CliFormat.printJson(result, { escape: "invisible" });
			} else {
				const already = result.skipped > 0 ? `; ${result.skipped} already imported` : "";
				const pruned = result.pruned > 0 ? `; dropped ${plural(result.pruned, "older imported run")}` : "";
				yield* Console.log(
					`Imported ${plural(result.imported, "run")} from ${plural(result.files, "run record")}${already}${pruned}.`,
				);
				for (const error of result.errors) yield* Console.error(`db import: ${error.path} ${error.message}`);
			}
			if (result.errors.length > 0) yield* CliExit.set(1);
		}),
).pipe(
	Command.withDescription(
		"Load run records (run.json) written on another machine, CI above all, so test_history can report the tests that failed there",
	),
	Command.provide(ProjectDataLive),
);

// db parent -------------------------------------------------------------------

const dbParent = Command.make("db").pipe(Command.withDescription("Manage the vitest-agent database"));

export const dbCommand = dbParent.pipe(
	Command.withSubcommands([pathCommand, pruneCommand, resetCommand, queryCommand, importCommand]),
);
