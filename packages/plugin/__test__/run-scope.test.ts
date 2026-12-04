import { isWholeRun } from "@vitest-agent/sdk";
import { describe, expect, it } from "vitest";
import { hasTestNameFilter, resolveRunScope } from "../src/utils/run-scope.js";

describe("resolveRunScope", () => {
	it("is the whole suite when nothing narrowed the run", () => {
		const scope = resolveRunScope({});
		expect(scope).toEqual({ key: "all", projects: null, tags: null, repeatable: true, filters: [] });
		expect(isWholeRun(scope)).toBe(true);
	});

	it("is the whole suite for empty CLI options", () => {
		const scope = resolveRunScope({ cliFilters: {}, filenamePattern: [] });
		expect(isWholeRun(scope)).toBe(true);
	});

	describe("the repeatable scope: projects and tags", () => {
		it("records a tag filter as a repeatable scope", () => {
			const scope = resolveRunScope({ cliFilters: { tagsFilter: ["!slow"] } });
			expect(scope).toEqual({ key: "tags=!slow", projects: null, tags: "!slow", repeatable: true, filters: [] });
			expect(isWholeRun(scope)).toBe(false);
		});

		it("records a project filter as a repeatable scope", () => {
			const scope = resolveRunScope({ cliFilters: { project: ["web", "api"] } });
			expect(scope.key).toBe("projects=api,web");
			expect(scope.projects).toEqual(["api", "web"]);
			expect(scope.repeatable).toBe(true);
		});

		it("accepts a single project as a string", () => {
			expect(resolveRunScope({ cliFilters: { project: "api" } }).key).toBe("projects=api");
		});

		it("counts the reporter's own projectFilter option", () => {
			expect(resolveRunScope({ projectFilter: "api" }).key).toBe("projects=api");
		});

		it("gives two runs with the same projects and tags the same key", () => {
			const first = resolveRunScope({ cliFilters: { project: ["web", "api"], tagsFilter: ["unit  &&  !slow"] } });
			const second = resolveRunScope({ cliFilters: { project: ["api", "web", "api"], tagsFilter: ["unit && !slow"] } });
			expect(first.key).toBe("projects=api,web;tags=unit && !slow");
			expect(second.key).toBe(first.key);
		});

		it("joins several tag expressions into one, whatever their order", () => {
			const first = resolveRunScope({ cliFilters: { tagsFilter: ["unit", "!slow"] } });
			const second = resolveRunScope({ cliFilters: { tagsFilter: ["!slow", "unit"] } });
			expect(first.tags).toBe("(!slow) && (unit)");
			expect(second.key).toBe(first.key);
		});

		it("ignores an empty tag filter and an empty project filter", () => {
			expect(isWholeRun(resolveRunScope({ cliFilters: { tagsFilter: [], project: [] } }))).toBe(true);
		});
	});

	describe("non-repeatable filters", () => {
		it("marks a file filter", () => {
			const scope = resolveRunScope({ filenamePattern: ["src/a.test.ts"] });
			expect(scope).toEqual({ key: "all", projects: null, tags: null, repeatable: false, filters: ["files"] });
			expect(isWholeRun(scope)).toBe(false);
		});

		it("marks --dir as a file filter", () => {
			expect(resolveRunScope({ cliFilters: { dir: "src/feature" } }).filters).toEqual(["files"]);
		});

		it("keeps the scope key of the slice a file filter was taken from", () => {
			const scope = resolveRunScope({ filenamePattern: ["a.test.ts"], cliFilters: { tagsFilter: ["int"] } });
			expect(scope.key).toBe("tags=int");
			expect(scope.repeatable).toBe(false);
		});

		it.each([
			["changed", { changed: true }],
			["changed", { changed: "HEAD~1" }],
			["related", { related: ["src/a.ts"] }],
			["related", { related: "src/a.ts" }],
			["shard", { shard: "1/3" }],
			["lastFailed", { lastFailed: true }],
			["sinceLastRun", { sinceLastRun: true }],
		] as const)("marks %s for %o", (filter, cliFilters) => {
			const scope = resolveRunScope({ cliFilters });
			expect(scope.filters).toEqual([filter]);
			expect(scope.repeatable).toBe(false);
		});

		it.each([
			[{ changed: false }],
			[{ changed: "" }],
			[{ related: [] }],
			[{ shard: "" }],
			[{ lastFailed: false, sinceLastRun: false }],
		] as const)("does not mark an unset option: %o", (cliFilters) => {
			expect(isWholeRun(resolveRunScope({ cliFilters }))).toBe(true);
		});

		it("applies lastFailed and sinceLastRun to the first run only", () => {
			expect(isWholeRun(resolveRunScope({ cliFilters: { lastFailed: true }, isFirstRun: false }))).toBe(true);
			expect(isWholeRun(resolveRunScope({ cliFilters: { sinceLastRun: true }, isFirstRun: false }))).toBe(true);
			expect(resolveRunScope({ cliFilters: { lastFailed: true, changed: true }, isFirstRun: false }).filters).toEqual([
				"changed",
			]);
		});

		it("lists every filter that applied, in a fixed order", () => {
			const scope = resolveRunScope({
				filenamePattern: ["a.test.ts"],
				cliFilters: { shard: "1/2", changed: true },
				testNamePattern: { cli: "adds", initial: /adds/, current: /adds/ },
			});
			expect(scope.filters).toEqual(["files", "testName", "changed", "shard"]);
		});
	});

	describe("watch reruns", () => {
		it("marks a rerun a changed file triggered", () => {
			const scope = resolveRunScope({ isWatchRerun: true, watchTrigger: "src/a.ts", isFirstRun: false });
			expect(scope.filters).toEqual(["watch"]);
		});

		it.each(["rerun failed", "update snapshot", "rerun test", "rerun suite"])("marks the %s trigger", (trigger) => {
			expect(resolveRunScope({ isWatchRerun: true, watchTrigger: trigger, isFirstRun: false }).repeatable).toBe(false);
		});

		it.each(["rerun all tests", "change pattern", "change filename pattern", "reset filename pattern"])(
			"does not mark the %s trigger on its own",
			(trigger) => {
				expect(resolveRunScope({ isWatchRerun: true, watchTrigger: trigger, isFirstRun: false }).repeatable).toBe(true);
			},
		);

		it("does not mark a rerun with no trigger that names every known file: the r key", () => {
			expect(resolveRunScope({ isWatchRerun: true, rerunsEveryFile: true, isFirstRun: false }).repeatable).toBe(true);
		});

		it("marks a rerun with no trigger that leaves a known file out: a UI or API rerun of a few files", () => {
			const scope = resolveRunScope({ isWatchRerun: true, rerunsEveryFile: false, isFirstRun: false });
			expect(scope.filters).toEqual(["watch"]);
		});

		it("marks a whole-rerun trigger whose file list leaves a known file out", () => {
			const scope = resolveRunScope({
				isWatchRerun: true,
				watchTrigger: "rerun all tests",
				rerunsEveryFile: false,
				isFirstRun: false,
			});
			expect(scope.repeatable).toBe(false);
		});

		it("lets the trigger decide when the known files could not be read", () => {
			expect(resolveRunScope({ isWatchRerun: true, isFirstRun: false }).repeatable).toBe(true);
		});

		it("ignores a trigger when the run is not a rerun", () => {
			expect(resolveRunScope({ isWatchRerun: false, watchTrigger: "src/a.ts" }).repeatable).toBe(true);
		});
	});

	describe("testNamePattern", () => {
		it("marks a CLI -t filter", () => {
			const scope = resolveRunScope({ testNamePattern: { cli: "adds", initial: /adds/, current: /adds/ } });
			expect(scope.filters).toEqual(["testName"]);
		});

		it("does not mark a config-file pattern", () => {
			const scope = resolveRunScope({ testNamePattern: { cli: undefined, initial: /adds/, current: /adds/ } });
			expect(isWholeRun(scope)).toBe(true);
		});
	});
});

describe("hasTestNameFilter", () => {
	it("is false with no snapshot", () => {
		expect(hasTestNameFilter(undefined)).toBe(false);
	});

	it("is true for a CLI pattern that did not change", () => {
		expect(hasTestNameFilter({ cli: "foo", initial: /foo/, current: /foo/ })).toBe(true);
	});

	it("is false for an empty CLI pattern", () => {
		expect(hasTestNameFilter({ cli: "", initial: undefined, current: undefined })).toBe(false);
	});

	it("is false for a config-file pattern that did not change", () => {
		expect(hasTestNameFilter({ cli: undefined, initial: /foo/, current: /foo/ })).toBe(false);
	});

	it("is true when a watch-mode filter was applied", () => {
		expect(hasTestNameFilter({ cli: undefined, initial: undefined, current: /foo/ })).toBe(true);
	});

	it("is false when a watch-mode filter was cleared", () => {
		expect(hasTestNameFilter({ cli: "foo", initial: /foo/, current: undefined })).toBe(false);
	});

	it("compares patterns by source, not by identity", () => {
		expect(hasTestNameFilter({ cli: undefined, initial: /foo/, current: /foo/ })).toBe(false);
	});
});
