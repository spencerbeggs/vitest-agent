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
const upTo0009: Record = Object.fromEntries(Object.entries(all).slice(0, 9));

const withDir = async (body: (file: string) => Promise<void>): Promise<void> => {
	const dir = mkdtempSync(join(tmpdir(), "vitest-agent-0010-"));
	try {
		await body(join(dir, "data.db"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
};

describe("0010_coverage_scope", () => {
	it("is registered in PROJECT_MIGRATIONS after 0009", () => {
		expect(Object.keys(PROJECT_MIGRATIONS).slice(8, 10)).toEqual(["0009_run_scope", "0010_coverage_scope"]);
	});

	it("adds a NOT NULL scope_key defaulting to the whole scope on the three coverage tables", async () => {
		await withDir(async (file) => {
			const columns = await Effect.runPromise(
				Effect.provide(
					Effect.gen(function* () {
						const sql = yield* SqlClient;
						const out: Array<{ table: string; type: string; notnull: number; dflt_value: string | null }> = [];
						for (const table of ["coverage_trends", "file_coverage", "coverage_baselines"]) {
							const info = yield* sql<{ name: string; type: string; notnull: number; dflt_value: string | null }>`
								SELECT name, type, "notnull", dflt_value FROM pragma_table_info(${table})`;
							for (const c of info.filter((c) => c.name === "scope_key")) {
								out.push({ table, type: c.type, notnull: c.notnull, dflt_value: c.dflt_value });
							}
						}
						return out;
					}),
					migrateWithFile(file, all),
				),
			);
			expect(columns).toEqual(
				["coverage_trends", "file_coverage", "coverage_baselines"].map((table) => ({
					table,
					type: "TEXT",
					notnull: 1,
					dflt_value: "'all'",
				})),
			);
		});
	});

	it("backfills existing coverage rows as the whole scope, keeping every baseline row and its id", async () => {
		await withDir(async (file) => {
			await Effect.runPromise(
				Effect.provide(
					Effect.gen(function* () {
						const sql = yield* SqlClient;
						yield* sql`INSERT INTO settings (hash, vitest_version) VALUES ('h', '5')`;
						yield* sql`INSERT INTO files (path) VALUES ('src/a.ts')`;
						yield* sql`INSERT INTO test_runs (invocation_id, project, settings_hash, timestamp, reason, duration, total, passed, failed, skipped, scoped, scope_key, scope_repeatable, scope_filters) VALUES ('whole', 'p', 'h', '2026-01-01T00:00:00.000Z', 'passed', 1, 1, 1, 0, 0, 0, 'all', 1, '[]')`;
						yield* sql`INSERT INTO test_runs (invocation_id, project, settings_hash, timestamp, reason, duration, total, passed, failed, skipped, scoped, scope_key, scope_repeatable, scope_filters) VALUES ('slice', 'p', 'h', '2026-01-02T00:00:00.000Z', 'passed', 1, 1, 1, 0, 0, 1, 'tags=!e2e', 1, '[]')`;
						yield* sql`INSERT INTO test_runs (invocation_id, project, settings_hash, timestamp, reason, duration, total, passed, failed, skipped, scoped, scope_repeatable) VALUES ('legacy', 'p', 'h', '2026-01-03T00:00:00.000Z', 'passed', 1, 1, 1, 0, 0, 1, 0)`;
						for (const runId of [1, 2, 3]) {
							yield* sql`INSERT INTO file_coverage (run_id, file_id, statements, branches, functions, lines) VALUES (${runId}, 1, 50, 50, 50, 50)`;
						}
						yield* sql`INSERT INTO coverage_trends (run_id, project, timestamp, lines, functions, branches, statements, direction) VALUES (1, 'p', '2026-01-01T00:00:00.000Z', 80, 80, 80, 80, 'stable')`;
						yield* sql`INSERT INTO coverage_baselines (project, kind, metric, value, pattern, updated_at) VALUES ('__global__', 'baseline', 'lines', 80, '', 't')`;
						yield* sql`INSERT INTO coverage_baselines (project, kind, metric, value, pattern, updated_at) VALUES ('__global__', 'target', 'lines', 90, 'src/**', 't')`;
					}),
					migrateWithFile(file, upTo0009),
				),
			);

			const after = await Effect.runPromise(
				Effect.provide(
					Effect.gen(function* () {
						const sql = yield* SqlClient;
						const fileCoverage = yield* sql<{
							run_id: number;
							scope_key: string;
						}>`SELECT run_id, scope_key FROM file_coverage ORDER BY run_id`;
						const trends = yield* sql<{ scope_key: string }>`SELECT scope_key FROM coverage_trends`;
						// Another scope at the same timestamp is a second row, not a
						// replacement of the whole-workspace one.
						yield* sql`INSERT OR REPLACE INTO coverage_trends (run_id, project, timestamp, lines, functions, branches, statements, direction, scope_key) VALUES (2, 'p', '2026-01-01T00:00:00.000Z', 40, 40, 40, 40, 'stable', 'tags=!e2e')`;
						const trendSeries = yield* sql<{
							scope_key: string;
							lines: number;
						}>`SELECT scope_key, lines FROM coverage_trends ORDER BY scope_key`;
						const trendIndexes = yield* sql<{
							name: string;
						}>`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'coverage_trends' AND name LIKE 'idx_%' ORDER BY name`;
						const baselines = yield* sql<{
							id: number;
							kind: string;
							value: number;
							pattern: string;
							scope_key: string;
						}>`SELECT id, kind, value, pattern, scope_key FROM coverage_baselines ORDER BY id`;
						// The rebuilt table takes a second row for another scope...
						yield* sql`INSERT INTO coverage_baselines (project, kind, metric, value, pattern, updated_at, scope_key) VALUES ('__global__', 'baseline', 'lines', 40, '', 't', 'tags=!e2e')`;
						// ...and still refuses a duplicate within one.
						const duplicate = yield* Effect.exit(
							sql`INSERT INTO coverage_baselines (project, kind, metric, value, pattern, updated_at) VALUES ('__global__', 'baseline', 'lines', 81, '', 't')`,
						);
						const leftover = yield* sql<{
							name: string;
						}>`SELECT name FROM sqlite_master WHERE name IN ('coverage_baselines_scoped', 'coverage_trends_scoped')`;
						return {
							fileCoverage,
							trends,
							trendSeries,
							trendIndexes,
							baselines,
							duplicate: duplicate._tag,
							leftover,
						};
					}),
					migrateWithFile(file, all),
				),
			);
			expect(after.fileCoverage).toEqual([
				{ run_id: 1, scope_key: "all" },
				{ run_id: 2, scope_key: "tags=!e2e" },
				{ run_id: 3, scope_key: "all" },
			]);
			expect(after.trends).toEqual([{ scope_key: "all" }]);
			expect(after.trendSeries).toEqual([
				{ scope_key: "all", lines: 80 },
				{ scope_key: "tags=!e2e", lines: 40 },
			]);
			expect(after.trendIndexes).toEqual([{ name: "idx_coverage_trends_lookup" }, { name: "idx_coverage_trends_run" }]);
			expect(after.baselines).toEqual([
				{ id: 1, kind: "baseline", value: 80, pattern: "", scope_key: "all" },
				{ id: 2, kind: "target", value: 90, pattern: "src/**", scope_key: "all" },
			]);
			expect(after.duplicate).toBe("Failure");
			expect(after.leftover).toEqual([]);
		});
	});
});
