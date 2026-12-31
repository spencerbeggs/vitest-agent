/**
 * Issue #851: a real nested Vitest run over a test that never yields its
 * worker's event loop still ends at its budget, names the file, kills the
 * worker and leaves the `run_tests` lane usable.
 *
 * The fixture spins only when `VA_STUCK_WORKER_PID_FILE` is set, and records
 * the worker's pid there so this suite can prove the process is gone and kill
 * it when an assertion fails first.
 *
 * @module-tag e2e
 */

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect } from "vitest";
import { McpSession } from "../src/session.js";
import { test } from "./integration/utils/fixtures.js";
import { makeCaller } from "./utils/caller.js";

const fixtureDir = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "stuck-worker-project");

let scratch: string;
let pidFile: string;

const workerPid = (): number | undefined =>
	existsSync(pidFile) ? Number(readFileSync(pidFile, "utf8")) || undefined : undefined;

const isAlive = (pid: number): boolean => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

beforeAll(() => {
	scratch = mkdtempSync(join(tmpdir(), "va-run-tests-stuck-e2e-"));
	pidFile = join(scratch, "worker.pid");
	process.env.XDG_DATA_HOME = join(scratch, "xdg");
	process.env.VA_STUCK_WORKER_PID_FILE = pidFile;
});

afterAll(() => {
	const pid = workerPid();
	if (pid !== undefined && isAlive(pid)) process.kill(pid, "SIGKILL");
	delete process.env.XDG_DATA_HOME;
	delete process.env.VA_STUCK_WORKER_PID_FILE;
	rmSync(scratch, { recursive: true, force: true });
});

describe("run_tests over a worker stuck in synchronous code (e2e)", () => {
	test("returns at its budget, names the file, kills the worker and runs the next call", {
		timeout: 120_000,
		retry: 0,
	}, async ({ runtime }) => {
		const call = makeCaller(runtime, McpSession.layerTest({ cwd: fixtureDir }));
		// Written by the fixture's AgentPlugin; a stale one must not be read.
		const reportFile = join(fixtureDir, ".vitest", "vitest-agent", "run.json");
		rmSync(reportFile, { force: true });
		const startedAt = Date.now();

		const result = await call("run_tests", { timeout: 5 });
		const elapsedMs = Date.now() - startedAt;

		expect(result.kind).toBe("timeout");
		if (result.kind !== "timeout") return;
		// 5 s budget, then the 5 s grace and a kill: well under the fixture's
		// own 90 s deadline, so only termination can explain the return.
		expect(elapsedMs).toBeLessThan(45_000);
		expect(result).toMatchObject({ runningFiles: ["spin.test.ts"] });

		const pid = workerPid();
		expect(pid).toBeDefined();
		expect(isAlive(pid as number)).toBe(false);

		// The test that finished before the kill was saved, as an interrupted run.
		const persisted = JSON.parse(readFileSync(reportFile, "utf8")) as { reports: unknown[] };
		expect(persisted.reports).toMatchObject([{ reason: "interrupted", summary: { passed: 1 } }]);

		const next = await call("run_tests", { files: ["quick.test.ts"] });
		expect(next.kind).toBe("ok");
		if (next.kind !== "ok") return;
		expect(next.report.summary).toMatchObject({ total: 1, passed: 1 });
	});
});
