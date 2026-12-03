/**
 * End-to-end subprocess test for what `agent check-test-path` renders a
 * verdict on. The verdict is against the recommended layout only: the command
 * never loads or scans the Vitest config, so the config's shape (explicit
 * projects, custom `include` globs, no config at all) does not change it
 * (issue #801). The hook that calls it only advises, so a verdict that
 * disagrees with the project's own globs cannot block a write.
 *
 * @module-tag e2e
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CliSession } from "../utils/cli-test.js";
import { openSession } from "../utils/cli-test.js";

let session: CliSession;
let fixtureRoot: string;

const runBin = (args: ReadonlyArray<string>, opts: { cwd: string }) =>
	session.run(args, { cwd: opts.cwd, env: { VITEST_AGENT_PROJECT_DIR: opts.cwd } });

beforeEach(async () => {
	session = await openSession();
	fixtureRoot = join(session.sandbox.root, "fixture");
	mkdirSync(join(fixtureRoot, "packages", "foo", "src"), { recursive: true });
	writeFileSync(join(fixtureRoot, "pnpm-workspace.yaml"), 'packages:\n  - "packages/*"\n');
	writeFileSync(join(fixtureRoot, "package.json"), JSON.stringify({ name: "fixture-root", private: true }));
	writeFileSync(
		join(fixtureRoot, "packages", "foo", "package.json"),
		JSON.stringify({ name: "foo", version: "0.0.0" }),
	);
});

afterEach(() => session.close());

describe("agent check-test-path: verdict against the recommended layout", () => {
	const target = () => join(fixtureRoot, "packages", "foo", "lib", "a.test.ts");

	it("renders a verdict when the config lists explicit projects with their own include globs", async () => {
		writeFileSync(
			join(fixtureRoot, "vitest.config.ts"),
			`export default { test: { projects: [{ test: { name: "foo", include: ["packages/foo/lib/**/*.test.ts"] } }] } };\n`,
		);
		const result = await runBin(["agent", "check-test-path", target()], { cwd: fixtureRoot });

		expect(result.exitCode).toBe(0);
		expect(JSON.parse(result.stdout)).toMatchObject({
			verdict: "invalid",
			suggestedPath: join(fixtureRoot, "packages", "foo", "__test__", "a.test.ts"),
		});
	});

	it("renders a verdict when there is no Vitest config file", async () => {
		const result = await runBin(["agent", "check-test-path", target()], { cwd: fixtureRoot });

		expect(result.exitCode).toBe(0);
		expect(JSON.parse(result.stdout)).toMatchObject({ verdict: "invalid" });
	});

	it("renders valid for a test under a package's __test__ directory", async () => {
		const valid = join(fixtureRoot, "packages", "foo", "__test__", "a.test.ts");
		const result = await runBin(["agent", "check-test-path", valid], { cwd: fixtureRoot });

		expect(result.exitCode).toBe(0);
		expect(JSON.parse(result.stdout)).toMatchObject({ verdict: "valid" });
	});

	// @effected/workspaces >= 0.46 throws a typed WorkspaceDiscoveryError on an
	// unparseable pnpm-workspace.yaml where it used to return no packages.
	it("fails open when pnpm-workspace.yaml cannot be parsed", async () => {
		writeFileSync(join(fixtureRoot, "pnpm-workspace.yaml"), "packages: [\n  - : :\n");
		const result = await runBin(["agent", "check-test-path", target()], { cwd: fixtureRoot });

		expect(result.exitCode).toBe(1);
		expect(result.stdout).toBe("");
		expect(result.stderr).toBe("");
	});
});
