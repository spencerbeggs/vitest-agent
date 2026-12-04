import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { RunScope } from "../src/schemas/RunScope.js";
import {
	WHOLE_RUN_SCOPE,
	formatRunScope,
	isWholeRun,
	makeRunScope,
	normalizeScopeProjects,
	normalizeScopeTags,
	runScopeKey,
} from "../src/utils/run-scope.js";

describe("makeRunScope", () => {
	it("builds the whole-suite scope from nothing", () => {
		expect(makeRunScope()).toEqual({ key: "all", projects: null, tags: null, repeatable: true, filters: [] });
		expect(WHOLE_RUN_SCOPE).toEqual(makeRunScope({}));
	});

	it("is a valid RunScope", () => {
		const scope = makeRunScope({ projects: ["b", "a"], tags: "!slow", filters: ["watch", "files"] });
		expect(Schema.decodeUnknownSync(RunScope)(scope)).toEqual(scope);
	});

	it("sorts and deduplicates projects", () => {
		expect(makeRunScope({ projects: ["b", " a ", "b", ""] }).projects).toEqual(["a", "b"]);
	});

	it("orders filters the same way whatever order they were given in", () => {
		expect(makeRunScope({ filters: ["watch", "files", "files"] }).filters).toEqual(["files", "watch"]);
	});

	it("is not repeatable once any filter applies", () => {
		expect(makeRunScope({ filters: ["shard"] }).repeatable).toBe(false);
		expect(makeRunScope({ tags: "int" }).repeatable).toBe(true);
	});
});

describe("runScopeKey", () => {
	it("is `all` with no projects and no tags", () => {
		expect(runScopeKey(null, null)).toBe("all");
	});

	it("joins projects and tags", () => {
		expect(runScopeKey(["a", "b"], "unit && !slow")).toBe("projects=a,b;tags=unit && !slow");
		expect(runScopeKey(["a"], null)).toBe("projects=a");
		expect(runScopeKey(null, "int")).toBe("tags=int");
	});

	it("keeps a project name from being read as the key's punctuation", () => {
		expect(runScopeKey(["a,b"], null)).not.toBe(runScopeKey(["a", "b"], null));
		expect(runScopeKey(["a;tags=x"], null)).not.toBe(runScopeKey(["a"], "x"));
	});

	it("does not depend on the filters", () => {
		expect(makeRunScope({ tags: "int", filters: ["files"] }).key).toBe(makeRunScope({ tags: "int" }).key);
	});
});

describe("normalizeScopeTags", () => {
	it("collapses whitespace", () => {
		expect(normalizeScopeTags("  unit   &&  !slow ")).toBe("unit && !slow");
	});

	it("joins several expressions, sorted", () => {
		expect(normalizeScopeTags(["unit", "!slow"])).toBe("(!slow) && (unit)");
	});

	it("is null for nothing", () => {
		expect(normalizeScopeTags(undefined)).toBeNull();
		expect(normalizeScopeTags([" "])).toBeNull();
	});
});

describe("normalizeScopeProjects", () => {
	it("is null for nothing", () => {
		expect(normalizeScopeProjects(undefined)).toBeNull();
		expect(normalizeScopeProjects([])).toBeNull();
	});

	it("accepts one name", () => {
		expect(normalizeScopeProjects("api")).toEqual(["api"]);
	});
});

describe("isWholeRun", () => {
	it("is true only for the unfiltered scope", () => {
		expect(isWholeRun(makeRunScope())).toBe(true);
		expect(isWholeRun(makeRunScope({ tags: "int" }))).toBe(false);
		expect(isWholeRun(makeRunScope({ projects: "api" }))).toBe(false);
		expect(isWholeRun(makeRunScope({ filters: ["files"] }))).toBe(false);
	});
});

describe("formatRunScope", () => {
	it("describes each kind of scope", () => {
		expect(formatRunScope(makeRunScope())).toBe("the whole suite");
		expect(formatRunScope(makeRunScope({ projects: "api", tags: "!slow" }))).toBe("project api, tags !slow");
		expect(formatRunScope(makeRunScope({ projects: ["api", "web"] }))).toBe("projects api, web");
		expect(formatRunScope(makeRunScope({ filters: ["files", "shard"] }))).toBe(
			"the whole suite, narrowed by a file filter and a shard",
		);
	});
});
