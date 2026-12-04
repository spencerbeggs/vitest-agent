// Issue 809: a coverage read names the run it came from and says whether
// the files changed after it. The judgement is pure over the files that
// differ from the run's commit; the git and filesystem reads feed it.

import type { CoverageRunSource } from "@vitest-agent/engine";
import { Option } from "effect";
import { describe, expect, it } from "vitest";
import { describeCoverageSource, judgeCoverageFreshness } from "../src/tools/_coverage-freshness.js";

const RUN_AT = "2026-03-25T10:00:00.000Z";
const RUN_MS = new Date(RUN_AT).getTime();

const source = (overrides: Partial<CoverageRunSource> = {}): CoverageRunSource => ({
	runId: 7,
	timestamp: RUN_AT,
	scopeKey: "all",
	commitSha: "abc123",
	branch: "main",
	dirty: false,
	worktreeDir: "/repo",
	...overrides,
});

describe("describeCoverageSource", () => {
	it("reports the run's age and leaves out git facts the run never recorded", () => {
		expect(describeCoverageSource(source(), RUN_MS + 90_000)).toEqual({
			runId: 7,
			timestamp: RUN_AT,
			ageSeconds: 90,
			scope: "all",
			commit: "abc123",
			branch: "main",
			dirty: false,
		});
		expect(describeCoverageSource(source({ commitSha: null, branch: null, dirty: null }), RUN_MS)).toEqual({
			runId: 7,
			timestamp: RUN_AT,
			ageSeconds: 0,
			scope: "all",
		});
	});
});

describe("judgeCoverageFreshness", () => {
	it("is unknown when the checkout could not be compared", () => {
		const judged = judgeCoverageFreshness(source({ worktreeDir: null }), Option.none());
		expect(judged.status).toBe("unknown");
		expect(judged.note).toContain("no git checkout");
	});

	it("is fresh when nothing differs from the run's commit", () => {
		expect(judgeCoverageFreshness(source(), Option.some([]))).toEqual({
			status: "fresh",
			changedFiles: [],
			changedCount: 0,
		});
	});

	it("counts a file as changed only when it was modified after the run", () => {
		const judged = judgeCoverageFreshness(
			source(),
			Option.some([
				// Edited before a dirty run: that run measured it.
				{ path: "src/before.ts", mtimeMs: RUN_MS - 1000 },
				{ path: "src/after.ts", mtimeMs: RUN_MS + 1000 },
				// Deleted since the run.
				{ path: "src/gone.ts", mtimeMs: null },
				// Not something a coverage provider instruments.
				{ path: "README.md", mtimeMs: RUN_MS + 1000 },
			]),
		);
		expect(judged.status).toBe("stale");
		expect(judged.changedFiles).toEqual(["src/after.ts", "src/gone.ts"]);
		expect(judged.changedCount).toBe(2);
		expect(judged.note).toContain("coverage: true");
	});

	it("does not count a file removed before a dirty run, which no rerun would clear", () => {
		const removedBefore = Option.some([{ path: "src/gone.ts", mtimeMs: null, removedByMs: RUN_MS - 1000 }]);
		expect(judgeCoverageFreshness(source({ dirty: true }), removedBefore).status).toBe("fresh");
		expect(judgeCoverageFreshness(source({ dirty: null }), removedBefore).status).toBe("fresh");
		// A clean run measured the file: any removal against its commit came later.
		expect(judgeCoverageFreshness(source({ dirty: false }), removedBefore).status).toBe("stale");
	});

	it("counts a file removed after a dirty run", () => {
		const removedAfter = Option.some([{ path: "src/gone.ts", mtimeMs: null, removedByMs: RUN_MS + 1000 }]);
		expect(judgeCoverageFreshness(source({ dirty: true }), removedAfter)).toMatchObject({
			status: "stale",
			changedFiles: ["src/gone.ts"],
		});
	});

	it("narrows to the one file a caller asked about", () => {
		const probes = Option.some([{ path: "packages/app/src/other.ts", mtimeMs: RUN_MS + 1000 }]);
		expect(judgeCoverageFreshness(source(), probes, "src/mine.ts").status).toBe("fresh");
		// Coverage paths and git paths can be rooted differently.
		expect(judgeCoverageFreshness(source(), probes, "src/other.ts")).toMatchObject({
			status: "stale",
			changedFiles: ["packages/app/src/other.ts"],
		});
	});

	it("caps the listed files and names the scope to rerun", () => {
		const probes = Option.some(
			Array.from({ length: 30 }, (_, i) => ({ path: `src/f${String(i).padStart(2, "0")}.ts`, mtimeMs: RUN_MS + 1 })),
		);
		const judged = judgeCoverageFreshness(source({ scopeKey: "projects=app" }), probes);
		expect(judged.changedFiles).toHaveLength(20);
		expect(judged.changedCount).toBe(30);
		expect(judged.note).toContain("projects=app");
	});
});
