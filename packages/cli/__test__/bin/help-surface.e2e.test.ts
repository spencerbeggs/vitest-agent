/**
 * Regression guard for the 2.0 CLI command surface.
 *
 * The top-level tree is exactly `doctor`, `db`, `coverage` and `agent`. The
 * reporting commands and the old `cache` group are gone for good (`coverage`
 * came back in 7.0 as a CI gate, not a report: issue 808); this
 * test fails if any of them is quietly re-introduced. It also confirms
 * the `agent` group renders its warning header, and pins the stream
 * contract: an explicit `--help` prints help on stdout (exit 0), while a
 * usage error prints help and the parse errors on stderr and leaves stdout
 * EMPTY (exit 64) — hooks pipe `agent *` stdout into jq.
 *
 * @module-tag e2e
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runCli } from "../utils/cli-test.js";

/** Non-empty stderr lines. */
const stderrLines = (stderr: string): ReadonlyArray<string> =>
	stderr
		.trimEnd()
		.split("\n")
		.filter((line) => line.length > 0);

const isJson = (line: string): boolean => {
	try {
		JSON.parse(line);
		return true;
	} catch {
		return false;
	}
};

/**
 * `db path` in a fresh sandbox (fresh XDG, so the migrator runs while the
 * platform layer builds) at debug level: stderr carries only the build-time
 * migration records. The sandbox inherits nothing from the host, so the
 * runner's own CLAUDECODE / AI_AGENT never leak into a case.
 */
const runMigratingDbCommand = (args: ReadonlyArray<string>, env: Readonly<Record<string, string>> = {}) =>
	runCli([...args, "db", "prune"], {
		setup: (sandbox) => {
			writeFileSync(join(sandbox.root, "package.json"), JSON.stringify({ name: "log-format-fixture" }));
			return undefined;
		},
		env: { VITEST_REPORTER_LOG_LEVEL: "debug", ...env },
	});

const REMOVED_COMMANDS = ["status", "overview", "show", "history", "trends", "cache", "_internal"];

describe("vitest-agent CLI surface", () => {
	it("should refuse a single-dash word as a usage error, not run the short flags inside it", async () => {
		const result = await runCli(["-verbose"]);

		expect(result.exitCode).toBe(64);
		expect(result.stdout).toBe("");
		expect(result.stderr).toContain("Unrecognized flag: -verbose");
	});

	it("should list doctor, db, coverage and agent at the top level", async () => {
		const result = await runCli(["--help"]);

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain("USAGE");
		expect(result.stdout).toContain("doctor");
		expect(result.stdout).toContain("db");
		expect(result.stdout).toContain("coverage");
		expect(result.stdout).toContain("agent");
	});

	it("should fail coverage check when no coverage is recorded", async () => {
		const result = await runCli(["coverage", "check", "--format", "json"]);

		expect(result.exitCode).toBe(1);
		expect(JSON.parse(result.stdout)).toEqual({ status: "no-coverage", ok: false, scope: "all", project: null });
	});

	it("should refuse coverage rebaseline in an agent context", async () => {
		const result = await runCli(["coverage", "rebaseline"], { env: { VITEST_AGENT_AGENT_ID: "agent-1" } });

		expect(result.exitCode).toBe(4);
		expect(result.stdout).toBe("");
		expect(result.stderr).toContain("human-only");
	});

	it("should render the warning header on agent --help", async () => {
		const result = await runCli(["agent", "--help"]);

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain("Commands intended for agents and hook scripts");
	});

	describe("inherited flags in subcommand help", () => {
		const AUDIENCE_FLAGS = ["--audience", "--human", "--agent", "--ci"];

		it("should list the audience flags in full on the root, which owns them", async () => {
			const result = await runCli(["--help"]);

			expect(result.exitCode).toBe(0);
			for (const flag of AUDIENCE_FLAGS) expect(result.stdout).toContain(flag);
			expect(result.stdout).not.toContain("for inherited flags");
		});

		for (const [args, parent] of [
			[["agent", "end-agent"], "vitest-agent agent"],
			[["agent", "record", "turn"], "vitest-agent agent record"],
			[["agent"], "vitest-agent"],
			[["doctor"], "vitest-agent"],
			[["db", "path"], "vitest-agent db"],
		] as const) {
			it(`should collapse them to a pointer at the parent on ${args.join(" ")} --help`, async () => {
				const result = await runCli([...args, "--help"]);

				expect(result.exitCode).toBe(0);
				expect(result.stdout).toContain(`Run '${parent} --help' for inherited flags`);
				expect(result.stdout).not.toContain("INHERITED FLAGS");
				// A whole flag, so end-agent's own --agent-id does not read as --agent.
				for (const flag of AUDIENCE_FLAGS) expect(result.stdout).not.toMatch(new RegExp(`${flag}(?![\\w-])`));
				// The built-ins stay in full: only the inherited section collapses.
				expect(result.stdout).toContain("GLOBAL FLAGS");
				expect(result.stdout).toContain("--help, -h");
			});
		}

		it("should collapse them in the help a usage error prints on stderr too", async () => {
			const result = await runCli(["agent", "triage", "--no-such-flag"]);

			expect(result.exitCode).toBe(64);
			expect(result.stdout).toBe("");
			expect(result.stderr).toContain("Run 'vitest-agent agent --help' for inherited flags");
			expect(result.stderr).not.toContain("INHERITED FLAGS");
		});
	});

	for (const removed of REMOVED_COMMANDS) {
		it(`should reject the removed command: ${removed}`, async () => {
			const result = await runCli([removed]);

			// Then: the usage exit code (BSD EX_USAGE, @effected/cli-kit's default),
			// and the parser's complaint on stderr
			expect(result.exitCode).toBe(64);
			expect(result.stderr).toContain("Unknown subcommand");
			// And: help rides stderr beside the error; stdout stays empty
			expect(result.stderr).toContain("USAGE");
			expect(result.stdout).toBe("");
		});
	}

	it("should keep stdout empty on an unknown flag to an agent subcommand", async () => {
		const result = await runCli(["agent", "triage", "--no-such-flag"]);

		expect(result.exitCode).toBe(64);
		expect(result.stdout).toBe("");
		expect(result.stderr).not.toBe("");
	});

	it("should exit 64 with stdout empty on an invalid --audience value", async () => {
		const result = await runCli(["--audience", "nope", "doctor"]);

		expect(result.exitCode).toBe(64);
		expect(result.stdout).toBe("");
		expect(result.stderr).toContain("nope");
	});

	it("should exit 64 when more than one audience flag is given", async () => {
		const result = await runCli(["--agent", "--human", "doctor"]);

		expect(result.exitCode).toBe(64);
		expect(result.stdout).toBe("");
		expect(result.stderr).toContain("Give at most one of --audience, --human, --agent, --ci");
	});

	it("should accept one audience flag before or after the subcommand", async () => {
		for (const args of [
			["--agent", "db", "path"],
			["db", "path", "--ci"],
		]) {
			const result = await runCli(args);

			expect(result.exitCode).toBe(0);
			expect(result.stdout).toMatch(/data\.db\n$/);
			expect(result.stderr).toBe("");
		}
	});

	it("should keep diagnostics on stderr as NDJSON and stdout parseable under VITEST_REPORTER_LOG_LEVEL", async () => {
		const result = await runCli(["--agent", "doctor", "--format", "json"], {
			env: { VITEST_REPORTER_LOG_LEVEL: "debug" },
		});

		// stdout is the command's JSON result only
		expect(() => JSON.parse(result.stdout)).not.toThrow();
		// stderr carries the engine's debug records, one JSON object per line
		const lines = result.stderr
			.trimEnd()
			.split("\n")
			.filter((line) => line.length > 0);
		expect(lines.length).toBeGreaterThan(0);
		for (const line of lines) {
			expect(() => JSON.parse(line)).not.toThrow();
		}
	});

	describe("build-time log format follows the audience (format auto + argv)", () => {
		it("is all NDJSON, migration records included, for an agent detected from the environment", async () => {
			const result = await runMigratingDbCommand([], { AI_AGENT: "claude-code" });

			expect(result.exitCode).toBe(0);
			const lines = stderrLines(result.stderr);
			expect(lines.length).toBeGreaterThan(0);
			expect(lines.every(isJson)).toBe(true);
			expect(lines.map((line) => (JSON.parse(line) as { readonly message: unknown }).message)).toContain(
				"Migrations complete",
			);
		});

		it("is all NDJSON, migration records included, under --agent with no agent detected", async () => {
			const result = await runMigratingDbCommand(["--agent"]);

			expect(result.exitCode).toBe(0);
			const lines = stderrLines(result.stderr);
			expect(lines.length).toBeGreaterThan(0);
			expect(lines.every(isJson)).toBe(true);
			expect(lines.map((line) => (JSON.parse(line) as { readonly message: unknown }).message)).toContain(
				"Migrations complete",
			);
		});

		it("carries no NDJSON under --human, even in a detected agent shell", async () => {
			const result = await runMigratingDbCommand(["--human"], { AI_AGENT: "claude-code", CLAUDECODE: "1" });

			expect(result.exitCode).toBe(0);
			const lines = stderrLines(result.stderr);
			// Plain lines: `HH:MM:SS.mmm DEBUG <message>` (the diagnostics sink, now that the
			// platform builds inside the command handler rather than around the program).
			expect(lines.some((line) => /^\d\d:\d\d:\d\d\.\d+ DEBUG Migrations complete$/.test(line))).toBe(true);
			expect(lines.some(isJson)).toBe(false);
		});
	});
});
