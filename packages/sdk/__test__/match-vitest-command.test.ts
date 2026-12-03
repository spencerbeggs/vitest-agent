import { describe, expect, it } from "vitest";
import { detectVitestScripts, isVitestInvocation } from "../src/utils/match-vitest-command.js";

const noScripts = new Set<string>();

describe("isVitestInvocation", () => {
	it("matches a package manager that runs the local bin by name", () => {
		expect(isVitestInvocation("pnpm vitest run", noScripts)).toBe(true);
		expect(isVitestInvocation("yarn vitest --run", noScripts)).toBe(true);
		expect(isVitestInvocation("bun vitest", noScripts)).toBe(true);
		// npm has no such form: `npm vitest` is an unknown npm command.
		expect(isVitestInvocation("npm vitest run", noScripts)).toBe(false);
	});

	it("matches direct vitest invocation", () => {
		expect(isVitestInvocation("vitest", noScripts)).toBe(true);
		expect(isVitestInvocation("vitest run", noScripts)).toBe(true);
		expect(isVitestInvocation("  vitest --watch", noScripts)).toBe(true);
	});

	it("matches one-off runners (npx, pnpx, bunx)", () => {
		expect(isVitestInvocation("npx vitest run", noScripts)).toBe(true);
		expect(isVitestInvocation("pnpx vitest", noScripts)).toBe(true);
		expect(isVitestInvocation("bunx vitest run", noScripts)).toBe(true);
	});

	it("matches PM-mediated exec (pnpm exec, npm exec, yarn exec, bun x)", () => {
		expect(isVitestInvocation("pnpm exec vitest run", noScripts)).toBe(true);
		expect(isVitestInvocation("npm exec vitest", noScripts)).toBe(true);
		expect(isVitestInvocation("yarn exec vitest", noScripts)).toBe(true);
		expect(isVitestInvocation("bun x vitest", noScripts)).toBe(true);
	});

	it("matches direct binary path", () => {
		expect(isVitestInvocation("node node_modules/.bin/vitest run", noScripts)).toBe(true);
		expect(isVitestInvocation("node ./node_modules/.bin/vitest", noScripts)).toBe(true);
	});

	it("matches package.json script indirection when scripts set contains the name", () => {
		const scripts = new Set(["test"]);
		expect(isVitestInvocation("pnpm test", scripts)).toBe(true);
		expect(isVitestInvocation("pnpm run test", scripts)).toBe(true);
		expect(isVitestInvocation("npm test", scripts)).toBe(true);
		expect(isVitestInvocation("yarn test", scripts)).toBe(true);
		expect(isVitestInvocation("bun test", scripts)).toBe(true);
	});

	it("does NOT match unrelated commands", () => {
		expect(isVitestInvocation("ls", noScripts)).toBe(false);
		expect(isVitestInvocation("echo vitest", noScripts)).toBe(false); // not anchored at start
		expect(isVitestInvocation("vitestlike", noScripts)).toBe(false); // word boundary required
		expect(isVitestInvocation("pnpm build", new Set(["test"]))).toBe(false);
	});

	it("does NOT match &&-chained commands where vitest is the second invocation", () => {
		// Documented limitation — anchored at start only.
		expect(isVitestInvocation("pnpm build && pnpm vitest run", new Set(["test"]))).toBe(false);
	});

	it("respects word boundaries on the runner names", () => {
		expect(isVitestInvocation("pnpmx vitest", noScripts)).toBe(false);
	});
});

describe("detectVitestScripts", () => {
	it("identifies direct hits where the script body mentions vitest", () => {
		const detected = detectVitestScripts({
			test: "vitest run",
			build: "tsc",
			lint: "biome check .",
		});
		expect(detected.has("test")).toBe(true);
		expect(detected.has("build")).toBe(false);
		expect(detected.has("lint")).toBe(false);
	});

	it("identifies one-hop indirection scripts", () => {
		const detected = detectVitestScripts({
			"test:unit": "vitest run packages/unit",
			test: "pnpm test:unit",
			build: "tsc",
		});
		expect(detected.has("test:unit")).toBe(true);
		expect(detected.has("test")).toBe(true);
		expect(detected.has("build")).toBe(false);
	});

	it("returns empty set when no script mentions vitest", () => {
		const detected = detectVitestScripts({ build: "tsc", lint: "biome check ." });
		expect(detected.size).toBe(0);
	});

	it("does not match vitestlike substrings (word boundary)", () => {
		const detected = detectVitestScripts({ test: "run-vitestlike-tool" });
		expect(detected.has("test")).toBe(false);
	});
});
