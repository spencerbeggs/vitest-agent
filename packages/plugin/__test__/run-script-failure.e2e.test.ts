/**
 * A failing `AgentPlugin.runScript` command describes itself in the thrown
 * error (issue #775): `run_tests` returns only that message, never the
 * process streams.
 *
 * `.e2e.test.ts`: every case spawns a real child process.
 *
 * @module-tag e2e
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentPlugin } from "../src/plugin.js";

let dataHome: string;
let streamed: { stderr: string; stdout: string };

beforeEach(() => {
	// The run-once lock file lives under XDG_DATA_HOME.
	dataHome = mkdtempSync(join(tmpdir(), "va-runscript-"));
	vi.stubEnv("XDG_DATA_HOME", dataHome);
	streamed = { stderr: "", stdout: "" };
	for (const name of ["stderr", "stdout"] as const) {
		vi.spyOn(process[name], "write").mockImplementation((chunk) => {
			streamed[name] += String(chunk);
			return true;
		});
	}
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
	rmSync(dataHome, { recursive: true, force: true });
});

const failureOf = (script: string): Error & { _tag?: string; exitCode?: number; stderr?: string } => {
	try {
		AgentPlugin.runScript([process.execPath, "-e", script]);
	} catch (error) {
		return error as Error;
	}
	throw new Error("expected runScript to fail");
};

describe("AgentPlugin.runScript failure", () => {
	it("should keep the exit line first and append ANSI-free stderr then stdout", () => {
		// Given: a command that colours its diagnostics on both streams
		const script = [
			'process.stderr.write("\\u001b[31msrc/a.ts(3,1): error TS2322\\u001b[0m\\n");',
			'process.stdout.write("\\u001b[1mFailed: pkg#types:check\\u001b[0m\\n");',
			"process.exit(2);",
		].join("");

		// When
		const error = failureOf(script);

		// Then
		const lines = error.message.split("\n");
		expect(lines[0]).toContain("failed (exit 2)");
		expect(error.message.slice(lines[0]?.length)).toBe(
			"\n\nstderr:\nsrc/a.ts(3,1): error TS2322\n\nstdout:\nFailed: pkg#types:check",
		);
		expect({ tag: error._tag, exitCode: error.exitCode }).toEqual({ tag: "CommandFailedError", exitCode: 2 });
		expect(streamed.stderr).toContain("\u001b[31msrc/a.ts(3,1): error TS2322");
		expect(streamed.stdout).toContain("\u001b[1mFailed: pkg#types:check");
	});

	it("should append only a bounded tail of each stream and say it was truncated", () => {
		// Given: far more output than the bound, on both streams
		const script = [
			'for (let i = 1; i <= 500; i++) process.stderr.write("err line " + i + "\\n");',
			'for (let i = 1; i <= 500; i++) process.stdout.write("out line " + i + " " + "x".repeat(200) + "\\n");',
			"process.exit(1);",
		].join("");

		// When
		const tail = failureOf(script).message.split("\n").slice(1).join("\n");

		// Then
		expect({
			withinLines: tail.split("\n").length <= 90,
			withinChars: tail.length <= 4500,
			truncated: tail.match(/\(truncated[^)]*\)/g)?.length,
			keepsEnds: tail.includes("err line 500") && tail.includes("out line 500"),
			dropsStarts: !tail.includes("err line 1\n") && !tail.includes("out line 1 "),
		}).toEqual({ withinLines: true, withinChars: true, truncated: 2, keepsEnds: true, dropsStarts: true });
	});
});
