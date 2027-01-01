/**
 * Imported run records (issue 810): `importedRunsOf` maps a `run.json` to
 * rows, `DataStore.importRuns` writes them once, `DataReader.getImportedHistory`
 * answers which tests failed in them, and `importRunRecordsEffect` reads the
 * files.
 */

import { MemoryFileSystem } from "@effected/memfs";
import type { AgentReport, RunReportFile } from "@vitest-agent/sdk";
import type { FileSystem } from "effect";
import { Effect, Layer, Path } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { importedRunsOf } from "../src/lib/import-run-report.js";
import { PROJECT_MIGRATIONS } from "../src/migrations/index.js";
import { importRunRecordsEffect } from "../src/programs/import-run-records.js";
import { DataReader } from "../src/services/DataReader.js";
import { DataStore, IMPORTED_RUNS_KEEP } from "../src/services/DataStore.js";
import { makeTestLayer } from "../src/testing/index.js";

const report = (day: number, failing: ReadonlyArray<string>, overrides: Partial<AgentReport> = {}): AgentReport => ({
	timestamp: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`,
	project: "app",
	reason: failing.length > 0 ? "failed" : "passed",
	summary: { total: 10, passed: 10 - failing.length, failed: failing.length, skipped: 0, duration: 1200 },
	failed:
		failing.length === 0
			? []
			: [
					{
						file: "src/app.test.ts",
						state: "failed",
						tests: [
							...failing.map((fullName) => ({
								name: fullName,
								fullName,
								state: "failed" as const,
								duration: 12,
								errors: [{ message: `${fullName} broke on day ${day}` }],
							})),
							{ name: "skipped one", fullName: "skipped one", state: "skipped" as const },
						],
					},
				],
	unhandledErrors: [],
	failedFiles: failing.length === 0 ? [] : ["src/app.test.ts"],
	...overrides,
});

const record = (day: number, failing: ReadonlyArray<string>, runId = `run-${day}`): RunReportFile => ({
	schemaVersion: 1,
	generatedAt: `2026-11-${String(day).padStart(2, "0")}T10:00:01.000Z`,
	reports: [report(day, failing)],
	origin: {
		kind: "ci",
		provider: "github-actions",
		runId,
		attempt: "1",
		job: "test",
		commit: `sha-${day}`,
		ref: "main",
	},
});

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient>) =>
	Effect.runPromise(Effect.provide(effect, makeTestLayer(":memory:")));

describe("0011_imported_runs", () => {
	it("is registered after 0010", () => {
		expect(Object.keys(PROJECT_MIGRATIONS).slice(9, 11)).toEqual(["0010_coverage_scope", "0011_imported_runs"]);
	});

	it("creates the two imported tables", async () => {
		const tables = await run(
			Effect.gen(function* () {
				const sql = yield* SqlClient;
				const rows = yield* sql<{ name: string }>`
					SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'imported_%' ORDER BY name`;
				return rows.map((r) => r.name);
			}),
		);
		expect(tables).toEqual(["imported_runs", "imported_test_failures"]);
	});
});

describe("importedRunsOf", () => {
	it("skips the report of an error that stopped the run before collection", () => {
		const { project: _project, ...errored } = report(3, [], {
			reason: "failed",
			summary: { total: 0, passed: 0, failed: 0, skipped: 0, duration: 0 },
			unhandledErrors: [{ message: "global setup broke" }],
		});
		expect(importedRunsOf({ ...record(3, []), reports: [errored] }, { kind: "local" })).toEqual([]);
	});

	it("maps each project report to a run with its failed tests only", () => {
		const [row] = importedRunsOf(record(3, ["adds", "subtracts"]), { kind: "local" });
		expect(row).toMatchObject({
			origin: "ci",
			provider: "github-actions",
			runId: "run-3",
			commitSha: "sha-3",
			ref: "main",
			project: "app",
			reason: "failed",
			total: 10,
			failed: 2,
		});
		expect(row?.failures).toEqual([
			{ modulePath: "src/app.test.ts", fullName: "adds", duration: 12, errorMessage: "adds broke on day 3" },
			{ modulePath: "src/app.test.ts", fullName: "subtracts", duration: 12, errorMessage: "subtracts broke on day 3" },
		]);
	});

	it("uses the fallback origin only when the record names none", () => {
		const { origin: _origin, ...bare } = record(3, []);
		const [row] = importedRunsOf(bare, { kind: "ci" });
		expect(row).toMatchObject({ origin: "ci", provider: null, runId: null, commitSha: null });
	});

	it("names the project default when the report has none", () => {
		const { project: _project, ...unnamed } = report(3, []);
		const [row] = importedRunsOf({ ...record(3, []), reports: [unnamed] }, { kind: "ci" });
		expect(row?.project).toBe("default");
	});

	it("takes the recorded project key over a missing project name", () => {
		const { project: _project, ...unnamed } = report(3, []);
		const [row] = importedRunsOf({ ...record(3, []), reports: [{ ...unnamed, projectKey: "unit" }] }, { kind: "ci" });
		expect(row?.project).toBe("unit");
	});

	it("gives two jobs of one CI run different keys", () => {
		const a = importedRunsOf(record(3, []), { kind: "ci" })[0];
		const other = record(3, []);
		const b = importedRunsOf(
			{ ...other, origin: { ...other.origin, kind: "ci", job: "test-windows" } },
			{ kind: "ci" },
		)[0];
		expect(a?.importKey).not.toBe(b?.importKey);
	});
});

describe("DataStore.importRuns and DataReader.getImportedHistory", () => {
	it("writes a record once and reports the tests that failed", async () => {
		const result = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				const reader = yield* DataReader;
				const rows = [
					...importedRunsOf(record(1, []), { kind: "ci" }),
					...importedRunsOf(record(2, ["adds"]), { kind: "ci" }),
					...importedRunsOf(record(3, ["adds", "subtracts"]), { kind: "ci" }),
					...importedRunsOf(record(4, ["subtracts"]), { kind: "ci" }),
				];
				const first = yield* store.importRuns(rows);
				const second = yield* store.importRuns(rows);
				const history = yield* reader.getImportedHistory("app");
				const narrowed = yield* reader.getImportedHistory("app", { testName: "adds" });
				const capped = yield* reader.getImportedHistory("app", { maxTests: 1 });
				const local = yield* reader.getImportedHistory("app", { origin: "local" });
				const other = yield* reader.getImportedHistory("lib");
				return { first, second, history, narrowed, capped, local, other };
			}),
		);
		expect(result.first).toEqual({ imported: 4, skipped: 0, pruned: 0 });
		expect(result.second).toEqual({ imported: 0, skipped: 4, pruned: 0 });
		expect(result.history).toMatchObject({
			origin: "ci",
			runs: 4,
			failedRuns: 3,
			firstRun: "2026-11-01T10:00:00.000Z",
			lastRun: "2026-11-04T10:00:00.000Z",
			lastRunCommit: "sha-4",
			lastRunRef: "main",
			totalTests: 2,
		});
		expect(result.history.tests).toEqual([
			{
				fullName: "subtracts",
				modulePath: "src/app.test.ts",
				failedRuns: 2,
				lastFailedAt: "2026-11-04T10:00:00.000Z",
				lastFailedCommit: "sha-4",
				lastFailedRef: "main",
				lastErrorMessage: "subtracts broke on day 4",
				failedInLatestRun: true,
			},
			{
				fullName: "adds",
				modulePath: "src/app.test.ts",
				failedRuns: 2,
				lastFailedAt: "2026-11-03T10:00:00.000Z",
				lastFailedCommit: "sha-3",
				lastFailedRef: "main",
				lastErrorMessage: "adds broke on day 3",
				failedInLatestRun: false,
			},
		]);
		expect(result.narrowed.tests.map((t) => t.fullName)).toEqual(["adds"]);
		expect(result.narrowed.runs).toBe(4);
		expect(result.capped.tests).toHaveLength(1);
		expect(result.capped.totalTests).toBe(2);
		expect(result.local).toMatchObject({ runs: 0, firstRun: null, lastRun: null, tests: [] });
		expect(result.other.runs).toBe(0);
	});

	it("counts every job of the newest CI run as the latest run", async () => {
		const history = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				const reader = yield* DataReader;
				// Two matrix legs of CI run 9: the same job name, so the same
				// coordinates, told apart by their timestamps.
				const linux = { ...record(8, ["linux only"], "9") };
				const windows = { ...record(9, ["windows only"], "9") };
				const older = record(7, ["old failure"], "8");
				yield* store.importRuns([linux, windows, older].flatMap((r) => importedRunsOf(r, { kind: "ci" })));
				return yield* reader.getImportedHistory("app");
			}),
		);
		expect(history.tests.map((t) => [t.fullName, t.failedInLatestRun])).toEqual([
			["windows only", true],
			["linux only", true],
			["old failure", false],
		]);
	});

	it("narrows runs and failures to one scope", async () => {
		const result = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				const reader = yield* DataReader;
				const scoped = (day: number, key: string, failing: ReadonlyArray<string>) =>
					importedRunsOf(record(day, failing), { kind: "ci" }).map((row) => ({ ...row, scopeKey: key }));
				yield* store.importRuns([...scoped(1, "all", ["whole"]), ...scoped(2, "tags=int", ["slice"])]);
				return {
					all: yield* reader.getImportedHistory("app", { scopeKey: "all" }),
					slice: yield* reader.getImportedHistory("app", { scopeKey: "tags=int" }),
					every: yield* reader.getImportedHistory("app"),
				};
			}),
		);
		expect([result.all.runs, result.all.tests.map((t) => t.fullName)]).toEqual([1, ["whole"]]);
		expect([result.slice.runs, result.slice.tests.map((t) => t.fullName)]).toEqual([1, ["slice"]]);
		expect(result.slice.tests[0]?.failedInLatestRun).toBe(true);
		expect(result.every.runs).toBe(2);
	});

	it("leaves the project's own runs and history untouched", async () => {
		const counts = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				const sql = yield* SqlClient;
				yield* store.importRuns(importedRunsOf(record(2, ["adds"]), { kind: "ci" }));
				const runs = yield* sql<{ n: number }>`SELECT COUNT(*) AS n FROM test_runs`;
				const history = yield* sql<{ n: number }>`SELECT COUNT(*) AS n FROM test_history`;
				return { runs: runs[0]?.n, history: history[0]?.n };
			}),
		);
		expect(counts).toEqual({ runs: 0, history: 0 });
	});

	it("keeps only the newest imported runs of a project", async () => {
		const result = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				const reader = yield* DataReader;
				const base = importedRunsOf(record(1, ["adds"]), { kind: "ci" })[0];
				if (base === undefined) return yield* Effect.die("no base row");
				const rows = Array.from({ length: IMPORTED_RUNS_KEEP + 3 }, (_, i) => ({
					...base,
					importKey: `key-${i}`,
					timestamp: new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString(),
				}));
				const written = yield* store.importRuns(rows);
				const history = yield* reader.getImportedHistory("app");
				return { written, history };
			}),
		);
		expect(result.written).toEqual({ imported: IMPORTED_RUNS_KEEP + 3, skipped: 0, pruned: 3 });
		expect(result.history.runs).toBe(IMPORTED_RUNS_KEEP);
		expect(result.history.tests[0]?.failedRuns).toBe(IMPORTED_RUNS_KEEP);
	});
});

describe("importRunRecordsEffect", () => {
	const { origin: _origin, ...withoutOrigin } = record(7, ["adds"]);
	const files = MemoryFileSystem.layerWith({
		"/artifacts/100/run.json": JSON.stringify(record(5, ["adds"], "100")),
		"/artifacts/101/nested/run.json": JSON.stringify(record(6, [], "101")),
		"/artifacts/101/nested/summary.md": "# not a record",
		"/old/run.json": JSON.stringify(withoutOrigin),
		"/broken/run.json": "{ not json",
		"/empty/readme.txt": "nothing here",
	});
	const runFiles = <A, E>(
		effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient | Path.Path | FileSystem.FileSystem>,
	) => Effect.runPromise(Effect.provide(effect, Layer.mergeAll(makeTestLayer(":memory:"), files, Path.layer)));

	it("imports every run.json under a directory", async () => {
		const result = await runFiles(
			Effect.gen(function* () {
				const first = yield* importRunRecordsEffect({ paths: ["/artifacts"] });
				const again = yield* importRunRecordsEffect({ paths: ["/artifacts/100/run.json"] });
				const history = yield* (yield* DataReader).getImportedHistory("app");
				return { first, again, history };
			}),
		);
		expect(result.first).toEqual({ files: 2, imported: 2, skipped: 0, pruned: 0, errors: [] });
		expect(result.again).toEqual({ files: 1, imported: 0, skipped: 1, pruned: 0, errors: [] });
		expect(result.history.runs).toBe(2);
		expect(result.history.tests.map((t) => t.fullName)).toEqual(["adds"]);
	});

	it("reports the paths it could not import and imports the rest", async () => {
		const result = await runFiles(
			importRunRecordsEffect({
				paths: ["/missing", "/empty", "/broken/run.json", "/old/run.json", "/artifacts/100/run.json"],
			}),
		);
		expect(result.imported).toBe(1);
		expect(result.errors).toEqual([
			{ path: "/missing", message: "cannot be read" },
			{ path: "/empty", message: "holds no run.json" },
			{ path: "/broken/run.json", message: "is not a run record (run.json, schemaVersion 1)" },
			{ path: "/old/run.json", message: "does not say where it ran; pass --origin ci or --origin local" },
		]);
	});

	it("takes the origin flag for a record that names none", async () => {
		const result = await runFiles(
			Effect.gen(function* () {
				const imported = yield* importRunRecordsEffect({ paths: ["/old/run.json"], origin: "ci" });
				const history = yield* (yield* DataReader).getImportedHistory("app");
				return { imported, history };
			}),
		);
		expect(result.imported).toMatchObject({ files: 1, imported: 1, errors: [] });
		expect(result.history).toMatchObject({ runs: 1, lastRunCommit: null });
	});
});
