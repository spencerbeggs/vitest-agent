import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { layer as sqliteClientLayer } from "@effect/sql-sqlite-node/SqliteClient";
import * as SqliteMigrator from "@effect/sql-sqlite-node/SqliteMigrator";
import { Effect, Layer } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { PROJECT_MIGRATIONS } from "../src/migrations/index.js";

type Record = globalThis.Record<string, Effect.Effect<void, unknown, SqlClient>>;

const migrateWithFile = (filename: string, record: Record) => {
	const SqliteLayer = sqliteClientLayer({ filename });
	const PlatformLayer = NodeServices.layer;
	const MigratorLayer = SqliteMigrator.layer({
		loader: SqliteMigrator.fromRecord(record as never),
	}).pipe(Layer.provide(Layer.merge(SqliteLayer, PlatformLayer)));
	return Layer.mergeAll(MigratorLayer, SqliteLayer, PlatformLayer);
};

const all = PROJECT_MIGRATIONS as unknown as Record;
const upTo0008: Record = Object.fromEntries(Object.entries(all).slice(0, 8));

const SCOPE_COLUMNS = ["scope_key", "scope_projects", "scope_tags", "scope_repeatable", "scope_filters"];

const scopeColumnInfo = Effect.gen(function* () {
	const sql = yield* SqlClient;
	const columns = yield* sql<{ name: string; type: string; notnull: number }>`
		SELECT name, type, "notnull" FROM pragma_table_info('test_runs')`;
	return columns.filter((c) => SCOPE_COLUMNS.includes(c.name));
});

describe("0009_run_scope", () => {
	it("is registered in PROJECT_MIGRATIONS after 0008", () => {
		expect(Object.keys(PROJECT_MIGRATIONS).slice(7, 9)).toEqual(["0008_module_cache", "0009_run_scope"]);
	});

	it("adds the five nullable scope_* columns to test_runs", async () => {
		const dir = mkdtempSync(join(tmpdir(), "vitest-agent-0009-"));
		try {
			const columns = await Effect.runPromise(
				Effect.provide(scopeColumnInfo, migrateWithFile(join(dir, "data.db"), all)),
			);
			expect(columns.map((c) => c.name)).toEqual(SCOPE_COLUMNS);
			expect(columns.map((c) => c.type)).toEqual(["TEXT", "TEXT", "TEXT", "INTEGER", "TEXT"]);
			expect(columns.every((c) => c.notnull === 0)).toBe(true);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("backfills a full run as the whole-suite scope and leaves a partial run's scope unknown", async () => {
		const dir = mkdtempSync(join(tmpdir(), "vitest-agent-0009-"));
		const file = join(dir, "data.db");
		try {
			await Effect.runPromise(
				Effect.provide(
					Effect.gen(function* () {
						const sql = yield* SqlClient;
						yield* sql`INSERT INTO settings (hash, vitest_version) VALUES ('h', '5')`;
						yield* sql`INSERT INTO test_runs (invocation_id, project, settings_hash, timestamp, reason, duration, total, passed, failed, skipped, scoped) VALUES ('full', 'p', 'h', '2026-01-01T00:00:00.000Z', 'passed', 1, 1, 1, 0, 0, 0)`;
						yield* sql`INSERT INTO test_runs (invocation_id, project, settings_hash, timestamp, reason, duration, total, passed, failed, skipped, scoped) VALUES ('partial', 'p', 'h', '2026-01-02T00:00:00.000Z', 'passed', 1, 1, 1, 0, 0, 1)`;
					}),
					migrateWithFile(file, upTo0008),
				),
			);

			const after = await Effect.runPromise(
				Effect.provide(
					Effect.gen(function* () {
						const sql = yield* SqlClient;
						const rows = yield* sql<{
							invocation_id: string;
							scope_key: string | null;
							scope_repeatable: number | null;
							scope_filters: string | null;
						}>`SELECT invocation_id, scope_key, scope_repeatable, scope_filters FROM test_runs ORDER BY id`;
						const fkCheck = yield* sql<{ table: string }>`PRAGMA foreign_key_check`;
						return { rows, fkCheck };
					}),
					migrateWithFile(file, all),
				),
			);
			expect(after.rows).toEqual([
				{ invocation_id: "full", scope_key: "all", scope_repeatable: 1, scope_filters: "[]" },
				{ invocation_id: "partial", scope_key: null, scope_repeatable: 0, scope_filters: null },
			]);
			expect(after.fkCheck).toEqual([]);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
