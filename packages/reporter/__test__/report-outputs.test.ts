/**
 * Unit tests for the `report`-targeted outputs the default reporter
 * emits — `run.json` (the versioned `RunReportFile` envelope) and
 * `summary.md` (the same markdown the GitHub step summary carries).
 */

import { readFileSync } from "node:fs";
import type { AgentReport, ReporterKit, ReporterRenderInput, VitestAgentReporter } from "@vitest-agent/sdk";
import { RUN_REPORT_FILE_SCHEMA_URL, RunReportFile } from "@vitest-agent/sdk";
import { Ajv } from "ajv";
import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { DefaultVitestAgentReporter } from "../src/defaultReporter.js";

const makeKit = (overrides: Partial<ReporterKit["config"]> = {}): ReporterKit => ({
	config: {
		executor: "agent",
		consoleMode: "agent",
		mcp: false,
		consoleOutput: "full",
		omitPassingTests: false,
		coverageConsoleLimit: 3,
		includeBareZero: false,
		githubActions: false,
		githubSummary: false,
		coverageMode: "full",
		detail: "standard",
		noColor: true,
		...overrides,
	},
	stdEnv: "agent-shell",
});

const makeReport = (overrides: Partial<AgentReport> = {}): AgentReport => ({
	timestamp: "2026-05-14T00:00:00.000Z",
	project: "demo",
	reason: "passed",
	summary: { total: 1, passed: 1, failed: 0, skipped: 0, duration: 10 },
	failed: [],
	unhandledErrors: [],
	failedFiles: [],
	...overrides,
});

const asSingle = (r: VitestAgentReporter | ReadonlyArray<VitestAgentReporter>): VitestAgentReporter => {
	if (Array.isArray(r)) {
		const first = r[0];
		if (first === undefined) throw new Error("Expected at least one reporter");
		return first;
	}
	return r as VitestAgentReporter;
};

const makeInput = (overrides: Partial<ReporterRenderInput> = {}): ReporterRenderInput => ({
	reports: [makeReport()],
	classifications: new Map(),
	...overrides,
});

describe("a run with an unhandled error", () => {
	const surfaces = (reports: ReadonlyArray<AgentReport>) => {
		const kit = makeKit({ githubActions: true });
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ reports }), kit);
		const content = (found: (typeof outputs)[number] | undefined) => found?.content ?? "";
		return [
			["the job summary", content(outputs.find((o) => o.target === "github-summary"))],
			["summary.md", content(outputs.find((o) => o.target === "report" && o.filename === "summary.md"))],
			["the log group", content(outputs.find((o) => o.content.startsWith("::group::")))],
		] as const;
	};
	const { project: _project, ...unnamed } = makeReport({
		reason: "failed",
		summary: { total: 0, passed: 0, failed: 0, skipped: 0, duration: 0 },
		unhandledErrors: [{ message: "SETUP_BROKE: build failed\nsrc/a.ts(3,1): error TS2322" }],
	});

	for (const [surface, text] of surfaces([unnamed])) {
		it(`should replace the zero totals with the error in ${surface} when setup failed`, () => {
			expect(text).toContain("No tests ran because of an error before they started.");
			expect(text).toContain("SETUP_BROKE: build failed\nsrc/a.ts(3,1): error TS2322");
			expect(text).not.toMatch(/default|0\/0/);
		});
	}

	const beside = { unhandledErrors: [{ message: "unhandled rejection: boom" }] };
	for (const [surface, text] of surfaces([makeReport(beside), makeReport({ ...beside, project: "other" })])) {
		it(`should list the error once beside the totals in ${surface} when tests ran`, () => {
			expect(text.match(/unhandled rejection: boom/g)).toHaveLength(1);
			expect(text).toContain("demo");
			expect(text).not.toContain("No tests ran");
		});
	}
});

describe("default reporter report files", () => {
	it("emits run.json parsing against RunReportFile", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		expect(runJson).toBeDefined();
		expect(runJson?.contentType).toBe("application/json");
		const parsed = Schema.decodeUnknownSync(RunReportFile)(JSON.parse(runJson?.content ?? "{}"));
		expect(parsed.schemaVersion).toBe(1);
		expect(parsed.$schema).toBe(RUN_REPORT_FILE_SCHEMA_URL);
		expect(parsed.reports.length).toBeGreaterThan(0);
	});

	it("emits a run.json that validates against the published JSON Schema", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(
			makeInput({
				reports: [
					makeReport(),
					makeReport({
						project: "other",
						reason: "failed",
						summary: { total: 2, passed: 1, failed: 1, skipped: 0, duration: 42 },
						failed: [
							{
								file: "src/add.test.ts",
								state: "failed",
								duration: 12,
								tests: [
									{
										name: "adds",
										fullName: "math > adds",
										state: "failed",
										duration: 12,
										classification: "new-failure",
										errors: [{ message: "expected 1 to be 2", diff: "- 1\n+ 2" }],
									},
								],
							},
						],
						failedFiles: ["src/add.test.ts"],
					}),
				],
			}),
			kit,
		);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		const document = JSON.parse(runJson?.content ?? "{}") as Record<string, unknown>;

		// The build copies this document into `@vitest-agent/sdk`'s published `./schemas/*.json`; a source link has no copy.
		const schema = JSON.parse(
			readFileSync(new URL("../../../schemas/5.0/run.json", import.meta.url), "utf-8"),
		) as Record<string, unknown>;

		// A plain strict ajv, with no vocabulary declared: the published
		// document carries no extension keywords, so a third party can
		// validate `run.json` with exactly this much setup.
		const ajv = new Ajv({ strict: true, allErrors: true });
		const validate = ajv.compile(schema);
		const valid = validate(document);
		expect(validate.errors ?? []).toEqual([]);
		expect(valid).toBe(true);
	});

	it("writes the run's origin into run.json, and the document still validates", () => {
		const kit = makeKit();
		const origin = {
			kind: "ci",
			provider: "github-actions",
			runId: "9001",
			attempt: "1",
			job: "test",
			commit: "abc123",
			ref: "main",
		} as const;
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ origin }), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		const document = JSON.parse(runJson?.content ?? "{}") as Record<string, unknown>;
		expect(Schema.decodeUnknownSync(RunReportFile)(document).origin).toEqual(origin);

		const schema = JSON.parse(
			readFileSync(new URL("../../../schemas/5.0/run.json", import.meta.url), "utf-8"),
		) as Record<string, unknown>;
		const validate = new Ajv({ strict: true, allErrors: true }).compile(schema);
		validate(document);
		expect(validate.errors ?? []).toEqual([]);
	});

	it("leaves origin out of run.json when the plugin passes none", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		expect(JSON.parse(runJson?.content ?? "{}")).not.toHaveProperty("origin");
	});

	it("writes $schema as the first key of run.json", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		const keys = Object.keys(JSON.parse(runJson?.content ?? "{}") as Record<string, unknown>);
		expect(keys[0]).toBe("$schema");
	});

	it("emits summary.md with the vitest-agent heading", () => {
		const kit = makeKit();
		const classifications = new Map<string, "stable" | "new-failure" | "persistent" | "flaky" | "recovered">([
			["demo > test a", "flaky"],
		]);
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ classifications }), kit);
		const summary = outputs.find((o) => o.target === "report" && o.filename === "summary.md");
		expect(summary?.contentType).toBe("text/markdown");
		expect(summary?.content).toContain("## vitest-agent");
		expect(summary?.content).toContain("### Totals");
		expect(summary?.content).toContain("| flaky | 1 |");
	});

	it("writes the totals table and no conditional sections on an all-green run", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		const summary = outputs.find((o) => o.target === "report" && o.filename === "summary.md");
		// Never null: Vitest's own job summary is disabled, so a blank body
		// would leave a passing CI run with no summary at all.
		expect(summary).toBeDefined();
		expect(summary?.content).toContain("### Totals");
		expect(summary?.content).toContain("| Project | Passed | Failed | Timed out | Skipped | Duration |");
		expect(summary?.content).toContain("| demo | 1 | 0 | 0 | 0 | 10ms |");
		expect(summary?.content).not.toContain("### Classifications");
		expect(summary?.content).not.toContain("### Coverage");
		expect(summary?.content).not.toContain("### Trend");
		// A single-project run gets no Total row — it would repeat the row above.
		expect(summary?.content).not.toContain("**Total**");
		expect(outputs.find((o) => o.target === "report" && o.filename === "run.json")).toBeDefined();
	});

	it("appends a Total row and folds suite failures for a multi-project run", () => {
		const kit = makeKit();
		const reports: ReadonlyArray<AgentReport> = [
			makeReport({ project: "alpha", summary: { total: 5, passed: 4, failed: 1, skipped: 0, duration: 900 } }),
			makeReport({
				project: "beta",
				summary: { total: 2, passed: 1, failed: 0, skipped: 1, duration: 400 },
				// A module that failed to load: no failed test cases, but the
				// project is not green. `countSuiteFailures` must surface it.
				failed: [{ file: "src/broken.ts", state: "failed", tests: [] }],
			}),
		];
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ reports }), kit);
		const summary = outputs.find((o) => o.target === "report" && o.filename === "summary.md");
		expect(summary?.content).toContain("| alpha | 4 | 1 | 0 | 0 | 900ms |");
		expect(summary?.content).toContain("| beta | 1 | 1 | 0 | 1 | 400ms |");
		expect(summary?.content).toContain("| **Total** | 5 | 2 | 0 | 1 | 1.3s |");
	});

	it("reports a timed-out test in its own column, not as a plain failure", () => {
		const kit = makeKit();
		// One failing test whose error message is Vitest's timeout text.
		// `summarizeProject` counts it via `isTimeoutError` and subtracts it
		// from `failCount`, so the console reads "0 failed, 1 timed out" —
		// the totals table must agree rather than recomputing from
		// `summary.failed`.
		const reports: ReadonlyArray<AgentReport> = [
			makeReport({
				project: "slow",
				summary: { total: 1, passed: 0, failed: 1, skipped: 0, duration: 5000 },
				failed: [
					{
						file: "slow.test.ts",
						state: "failed",
						tests: [
							{
								name: "waits forever",
								fullName: "slow > waits forever",
								state: "failed",
								errors: [{ message: "Test timed out in 5000ms." }],
							},
						],
					},
				],
			}),
		];
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ reports }), kit);
		const summary = outputs.find((o) => o.target === "report" && o.filename === "summary.md");
		expect(summary?.content).toContain("| slow | 0 | 0 | 1 | 0 | 5s |");
	});

	it("still emits report files in a non-agent console mode", () => {
		const kit = makeKit({ executor: "ci", consoleMode: "silent" });
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		expect(outputs.find((o) => o.target === "report" && o.filename === "run.json")).toBeDefined();
	});

	it("carries runDiagnostics into run.json when present", () => {
		const kit = makeKit();
		const runDiagnostics = {
			performanceHints: [
				{ kind: "import" as const, message: "slow", remedy: "fix", detail: "d", learnMoreUrl: "https://vitest.dev" },
			],
			postRun: { persistMs: 1, coverageScanMs: 2, totalMs: 3 },
		};
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput({ runDiagnostics }), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		const parsed = Schema.decodeUnknownSync(RunReportFile)(JSON.parse(runJson?.content ?? "{}"));
		expect(parsed.runDiagnostics).toEqual(runDiagnostics);
	});

	it("omits runDiagnostics from run.json when absent", () => {
		const kit = makeKit();
		const outputs = asSingle(DefaultVitestAgentReporter(kit)).render(makeInput(), kit);
		const runJson = outputs.find((o) => o.target === "report" && o.filename === "run.json");
		expect(JSON.parse(runJson?.content ?? "{}")).not.toHaveProperty("runDiagnostics");
	});
});
