/**
 * A run whose `globalSetup` throws collects no module, so Vitest hands the
 * reporter only an unhandled error. Its cause must still reach both streams
 * (issues #865, #793).
 *
 * @module-tag e2e
 */

import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createVitest } from "vitest/node";
import { AgentPlugin } from "../src/plugin.js";

let root: string;

beforeEach(() => {
	root = realpathSync(mkdtempSync(join(tmpdir(), "va-setup-failure-")));
	vi.stubEnv("XDG_DATA_HOME", join(root, "xdg"));
	writeFileSync(join(root, "package.json"), '{ "name": "setup-failure-fixture", "private": true, "type": "module" }');
	writeFileSync(join(root, "setup.js"), 'export default () => { throw new Error("SETUP_BROKE: build failed"); };');
	for (const name of ["a", "b"]) {
		mkdirSync(join(root, name));
		writeFileSync(join(root, name, `${name}.test.js`), "");
	}
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
	rmSync(root, { recursive: true, force: true });
});

const run = async (persist: boolean, projects: ReadonlyArray<string>) => {
	const written = { stdout: "", stderr: "" };
	const spies = (["stdout", "stderr"] as const).map((name) =>
		vi.spyOn(process[name], "write").mockImplementation((chunk) => {
			written[name] += String(chunk);
			return true;
		}),
	);
	const exitCode = process.exitCode;
	try {
		// `report` is explicit: report files are off by default outside an agent session.
		const plugin = AgentPlugin({
			persist,
			report: {},
			console: { human: "agent", agent: "agent", ci: "ci-annotations" },
		});
		const vitest = await createVitest(
			"test",
			{
				root,
				config: false,
				run: true,
				watch: false,
				globalSetup: ["./setup.js"],
				coverage: { enabled: false },
				...(projects.length > 0 && {
					projects: projects.map((name) => ({
						root,
						plugins: [plugin],
						test: { name, include: [`${name}/*.test.js`] },
					})),
				}),
			},
			{ plugins: [plugin] },
		);
		try {
			// `start` rejects with the setup error after the reporters have run.
			await vitest.start().catch(() => undefined);
		} finally {
			await vitest.close();
		}
	} finally {
		process.exitCode = exitCode;
		for (const spy of spies) spy.mockRestore();
	}
	return written;
};

describe("a failing globalSetup", () => {
	for (const persist of [false, true]) {
		for (const projects of [[], ["a", "b"]]) {
			it(`should show its error with persist ${persist} and ${projects.length || "no"} named projects`, async () => {
				// The console slot depends on the executor; `agent` is what this asserts.
				vi.stubEnv("VITEST_AGENT_CONSOLE", "agent");
				vi.stubEnv("CI", "");
				vi.stubEnv("GITHUB_ACTIONS", "");

				const { stdout, stderr } = await run(persist, projects);

				expect(stdout).toContain("No tests ran because of an error before they started.");
				expect(stdout.match(/- SETUP_BROKE: build failed/g)).toHaveLength(1);
				expect(stdout).not.toMatch(/0\/0 passed|0 tests collected/);
				expect(stderr).toContain("vitest-agent: 1 unhandled error\n  ERROR SETUP_BROKE: build failed");
				const { reports } = JSON.parse(readFileSync(join(root, ".vitest/vitest-agent/run.json"), "utf8"));
				expect(reports).toHaveLength(1);
			});
		}
	}
});
