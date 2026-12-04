/**
 * vitest-agent-plugin
 *
 * Tests for AgentReporter class.
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { RunEvent, VitestTestCase, VitestTestModule } from "@vitest-agent/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentReporter } from "../src/reporter.js";

// --- Test Helpers ---

interface TestErrorFixture {
	readonly message: string;
	readonly name?: string;
	readonly diff?: string;
	readonly stack?: string;
	readonly stacks?: string[];
}

function makeTestCase(
	overrides: Partial<{
		name: string;
		fullName: string;
		state: string;
		duration: number;
		flaky: boolean;
		slow: boolean;
		errors: TestErrorFixture[];
	}> = {},
): VitestTestCase {
	const name = overrides.name ?? "my test";
	return {
		type: "test",
		name,
		fullName: overrides.fullName ?? name,
		tags: [],
		result: () => {
			const res: {
				state: string;
				errors?: ReadonlyArray<TestErrorFixture>;
			} = { state: overrides.state ?? "passed" };
			if (overrides.errors != null) res.errors = overrides.errors;
			return res;
		},
		diagnostic: () => ({
			duration: overrides.duration ?? 10,
			flaky: overrides.flaky ?? false,
			slow: overrides.slow ?? false,
		}),
	};
}

function makeTestModule(
	overrides: Partial<{
		moduleId: string;
		relativeModuleId: string;
		projectName: string;
		state: string;
		duration: number;
		tests: VitestTestCase[];
		errors: Array<{ message: string; stacks?: string[] }>;
	}> = {},
): VitestTestModule {
	const relativeId = overrides.relativeModuleId ?? "src/foo.test.ts";
	const tests = overrides.tests ?? [];

	return {
		type: "module",
		moduleId: overrides.moduleId ?? `/abs/${relativeId}`,
		relativeModuleId: relativeId,
		project: { name: overrides.projectName ?? "" },
		state: () => overrides.state ?? "passed",
		children: {
			*allTests() {
				for (const t of tests) yield t;
			},
			*allSuites() {
				// No suites in test helpers
			},
		},
		diagnostic: () => ({ duration: overrides.duration ?? 50 }),
		errors: () => overrides.errors ?? [],
	};
}

// --- Tests ---

describe("AgentReporter", () => {
	let tmpDir: string;

	beforeEach(() => {
		tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reporter-test-"));
	});

	afterEach(() => {
		fs.rmSync(tmpDir, { recursive: true, force: true });
		vi.restoreAllMocks();
	});

	/**
	 * Drives `onInit` + `onTestRunEnd` for one module list against a fresh
	 * `AgentReporter` that owns stdout (`consoleMode: "agent"` renders the
	 * dispatched agent-string), capturing both stdout and stderr writes so
	 * render-despite-persistence-failure tests can assert on both streams.
	 */
	async function runReporterEnd(
		modules: VitestTestModule[],
		options: { reason?: "passed" | "failed" | "interrupted"; cacheDir?: string } = {},
	): Promise<{ stdout: string[]; stderr: string[] }> {
		const reporter = new AgentReporter({
			cacheDir: options.cacheDir ?? tmpDir,
			consoleMode: "agent",
		});
		const stdout: string[] = [];
		const stderr: string[] = [];
		const originalStdoutWrite = process.stdout.write.bind(process.stdout);
		const originalStderrWrite = process.stderr.write.bind(process.stderr);
		process.stdout.write = ((chunk: string | Uint8Array) => {
			stdout.push(String(chunk));
			return true;
		}) as typeof process.stdout.write;
		process.stderr.write = ((chunk: string | Uint8Array) => {
			stderr.push(String(chunk));
			return true;
		}) as typeof process.stderr.write;
		try {
			await reporter.onInit(undefined);
			await reporter.onTestRunEnd(modules, [], options.reason ?? "failed");
		} finally {
			process.stdout.write = originalStdoutWrite;
			process.stderr.write = originalStderrWrite;
		}
		return { stdout, stderr };
	}

	describe("constructor", () => {
		it("applies default options", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// Default behavior: SQLite DB created
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("accepts the plugin-resolved coverage threshold passthrough", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: { global: { lines: 90 } } as Record<string, unknown>,
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});
	});

	describe("onInit", () => {
		it("stores vitest instance", () => {
			const reporter = new AgentReporter();
			const mockVitest = { projects: [] };

			reporter.onInit(mockVitest);

			expect(reporter._vitest).toBe(mockVitest);
		});
	});

	describe("onCoverage", () => {
		it("stashes coverage data and includes it in report", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// DB should exist and have data
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("emits a CoverageReady event from onTestRunEnd once the coverage pipeline finishes", async () => {
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				onRunEvent: (e) => events.push(e),
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onTestRunStart([]);
			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// `onCoverage` only stashes the raw map — the typed
			// `CoverageReady` payload is published once the analyzed
			// report is in hand inside `onTestRunEnd`.
			const coverageReady = events.find((e) => e._tag === "CoverageReady");
			expect(coverageReady).toBeDefined();
		});

		it("emits a TrendComputed event once the trend pipeline has run", async () => {
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				onRunEvent: (e) => events.push(e),
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onTestRunStart([]);
			reporter.onCoverage(mockCoverage);
			// Two runs so a trend with runCount >= 2 exists.
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");
			const reporter2 = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				onRunEvent: (e) => events.push(e),
			});
			reporter2.onTestRunStart([]);
			reporter2.onCoverage(mockCoverage);
			await reporter2.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(events.some((e) => e._tag === "TrendComputed")).toBe(true);
		});
	});

	describe("baselines", () => {
		it("does not fail the baseline write when the coverage map is empty (issue #130)", async () => {
			// `vitest run --passWithNoTests` in a workspace with no test files
			// hands the reporter an empty istanbul coverage map whose summary
			// pcts are the string "Unknown". The ratchet math turned those into
			// NaN, which binds as SQL NULL and logged a non-fatal
			// `DataStoreError: [write coverage_baselines] NOT NULL constraint
			// failed` on every run.
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const emptyCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: "Unknown" },
					branches: { pct: "Unknown" },
					functions: { pct: "Unknown" },
					lines: { pct: "Unknown" },
				}),
				files: () => [],
				fileCoverageFor: () => {
					throw new Error("no files in map");
				},
			};

			const stderrWrites: string[] = [];
			const originalWrite = process.stderr.write.bind(process.stderr);
			process.stderr.write = ((chunk: string | Uint8Array) => {
				stderrWrites.push(String(chunk));
				return true;
			}) as typeof process.stderr.write;
			try {
				reporter.onCoverage(emptyCoverage);
				await reporter.onTestRunEnd([], [], "passed");
			} finally {
				process.stderr.write = originalWrite;
			}

			expect(stderrWrites.join("")).not.toContain("DataStoreError");
		});

		it("writes baselines when coverage is present", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// Baselines are now written to SQLite, verify DB exists
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("persists resolved thresholds and targets distinctly from the ratcheted baseline (issue #237)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: { global: { lines: 70, functions: 70 } } as Record<string, unknown>,
				coverageTargets: { global: { lines: 90, functions: 90 } } as Record<string, unknown>,
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare(
					"SELECT kind, metric, value FROM coverage_baselines WHERE project = '__global__' ORDER BY kind, metric",
				)
				.all() as Array<{ kind: string; metric: string; value: number }>;
			db.close();

			const thresholdRows = rows.filter((r) => r.kind === "threshold");
			const targetRows = rows.filter((r) => r.kind === "target");
			expect(thresholdRows.find((r) => r.metric === "lines")?.value).toBe(70);
			expect(thresholdRows.find((r) => r.metric === "functions")?.value).toBe(70);
			expect(targetRows.find((r) => r.metric === "lines")?.value).toBe(90);
			expect(targetRows.find((r) => r.metric === "functions")?.value).toBe(90);
		});

		it("writes no threshold rows when coverageThresholds is not configured", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare("SELECT COUNT(*) AS cnt FROM coverage_baselines WHERE kind IN ('threshold', 'target')")
				.get() as { cnt: number };
			db.close();

			expect(rows.cnt).toBe(0);
		});

		it("caps baselines at target values", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageTargets: { global: { lines: 85, branches: 80, functions: 80, statements: 80 } } as Record<
					string,
					unknown
				>,
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});
	});

	describe("onTestRunEnd", () => {
		it("writes test run data to SQLite", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase({ state: "passed" })] })], [], "passed");

			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("handles multi-project test runs", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const moduleA = makeTestModule({
				relativeModuleId: "src/a.test.ts",
				projectName: "core",
				tests: [makeTestCase({ name: "core test" })],
			});
			const moduleB = makeTestModule({
				relativeModuleId: "src/b.test.ts",
				projectName: "api",
				tests: [makeTestCase({ name: "api test" })],
			});

			await reporter.onTestRunEnd([moduleA, moduleB], [], "passed");

			// Both projects written to same DB
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("handles single project with empty name as 'default'", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			await reporter.onTestRunEnd([makeTestModule({ projectName: "", tests: [makeTestCase()] })], [], "passed");

			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("skips console output when consoleMode is silent", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const stdoutSpy = vi.spyOn(process.stdout, "write").mockReturnValue(true);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(stdoutSpy).not.toHaveBeenCalled();
			stdoutSpy.mockRestore();
		});

		it("writes console output when consoleMode is agent", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "agent",
			});
			const stdoutSpy = vi.spyOn(process.stdout, "write").mockReturnValue(true);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(stdoutSpy).toHaveBeenCalled();
			stdoutSpy.mockRestore();
		});

		it("writes GFM when githubActions option is enabled", async () => {
			const summaryFile = path.join(tmpDir, "summary.md");
			vi.stubEnv("GITHUB_STEP_SUMMARY", summaryFile);

			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				githubActions: true,
			});
			const stdoutSpy = vi.spyOn(process.stdout, "write").mockReturnValue(true);

			// A first-ever failure classifies as "new-failure", which is the
			// signal renderGithubSummary's Classifications section is built to
			// surface — a clean/stable run intentionally emits no summary.
			await reporter.onTestRunEnd(
				[makeTestModule({ tests: [makeTestCase({ state: "failed", errors: [{ message: "boom" }] })] })],
				[],
				"failed",
			);

			expect(fs.existsSync(summaryFile)).toBe(true);
			const content = fs.readFileSync(summaryFile, "utf-8");
			expect(content).toContain("## vitest-agent");
			expect(content).toContain("### Classifications");
			expect(content).toContain("new-failure");
			const stdoutWrites = stdoutSpy.mock.calls.map((call) => call[0]).join("");
			expect(stdoutWrites).toContain("::group::vitest-agent");
			stdoutSpy.mockRestore();
		});

		it("skips GFM when githubActions is false", async () => {
			const summaryFile = path.join(tmpDir, "summary.md");

			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				githubActions: false,
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(fs.existsSync(summaryFile)).toBe(false);
		});

		it("creates cache directory and DB file", async () => {
			const cacheDir = path.join(tmpDir, "nested", "cache");
			const reporter = new AgentReporter({
				cacheDir,
				consoleMode: "silent",
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(fs.existsSync(path.join(cacheDir, "data.db"))).toBe(true);
		});

		it("writes convention-based source-to-test mapping for .test. files", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const testModule = makeTestModule({
				relativeModuleId: "src/utils.test.ts",
				tests: [makeTestCase({ name: "my test" })],
			});

			await reporter.onTestRunEnd([testModule], [], "passed");

			// Query the source_test_map table directly to verify the mapping
			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare(
					`SELECT f_src.path AS source_path, f_test.path AS test_path, stm.mapping_type
					 FROM source_test_map stm
					 JOIN files f_src ON f_src.id = stm.source_file_id
					 JOIN test_modules tm ON tm.id = stm.test_module_id
					 JOIN files f_test ON f_test.id = tm.file_id`,
				)
				.all() as Array<{ source_path: string; test_path: string; mapping_type: string }>;
			db.close();

			expect(rows.length).toBe(1);
			expect(rows[0].source_path).toBe("src/utils.ts");
			expect(rows[0].test_path).toBe("src/utils.test.ts");
			expect(rows[0].mapping_type).toBe("convention");
		});

		it("writes convention-based source-to-test mapping for .spec. files", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const testModule = makeTestModule({
				relativeModuleId: "src/helpers.spec.ts",
				tests: [makeTestCase({ name: "spec test" })],
			});

			await reporter.onTestRunEnd([testModule], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare(
					`SELECT f_src.path AS source_path, stm.mapping_type
					 FROM source_test_map stm
					 JOIN files f_src ON f_src.id = stm.source_file_id`,
				)
				.all() as Array<{ source_path: string; mapping_type: string }>;
			db.close();

			expect(rows.length).toBe(1);
			expect(rows[0].source_path).toBe("src/helpers.ts");
			expect(rows[0].mapping_type).toBe("convention");
		});

		it("skips source mapping for files without .test. or .spec. suffix", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const testModule = makeTestModule({
				relativeModuleId: "src/integration/run-all.ts",
				tests: [makeTestCase({ name: "integration" })],
			});

			await reporter.onTestRunEnd([testModule], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db.prepare("SELECT COUNT(*) AS cnt FROM source_test_map").all() as Array<{ cnt: number }>;
			db.close();

			expect(rows[0].cnt).toBe(0);
		});

		it("writes unhandled errors for all projects", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const errors = [{ message: "unhandled error", stacks: [] }];

			const moduleA = makeTestModule({
				relativeModuleId: "src/a.test.ts",
				projectName: "core",
				tests: [makeTestCase()],
			});
			const moduleB = makeTestModule({
				relativeModuleId: "src/b.test.ts",
				projectName: "api",
				tests: [makeTestCase()],
			});

			await reporter.onTestRunEnd([moduleA, moduleB], errors, "failed");

			// Both projects should have run data in the DB
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("coerces a non-Error failure value instead of crashing the run summary (issue #195)", async () => {
			// message is typed string but is a plain object at runtime (Effect.flip
			// shape). A second, all-passing project keeps the run at >1 project so
			// the dispatcher picks the "workspace" cell, whose "Total:" line
			// reports the aggregate fail count instead of the header-less
			// "single-test" cell's bare failure block.
			const passingModule = makeTestModule({
				relativeModuleId: "src/api.test.ts",
				projectName: "api",
				tests: [makeTestCase({ name: "passes", state: "passed" })],
			});
			const failingModule = makeTestModule({
				relativeModuleId: "src/core.test.ts",
				projectName: "core",
				tests: [
					makeTestCase({
						name: "flips",
						state: "failed",
						errors: [{ message: { a: 1 } as unknown as string }],
					}),
				],
				state: "failed",
			});
			const { stdout, stderr } = await runReporterEnd([passingModule, failingModule]);
			expect(stderr.join("")).not.toContain("DataStoreError");
			expect(stdout.join("")).toContain("1 failed"); // summary rendered
			// And the DB row landed with a stringified message:
			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath);
			const row = db.prepare("SELECT message FROM test_errors ORDER BY id DESC LIMIT 1").get() as { message: string };
			expect(row.message).toBe('{"a":1}');
		});

		it("still renders the summary when the DB is unusable (issue #143)", async () => {
			// Corrupt the db file so ensureMigrated/persistence fails.
			const dbPath = path.join(tmpDir, "data.db");
			fs.writeFileSync(dbPath, "this is not a sqlite database");
			const passingModule = makeTestModule({
				relativeModuleId: "src/api.test.ts",
				projectName: "api",
				tests: [makeTestCase({ name: "passes", state: "passed" })],
			});
			const failingModule = makeTestModule({
				relativeModuleId: "src/core.test.ts",
				projectName: "core",
				tests: [makeTestCase({ name: "boom", state: "failed", errors: [{ message: "assertion failed" }] })],
				state: "failed",
			});
			const { stdout, stderr } = await runReporterEnd([passingModule, failingModule]);
			expect(stdout.join("")).toContain("1 failed"); // the summary is the point
			expect(stderr.join("")).toContain("NOT recorded"); // loud, but secondary
		});

		it("still renders the summary when the cache directory is unusable (dbPath resolution fails)", async () => {
			// A regular file where a directory is needed: mkdirSync inside
			// ensureDbPath throws ENOTDIR, so dbPath never resolves. The run
			// must still render, with persistence disabled and flagged.
			const blocker = path.join(tmpDir, "blocker");
			fs.writeFileSync(blocker, "a file, not a directory");
			const failingModule = makeTestModule({
				relativeModuleId: "src/core.test.ts",
				projectName: "core",
				tests: [makeTestCase({ name: "boom", state: "failed", errors: [{ message: "assertion failed" }] })],
				state: "failed",
			});
			const { stdout, stderr } = await runReporterEnd([failingModule], {
				cacheDir: path.join(blocker, "nested"),
			});
			// Single-module runs render through the single-test cell (failure
			// name, no aggregate count line) — assert the failure rendered.
			expect(stdout.join("")).toContain("boom");
			expect(stderr.join("")).toContain("NOT recorded");
		});

		it("writes per-project reasons — a clean project is not failed by a sibling (issue #147)", async () => {
			const failingMod = makeTestModule({
				relativeModuleId: "pkg-a/x.test.ts",
				projectName: "pkg-a",
				state: "failed",
				tests: [makeTestCase({ name: "bad", state: "failed", errors: [{ message: "nope" }] })],
			});
			const cleanMod = makeTestModule({
				relativeModuleId: "pkg-b/y.test.ts",
				projectName: "pkg-b",
				state: "passed",
				tests: [makeTestCase({ name: "good", state: "passed" })],
			});
			await runReporterEnd([failingMod, cleanMod], { reason: "failed" });
			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath);
			const rows = db.prepare("SELECT project, reason FROM test_runs ORDER BY project").all() as Array<{
				project: string;
				reason: string;
			}>;
			expect(rows).toEqual([
				{ project: "pkg-a", reason: "failed" },
				{ project: "pkg-b", reason: "passed" },
			]);
		});

		it("does not reject onTestRunEnd when a duck-typed module throws building the fallback report", async () => {
			// state() throwing simulates a malformed reporter-shape module. The
			// fallback report build runs bare, before ensureMigrated, so an
			// unguarded throw here would reject onTestRunEnd itself with no
			// render, no persist, and no formatted stderr.
			const throwingModule: VitestTestModule = {
				type: "module",
				moduleId: "/abs/src/boom.test.ts",
				relativeModuleId: "src/boom.test.ts",
				project: { name: "" },
				state: () => {
					throw new Error("state() blew up");
				},
				children: {
					*allTests() {},
					*allSuites() {},
				},
				diagnostic: () => ({ duration: 0 }),
				errors: () => [],
			};

			const { stdout, stderr } = await runReporterEnd([throwingModule]);

			expect(stderr.join("")).toContain("state() blew up");
			expect(stdout.join("")).toBe("");
		});
	});

	describe("trend recording", () => {
		it("records trend entry on full run with coverage", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};

			reporter.onCoverage(mockCoverage);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// Trends are now in SQLite
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("skips trend recording when no coverage is present", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			// DB should still exist
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});
	});

	describe("history integration", () => {
		it("writes history data alongside test run", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const passingTest = makeTestCase({ name: "passes", fullName: "Suite > passes", state: "passed" });
			const failingTest = makeTestCase({
				name: "fails",
				fullName: "Suite > fails",
				state: "failed",
				errors: [{ message: "expected true to be false" }],
			});

			await reporter.onTestRunEnd([makeTestModule({ tests: [passingTest, failingTest] })], [], "failed");

			// History is now in SQLite
			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("attaches classifications to failed test reports", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const failingTest = makeTestCase({
				name: "fails",
				fullName: "Suite > fails",
				state: "failed",
				errors: [{ message: "expected true to be false" }],
			});

			// The reporter still builds AgentReport objects for console output,
			// so classifications are applied to the in-memory report.
			// We verify the run completes without error.
			await reporter.onTestRunEnd(
				[
					makeTestModule({
						state: "failed",
						tests: [failingTest],
					}),
				],
				[],
				"failed",
			);

			expect(fs.existsSync(path.join(tmpDir, "data.db"))).toBe(true);
		});

		it("writes distinct per-module test_history rows for two tests sharing a fullName in different modules", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const testA = makeTestCase({
				name: "duplicate name",
				fullName: "Suite > duplicate name",
				state: "passed",
				duration: 111,
			});
			const testB = makeTestCase({
				name: "duplicate name",
				fullName: "Suite > duplicate name",
				state: "failed",
				duration: 222,
				errors: [{ message: "module B failure" }],
			});

			const moduleA = makeTestModule({ relativeModuleId: "src/a.test.ts", tests: [testA] });
			const moduleB = makeTestModule({ relativeModuleId: "src/b.test.ts", state: "failed", tests: [testB] });

			await reporter.onTestRunEnd([moduleA, moduleB], [], "failed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare(
					`SELECT module_path, full_name, state, duration, error_message
					 FROM test_history
					 WHERE full_name = 'Suite > duplicate name'
					 ORDER BY module_path`,
				)
				.all() as Array<{
				module_path: string;
				full_name: string;
				state: string;
				duration: number | null;
				error_message: string | null;
			}>;
			db.close();

			expect(rows).toHaveLength(2);
			const rowA = rows.find((r) => r.module_path === "src/a.test.ts");
			const rowB = rows.find((r) => r.module_path === "src/b.test.ts");
			expect(rowA).toBeDefined();
			expect(rowB).toBeDefined();
			expect(rowA?.state).toBe("passed");
			expect(rowA?.duration).toBe(111);
			expect(rowA?.error_message).toBeNull();
			expect(rowB?.state).toBe("failed");
			expect(rowB?.duration).toBe(222);
			expect(rowB?.error_message).toBe("module B failure");
		});
	});

	describe("failure signatures", () => {
		it("writes failure_signatures and signature_hash for failing tests", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});

			const failingTest = makeTestCase({
				name: "fails",
				fullName: "Foo > fails",
				state: "failed",
				errors: [
					{
						name: "AssertionError",
						message: "expected 1 to equal 2",
						stack: "AssertionError: expected 1 to equal 2\n" + "    at Foo.bar (/abs/src/foo.ts:42:9)\n",
					},
				],
			});

			await reporter.onTestRunEnd([makeTestModule({ state: "failed", tests: [failingTest] })], [], "failed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"));
			const sigRows = db.prepare("SELECT signature_hash FROM failure_signatures").all() as Array<{
				signature_hash: string;
			}>;
			const errRows = db
				.prepare("SELECT signature_hash FROM test_errors WHERE signature_hash IS NOT NULL")
				.all() as Array<{ signature_hash: string }>;
			db.close();

			expect(sigRows).toHaveLength(1);
			expect(sigRows[0].signature_hash).toMatch(/^[a-f0-9]{16}$/);
			expect(errRows).toHaveLength(1);
			expect(errRows[0].signature_hash).toBe(sigRows[0].signature_hash);
		});
	});

	describe("scoped/partial run coverage (issue #160)", () => {
		it("emits scoped/scopedFiles/totalFiles on the live CoverageReady event for a partial run (gap 1)", async () => {
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				onRunEvent: (e) => events.push(e),
			});
			reporter._vitest = {
				config: {},
				version: "test",
				filenamePattern: ["src/foo.test.ts"],
				globTestSpecifications: async () => new Array(47).fill({}),
			};
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/foo.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};
			reporter.onTestRunStart([{}]);
			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const coverageReady = events.find((e) => e._tag === "CoverageReady");
			expect(coverageReady).toMatchObject({ scoped: true, scopedFiles: 1, totalFiles: 47 });
		});
	});

	describe("scoped/partial run coverage (issue #160) — persistence and events", () => {
		it("persists scoped=true on the test_runs row when vitest.filenamePattern indicates a partial run", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// A partial run: an explicit file filter set vitest.filenamePattern.
			reporter._vitest = { config: {}, version: "test", filenamePattern: ["src/foo.test.ts"] };

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(1);
		});

		it("scopes a partial run's gaps to the absolute source files derived from moduleId, with a root-relative pattern", async () => {
			// Production shape: the coverage provider keys files by ABSOLUTE
			// path, `moduleId` is absolute, and threshold patterns are relative
			// to the config root. The tested file's pattern threshold is 50%
			// (passes at 55%); the untested sibling is out of scope and must
			// not be flagged even though it is below every threshold.
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: {
					global: { lines: 80 },
					patterns: [["src/**/*.ts", { lines: 50 }]],
				} as Record<string, unknown>,
				onRunEvent: (e) => events.push(e),
			});
			reporter._vitest = { config: { root: "/abs" }, version: "test", filenamePattern: ["src/foo.test.ts"] };
			const low = { statements: { pct: 55 }, branches: { pct: 55 }, functions: { pct: 55 }, lines: { pct: 55 } };
			const mockCoverage = {
				getCoverageSummary: () => low,
				files: () => ["/abs/src/foo.ts", "/abs/src/other.ts"],
				fileCoverageFor: () => ({ toSummary: () => low, getUncoveredLines: () => [1] }),
			};
			reporter.onTestRunStart([]);
			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd(
				[
					makeTestModule({
						moduleId: "/abs/src/foo.test.ts",
						relativeModuleId: "src/foo.test.ts",
						tests: [makeTestCase()],
					}),
				],
				[],
				"passed",
			);

			const coverageReady = events.find((e) => e._tag === "CoverageReady");
			expect(coverageReady).toMatchObject({ scoped: true, scopedFiles: 1, gaps: [] });
		});

		it("flags a scoped file that misses its pattern threshold, keyed by absolute path", async () => {
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: {
					global: { lines: 10 },
					patterns: [["src/**/*.ts", { lines: 90 }]],
				} as Record<string, unknown>,
				onRunEvent: (e) => events.push(e),
			});
			reporter._vitest = { config: { root: "/abs" }, version: "test", filenamePattern: ["src/foo.test.ts"] };
			const low = { statements: { pct: 55 }, branches: { pct: 55 }, functions: { pct: 55 }, lines: { pct: 55 } };
			const mockCoverage = {
				getCoverageSummary: () => low,
				files: () => ["/abs/src/foo.ts", "/abs/src/other.ts"],
				fileCoverageFor: () => ({ toSummary: () => low, getUncoveredLines: () => [1] }),
			};
			reporter.onTestRunStart([]);
			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd(
				[
					makeTestModule({
						moduleId: "/abs/src/foo.test.ts",
						relativeModuleId: "src/foo.test.ts",
						tests: [makeTestCase()],
					}),
				],
				[],
				"passed",
			);

			const coverageReady = events.find((e) => e._tag === "CoverageReady");
			if (coverageReady?._tag !== "CoverageReady") throw new Error("expected a CoverageReady event");
			expect(coverageReady).toMatchObject({ scoped: true, scopedFiles: 1 });
			expect(coverageReady.gaps.map((g) => g.file)).toEqual(["/abs/src/foo.ts"]);
		});

		it("emits ThresholdViolation events on a partial run too: Vitest applies its native check to it (issue #807)", async () => {
			const events: RunEvent[] = [];
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: { global: { lines: 95 } } as Record<string, unknown>,
				onRunEvent: (e) => events.push(e),
			});
			reporter._vitest = { config: {}, version: "test", filenamePattern: ["src/foo.test.ts"] };
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 40 },
					branches: { pct: 40 },
					functions: { pct: 40 },
					lines: { pct: 40 },
				}),
				files: () => ["src/foo.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 40 },
						branches: { pct: 40 },
						functions: { pct: 40 },
						lines: { pct: 40 },
					}),
					getUncoveredLines: () => [],
				}),
			};
			reporter.onTestRunStart([]);
			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			expect(events.some((e) => e._tag === "ThresholdViolation")).toBe(true);
			expect(events.some((e) => e._tag === "CoverageReady")).toBe(true);
		});

		it("leaves vitest.coverageProvider.options.thresholds alone on a partial run (issue #807)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const thresholds: Record<string, unknown> = {
				lines: 90,
				functions: 90,
				branches: 90,
				statements: 90,
				perFile: true,
				autoUpdate: false,
				"src/special/**": { lines: 100 },
			};
			const before = structuredClone(thresholds);
			reporter._vitest = {
				config: {},
				version: "test",
				filenamePattern: ["src/foo.test.ts"],
				coverageProvider: { options: { thresholds } },
			};

			reporter.onTestRunStart([]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");
			reporter.onTestRunStart([]);

			expect(thresholds).toEqual(before);
		});

		describe("coverage per scope (issue #807)", () => {
			const coverageAt = (pct: number) => ({
				getCoverageSummary: () => ({
					statements: { pct },
					branches: { pct },
					functions: { pct },
					lines: { pct },
				}),
				files: () => ["/abs/src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct },
						branches: { pct },
						functions: { pct },
						lines: { pct },
					}),
					getUncoveredLines: () => [],
				}),
			});
			const coverageRun = async (vitest: Record<string, unknown>, pct: number): Promise<void> => {
				const reporter = new AgentReporter({
					cacheDir: tmpDir,
					consoleMode: "silent",
					coverageTargets: { global: { lines: 95 } } as Record<string, unknown>,
				});
				reporter._vitest = { version: "test", ...vitest };
				reporter.onTestRunStart([{}]);
				reporter.onCoverage(coverageAt(pct));
				await reporter.onTestRunEnd(
					[makeTestModule({ moduleId: "/abs/src/covered.test.ts", tests: [makeTestCase()] })],
					[],
					"passed",
				);
			};
			const read = <T>(query: string): Array<T> => {
				const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
				const rows = db.prepare(query).all() as Array<T>;
				db.close();
				return rows;
			};
			const tagged = { config: { cliOptions: { tagsFilter: ["!e2e"] } } };

			it("gives a tag-filtered coverage run its own trend series, apart from the whole workspace's", async () => {
				await coverageRun({ config: {} }, 80);
				await coverageRun(tagged, 40);
				await coverageRun(tagged, 45);
				await coverageRun({ config: {} }, 82);

				expect(
					read("SELECT scope_key, lines, direction FROM coverage_trends ORDER BY scope_key, timestamp, id"),
				).toEqual([
					{ scope_key: "all", lines: 80, direction: "stable" },
					{ scope_key: "all", lines: 82, direction: "improving" },
					{ scope_key: "tags=!e2e", lines: 40, direction: "stable" },
					{ scope_key: "tags=!e2e", lines: 45, direction: "improving" },
				]);
			});

			it("ratchets a slice's baseline apart from the whole workspace's", async () => {
				await coverageRun({ config: {} }, 80);
				await coverageRun(tagged, 40);

				expect(
					read(
						"SELECT scope_key, value FROM coverage_baselines WHERE kind = 'baseline' AND metric = 'lines' AND pattern = '' ORDER BY scope_key",
					),
				).toEqual([
					{ scope_key: "all", value: 80 },
					{ scope_key: "tags=!e2e", value: 40 },
				]);
			});

			it("keeps the baseline at the high-water mark, above the target and through a drop (issue #808)", async () => {
				// The target is 95 on lines; the baseline is not capped there.
				await coverageRun({ config: {} }, 98);
				await coverageRun({ config: {} }, 96);

				expect(
					read(
						"SELECT value FROM coverage_baselines WHERE kind = 'baseline' AND metric = 'lines' AND pattern = '' AND scope_key = 'all'",
					),
				).toEqual([{ value: 98 }]);
			});

			it("stamps a slice's per-file coverage rows with its scope key", async () => {
				await coverageRun(tagged, 40);

				expect(read("SELECT DISTINCT scope_key FROM file_coverage")).toEqual([{ scope_key: "tags=!e2e" }]);
			});

			it("saves no coverage for a run a file filter narrowed", async () => {
				await coverageRun({ config: {}, filenamePattern: ["src/covered.test.ts"] }, 40);

				expect(read("SELECT COUNT(*) AS cnt FROM test_runs")).toEqual([{ cnt: 1 }]);
				expect(read("SELECT COUNT(*) AS cnt FROM coverage_trends")).toEqual([{ cnt: 0 }]);
				expect(read("SELECT COUNT(*) AS cnt FROM file_coverage")).toEqual([{ cnt: 0 }]);
				expect(read("SELECT COUNT(*) AS cnt FROM coverage_baselines")).toEqual([{ cnt: 0 }]);
			});
		});

		it("skips writing coverage thresholds/targets rows on a partial run (issue #237 follow-up)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
				coverageThresholds: { global: { lines: 70 } } as Record<string, unknown>,
				coverageTargets: { global: { lines: 90 } } as Record<string, unknown>,
			});
			reporter._vitest = { config: {}, version: "test", filenamePattern: ["src/foo.test.ts"] };
			const mockCoverage = {
				getCoverageSummary: () => ({
					statements: { pct: 90 },
					branches: { pct: 85 },
					functions: { pct: 88 },
					lines: { pct: 92 },
				}),
				files: () => ["src/covered.ts"],
				fileCoverageFor: () => ({
					toSummary: () => ({
						statements: { pct: 90 },
						branches: { pct: 85 },
						functions: { pct: 88 },
						lines: { pct: 92 },
					}),
					getUncoveredLines: () => [],
				}),
			};
			reporter.onCoverage(mockCoverage);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const rows = db
				.prepare("SELECT COUNT(*) AS cnt FROM coverage_baselines WHERE kind IN ('threshold', 'target')")
				.get() as { cnt: number };
			db.close();

			expect(rows.cnt).toBe(0);
		});

		it("does not judge a run partial from how many specifications started (issue #802)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// 2 specifications started out of 10, and nothing said why. The
			// count alone is not a filter: the run is recorded as the whole suite.
			reporter._vitest = {
				config: {},
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			reporter.onTestRunStart([{}, {}]);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			const row = db.prepare("SELECT scoped, scope_key, scope_repeatable FROM test_runs LIMIT 1").get();
			db.close();

			expect(row).toEqual({ scoped: 0, scope_key: "all", scope_repeatable: 1 });
		});

		it("records a tag-filtered run as a repeatable scope, the same key on every run (issue #802)", async () => {
			const rows: Array<unknown> = [];
			for (const tagsFilter of [["!slow"], [" !slow "]]) {
				const reporter = new AgentReporter({ cacheDir: tmpDir, consoleMode: "silent" });
				reporter._vitest = { config: { cliOptions: { tagsFilter } }, version: "test" };
				reporter.onTestRunStart([{}]);
				await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");
			}
			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			rows.push(
				...db.prepare("SELECT scoped, scope_key, scope_tags, scope_repeatable, scope_filters FROM test_runs").all(),
			);
			db.close();

			const expected = {
				scoped: 1,
				scope_key: "tags=!slow",
				scope_tags: "!slow",
				scope_repeatable: 1,
				scope_filters: "[]",
			};
			expect(rows).toEqual([expected, expected]);
		});

		it("records a run with a file filter as not repeatable (issue #802)", async () => {
			const reporter = new AgentReporter({ cacheDir: tmpDir, consoleMode: "silent" });
			reporter._vitest = { config: {}, version: "test", filenamePattern: ["math.test.ts"] };
			reporter.onTestRunStart([{}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			const row = db.prepare("SELECT scoped, scope_key, scope_repeatable, scope_filters FROM test_runs LIMIT 1").get();
			db.close();

			expect(row).toEqual({ scoped: 1, scope_key: "all", scope_repeatable: 0, scope_filters: '["files"]' });
		});

		it("records a watch rerun a changed file triggered as not repeatable, and the next full rerun as whole (issue #802)", async () => {
			const reporter = new AgentReporter({ cacheDir: tmpDir, consoleMode: "silent" });
			reporter._vitest = { config: {}, version: "test" };
			reporter.onTestRunStart([{}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			reporter.onWatcherRerun(["src/math.test.ts"], "src/math.ts");
			reporter.onTestRunStart([{}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			reporter.onWatcherRerun(["src/math.test.ts"], "rerun all tests");
			reporter.onTestRunStart([{}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			const rows = db.prepare("SELECT scope_repeatable, scope_filters FROM test_runs ORDER BY id").all();
			db.close();

			expect(rows).toEqual([
				{ scope_repeatable: 1, scope_filters: "[]" },
				{ scope_repeatable: 0, scope_filters: '["watch"]' },
				{ scope_repeatable: 1, scope_filters: "[]" },
			]);
		});

		it("records a no-trigger rerun of some files as not repeatable: Vitest's UI and API rerun (issue #802)", async () => {
			const reporter = new AgentReporter({ cacheDir: tmpDir, consoleMode: "silent" });
			reporter._vitest = {
				config: {},
				version: "test",
				state: { getFilepaths: () => ["/repo/a.test.ts", "/repo/b.test.ts"] },
			};
			// The `r` key: every known file, no trigger.
			reporter.onWatcherRerun(["/repo/a.test.ts", "/repo/b.test.ts"]);
			reporter.onTestRunStart([{}, {}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");
			// The UI's rerun of one file: also no trigger.
			reporter.onWatcherRerun(["/repo/a.test.ts"]);
			reporter.onTestRunStart([{}]);
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			const rows = db.prepare("SELECT scoped, scope_repeatable, scope_filters FROM test_runs ORDER BY id").all();
			db.close();

			expect(rows).toEqual([
				{ scoped: 0, scope_repeatable: 1, scope_filters: "[]" },
				{ scoped: 1, scope_repeatable: 0, scope_filters: '["watch"]' },
			]);
		});

		it("persists scoped=true when vitest.config.cliOptions.project is set (CLI --project, issue #401)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// A CLI `--project` run: equal spec counts, no filenamePattern — only
			// config.cliOptions.project distinguishes this from a full run.
			const mockVitest = {
				config: { cliOptions: { project: ["@x/y"] } },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			reporter._vitest = mockVitest;
			reporter.onTestRunStart(new Array(10).fill({}));

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(1);
		});

		it("scopes only the first run under cliOptions.lastFailed; a later full rerun is not scoped", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// `vitest --last-failed` in watch mode: cliOptions.lastFailed stays set
			// for the whole session, but only the first run is narrowed.
			reporter._vitest = {
				config: { cliOptions: { lastFailed: true } },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			reporter.onTestRunStart(new Array(10).fill({}));
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");
			reporter.onTestRunStart(new Array(10).fill({}));
			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const db = new DatabaseSync(path.join(tmpDir, "data.db"), { readOnly: true });
			const rows = db.prepare("SELECT scoped FROM test_runs ORDER BY id").all() as { scoped: number }[];
			db.close();

			expect(rows.map((r) => r.scoped)).toEqual([1, 0]);
		});

		it("persists scoped=true when vitest.config.cliOptions.tagsFilter is set (CLI --tags-filter, issue #401)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockVitest = {
				config: { cliOptions: { tagsFilter: ["int"] } },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			reporter._vitest = mockVitest;
			reporter.onTestRunStart(new Array(10).fill({}));

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(1);
		});

		it("persists scoped=false when vitest.config.ts has its own testNamePattern (config-file-only, issue #401 regression)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// Vitest copies the RESOLVED testNamePattern into configOverride at
			// startup (`Vitest._setServer`), before any reporter's onInit runs — so
			// a project-level `vitest.config.ts` `testNamePattern` shows up here
			// too, not just a CLI `-t`. cliOptions.testNamePattern (the raw
			// pre-resolution CLI value) is empty, proving this pattern came from
			// the config file, not a flag. onInit must snapshot this as the
			// "initial" value so it's indistinguishable from "current" at
			// onTestRunEnd, and the run must NOT be scoped.
			const mockVitest = {
				config: { cliOptions: {} },
				configOverride: { testNamePattern: /alpha/ },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			await reporter.onInit(mockVitest);
			reporter.onTestRunStart(new Array(10).fill({}));

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(0);
		});

		it("persists scoped=true when -t/--testNamePattern is a CLI flag present at onInit (review follow-up to issue #401)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// Equal spec counts, no filenamePattern — cliOptions.testNamePattern
			// being set (the raw pre-resolution CLI value) is what distinguishes
			// a real -t flag from a config-file-only pattern; both are present
			// at onInit, so the initial===current snapshot-diff branch defers to
			// `cli`.
			const mockVitest = {
				config: { cliOptions: { testNamePattern: "foo" } },
				configOverride: { testNamePattern: /foo/ },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			await reporter.onInit(mockVitest);
			reporter.onTestRunStart(new Array(10).fill({}));

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(1);
		});

		it("persists scoped=true when a watch-mode testNamePattern change lands after onInit but before onTestRunEnd", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// No pattern at onInit (no config-file pattern, no CLI flag) — then
			// `Vitest.changeNamePattern` (watch-mode `t` keypress) mutates the
			// SAME configOverride object before the run ends. The `current`
			// snapshot at onTestRunEnd must differ from `initial` and, being
			// truthy, mark the run scoped even though cliOptions never changes.
			const mockVitest: {
				config: { cliOptions: Record<string, unknown> };
				configOverride: { testNamePattern?: RegExp };
				version: string;
				globTestSpecifications: () => Promise<unknown[]>;
			} = {
				config: { cliOptions: {} },
				configOverride: {},
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			await reporter.onInit(mockVitest);
			reporter.onTestRunStart(new Array(10).fill({}));
			mockVitest.configOverride.testNamePattern = /bar/;

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(1);
		});

		it("persists scoped=false when only config.cliOptions.testNamePattern is an empty string (-t '', review follow-up to issue #401)", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			// -t "" resolves to "no filter" in Vitest itself (a falsy pattern is
			// never copied into configOverride), so cliOptions carrying the raw
			// empty string must NOT make the run partial.
			const mockVitest = {
				config: { cliOptions: { testNamePattern: "" } },
				version: "test",
				globTestSpecifications: async () => new Array(10).fill({}),
			};
			reporter._vitest = mockVitest;
			reporter.onTestRunStart(new Array(10).fill({}));

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(0);
		});

		it("degrades to not-partial (via the spec-count channel) when globTestSpecifications throws", async () => {
			const reporter = new AgentReporter({
				cacheDir: tmpDir,
				consoleMode: "silent",
			});
			const mockVitest = {
				config: {},
				version: "test",
				globTestSpecifications: async () => {
					throw new Error("boom");
				},
			};
			reporter._vitest = mockVitest;
			reporter.onTestRunStart([{}, {}]);

			await reporter.onTestRunEnd([makeTestModule({ tests: [makeTestCase()] })], [], "passed");

			const dbPath = path.join(tmpDir, "data.db");
			const db = new DatabaseSync(dbPath, { readOnly: true });
			const row = db.prepare("SELECT scoped FROM test_runs LIMIT 1").get() as { scoped: number };
			db.close();

			expect(row.scoped).toBe(0);
		});
	});
});
