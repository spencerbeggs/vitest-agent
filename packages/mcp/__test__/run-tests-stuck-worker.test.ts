/**
 * Issue #851: a worker stuck in synchronous code never honours the graceful
 * cancel, so the timeout path has to force the pool (a second cancel) and
 * bound every await that follows.
 *
 * Seam: `vitestLoader.load` is substituted (see run-tests-lane.test.ts) so no
 * nested Vitest run starts, and `runTestsDeadlines` is shortened so the
 * grace periods do not cost real seconds.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ProjectDiscoveryTest } from "@vitest-agent/engine";
import { DataStoreTestLayer } from "@vitest-agent/engine/testing";
import { Layer, ManagedRuntime } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpSession } from "../src/session.js";
import * as runTestsModule from "../src/tools/run-tests.js";
import { makeCaller } from "./utils/caller.js";

const { vitestLoader } = runTestsModule;
const { runTestsDeadlines } = runTestsModule as { runTestsDeadlines?: Record<string, number> };

const createVitestMock = vi.fn();

const TestLayer = Layer.mergeAll(DataStoreTestLayer, ProjectDiscoveryTest.layer([]));

const never = () => new Promise<never>(() => undefined);

const fakeVitest = () => ({
	start: vi.fn(never),
	state: { getFiles: () => [], getTestModules: (): unknown[] => [] },
	cancelCurrentRun: vi.fn(async (): Promise<void> => undefined),
	close: vi.fn(async (): Promise<void> => undefined),
});

describe("run_tests with a stuck worker (issue #851)", () => {
	let runtime: ManagedRuntime.ManagedRuntime<Layer.Success<typeof TestLayer>, Layer.Error<typeof TestLayer>>;
	let repo: string;
	const originalLoad = vitestLoader.load;
	let originalDeadlines: Record<string, number>;

	const runTests = () => makeCaller(runtime, McpSession.layerTest({ cwd: repo }))("run_tests", { timeout: 0.05 });

	beforeEach(() => {
		repo = mkdtempSync(join(tmpdir(), "va-run-tests-stuck-"));
		mkdirSync(join(repo, "src"));
		execFileSync("git", ["init", "--quiet"], { cwd: repo });
		writeFileSync(join(repo, "vitest.config.ts"), "export default {};\n");
		runtime = ManagedRuntime.make(TestLayer);
		createVitestMock.mockReset();
		vitestLoader.load = (async () => ({
			createVitest: (...args: unknown[]) => createVitestMock(...args),
		})) as unknown as typeof vitestLoader.load;
		originalDeadlines = { ...runTestsDeadlines };
		if (runTestsDeadlines !== undefined) {
			Object.assign(runTestsDeadlines, { cancelGraceMs: 30, forceCancelMs: 30, closeMs: 30 });
		}
	});

	afterEach(async () => {
		vitestLoader.load = originalLoad;
		if (runTestsDeadlines !== undefined) Object.assign(runTestsDeadlines, originalDeadlines);
		await runtime.dispose();
		rmSync(repo, { recursive: true, force: true });
	});

	it("should cancel a second time, then close, when the graceful cancel does not settle", async () => {
		const order: string[] = [];
		const instance = fakeVitest();
		instance.cancelCurrentRun.mockImplementation(() => {
			order.push("cancel");
			return order.length === 1 ? never() : Promise.resolve();
		});
		instance.close.mockImplementation(async () => {
			order.push("close");
		});
		createVitestMock.mockResolvedValue(instance);

		const result = await runTests();

		expect(result.kind).toBe("timeout");
		expect(order).toEqual(["cancel", "cancel", "close"]);
	});

	it("should return kind timeout when neither cancel nor close ever settles", async () => {
		const instance = fakeVitest();
		instance.cancelCurrentRun.mockImplementation(never);
		instance.close.mockImplementation(never);
		createVitestMock.mockResolvedValue(instance);

		const result = await runTests();

		expect(result.kind).toBe("timeout");
		expect(instance.cancelCurrentRun).toHaveBeenCalledTimes(2);
		expect(instance.close).toHaveBeenCalledTimes(1);
	});

	it("should wait for the whole close of a run that did not time out", async () => {
		let closed = false;
		const instance = {
			...fakeVitest(),
			start: vi.fn(async () => ({ testModules: [], unhandledErrors: [] })),
			close: vi.fn(async (): Promise<void> => {
				await new Promise((resolve) => setTimeout(resolve, 150));
				closed = true;
			}),
		};
		createVitestMock.mockResolvedValue(instance);

		const result = await makeCaller(runtime, McpSession.layerTest({ cwd: repo }))("run_tests", { timeout: 30 });

		expect(result.kind).toBe("ok");
		expect(closed).toBe(true);
	});

	it("should name the files still running, as they were before cancelling, in the timeout result", async () => {
		const testModule = (file: string, state: string) => ({ moduleId: join(repo, file), state: () => state });
		let modules = [
			testModule("src/done.test.ts", "passed"),
			testModule("src/spin.test.ts", "pending"),
			testModule("src/next.test.ts", "queued"),
		];
		const instance = fakeVitest();
		instance.state.getTestModules = () => modules;
		instance.cancelCurrentRun.mockImplementation(async () => {
			modules = [];
		});
		createVitestMock.mockResolvedValue(instance);

		const result = (await runTests()) as { kind: string; runningFiles?: string[]; message: string };

		expect(result.runningFiles).toEqual(["src/spin.test.ts", "src/next.test.ts"]);
		expect(result.message).toContain("Still running: src/spin.test.ts, src/next.test.ts.");
	});

	it("should omit runningFiles when no file is known to be running", async () => {
		createVitestMock.mockResolvedValue(fakeVitest());

		const result = await runTests();

		expect(result.kind).toBe("timeout");
		expect(result).not.toHaveProperty("runningFiles");
	});
});
