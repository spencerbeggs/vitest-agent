import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assert, describe, it, vi } from "vitest";
import {
	PLATFORM_PREFIX,
	PLUGIN,
	catalogEntries,
	missingFromCatalog,
	publishablePackages,
	workspaceCatalog as readWorkspaceCatalog,
} from "../lib/scripts/catalog-sync.js";

const PACKAGE_ROOT = fileURLToPath(new URL("../", import.meta.url));
const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PNPMFILE = join(PACKAGE_ROOT, "dist/prod/npm/pkg/pnpmfile.mjs");

type Catalogs = Record<string, Record<string, string>>;

/** What the shipped pnpmfile hands pnpm for a given consumer config. */
async function served(config: { catalogs?: Catalogs } = {}): Promise<Catalogs> {
	const mod = (await import(pathToFileURL(PNPMFILE).href)) as {
		hooks: { updateConfig(config: object): Promise<{ catalogs?: Catalogs }> | { catalogs?: Catalogs } };
	};
	return (await mod.hooks.updateConfig(config)).catalogs ?? {};
}

function workspaceCatalog(name: string): Record<string, string> {
	const entries = readWorkspaceCatalog(REPO_ROOT, name);
	assert.isDefined(entries, `pnpm-workspace.yaml declares no \`${name}\` catalog`);
	return entries ?? {};
}

describe("the vitest-agent catalog", () => {
	it("names every publishable family package a consumer installs directly", () => {
		assert.deepStrictEqual([...missingFromCatalog(REPO_ROOT)], []);
	});

	it("never names the plugin itself, or the release loop never terminates", () => {
		assert.isFalse(catalogEntries(REPO_ROOT).has(PLUGIN));
	});

	it("never names a sidecar platform package", () => {
		for (const name of catalogEntries(REPO_ROOT).keys()) {
			assert.isFalse(name.startsWith(PLATFORM_PREFIX), `${name} reaches consumers through @vitest-agent/sidecar`);
		}
	});

	it("names nothing that is not a publishable workspace package", () => {
		const publishable = new Set(publishablePackages(REPO_ROOT));
		for (const name of catalogEntries(REPO_ROOT).keys()) {
			assert.isTrue(publishable.has(name), `${name} is not a publishable workspace package`);
		}
	});

	it("declares every entry lock-minor from the workspace, with the peer floored to the minor", () => {
		for (const [name, spec] of catalogEntries(REPO_ROOT)) {
			assert.include(spec, 'strategy: "lock-minor"', name);
			assert.include(spec, 'source: "workspace"', name);
			const range = /\brange:\s*"\^(\d+)\.(\d+)\.(\d+)"/.exec(spec);
			assert.isNotNull(range, `${name} range is not a caret on a plain version`);
			assert.include(spec, `peer: "^${range?.[1]}.${range?.[2]}.0"`, name);
		}
	});
});

describe("the built pnpmfile", () => {
	it("serves both catalogs and their peers twins", async () => {
		const catalogs = await served();
		assert.sameMembers(Object.keys(catalogs), ["vitest-agent", "vitest-agent:peers", "vitest", "vitest:peers"]);
		assert.match(catalogs["vitest-agent"]?.["@vitest-agent/plugin"] ?? "", /^\^\d+\.\d+\.\d+$/);
		assert.match(catalogs["vitest-agent:peers"]?.["@vitest-agent/plugin"] ?? "", /^\^\d+\.\d+\.0$/);
		assert.match(catalogs.vitest?.vitest ?? "", /^\^\d+\.\d+\.\d+$/);
	});

	it("serves the vitest peers @vitest-agent/plugin publishes", async () => {
		// The plugin's peers are spelled `catalog:vitest:peers` and resolve against this repo's
		// pnpm-workspace.yaml, which `pnpm:export` writes from the literal. A consumer on the served
		// catalog must get exactly those ranges, or it installs a Vitest the plugin rejects.
		const catalogs = await served();
		const manifest = JSON.parse(readFileSync(join(REPO_ROOT, "packages/plugin/package.json"), "utf8")) as {
			peerDependencies: Record<string, string>;
		};
		const local = workspaceCatalog("vitest:peers");
		for (const [peer, spec] of Object.entries(manifest.peerDependencies)) {
			assert.strictEqual(spec, "catalog:vitest:peers", `${peer} is not taken from the vitest:peers catalog`);
			assert.strictEqual(catalogs["vitest:peers"]?.[peer], local[peer], `${peer} served differs from the repo`);
		}
	});

	it("matches the vitest catalogs this repository resolves against", async () => {
		const catalogs = await served();
		assert.deepStrictEqual(catalogs.vitest, workspaceCatalog("vitest"));
		assert.deepStrictEqual(catalogs["vitest:peers"], workspaceCatalog("vitest:peers"));
	});

	it("hoists Vitest to the root and exempts only the family from consumers' release-age quarantine", async () => {
		const mod = (await import(pathToFileURL(PNPMFILE).href)) as {
			hooks: { updateConfig(config: object): Promise<Record<string, unknown>> | Record<string, unknown> };
		};
		const config = await mod.hooks.updateConfig({});
		assert.includeMembers(config.publicHoistPattern as string[], ["vitest", "@vitest/*", "vite"]);
		// Only the family is exempted for consumers: a served third-party exemption cannot be
		// taken back by a consumer, so Vitest's own quarantine exemption stays export-only.
		assert.deepStrictEqual(config.minimumReleaseAgeExclude, ["@vitest-agent/*"]);
	});

	it("lets a consumer's own catalog entry win", async () => {
		// The hook warns about every override on console.warn; capture it so the box does not leak.
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const catalogs = await served({ catalogs: { vitest: { vitest: "^9.0.0" } } });
			assert.strictEqual(catalogs.vitest?.vitest, "^9.0.0");
			assert.isDefined(catalogs.vitest?.["@vitest/coverage-v8"], "the rest of the served catalog survives");
			assert.include(String(warn.mock.calls.flat().join("\n")), "catalogs.vitest.vitest");
		} finally {
			warn.mockRestore();
		}
	});
});
