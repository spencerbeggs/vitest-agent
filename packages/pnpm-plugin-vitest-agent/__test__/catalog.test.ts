import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assert, describe, it, vi } from "vitest";

const PACKAGE_ROOT = fileURLToPath(new URL("../", import.meta.url));
const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PNPMFILE = join(PACKAGE_ROOT, "dist/prod/npm/pkg/pnpmfile.mjs");

/** The package this catalog ships inside; cataloguing it would make the release loop never terminate. */
const PLUGIN = "@vitest-agent/pnpm-plugin-vitest-agent";

/** The per-platform sidecar binaries reach consumers only as optionalDependencies of @vitest-agent/sidecar. */
const PLATFORM_PREFIX = "@vitest-agent/sidecar-";

type Catalogs = Record<string, Record<string, string>>;

/** What the shipped pnpmfile hands pnpm for a given consumer config. */
async function served(config: { catalogs?: Catalogs } = {}): Promise<Catalogs> {
	const mod = (await import(pathToFileURL(PNPMFILE).href)) as {
		hooks: { updateConfig(config: object): Promise<{ catalogs?: Catalogs }> | { catalogs?: Catalogs } };
	};
	return (await mod.hooks.updateConfig(config)).catalogs ?? {};
}

/** Every `packages/*` workspace package that publishes (`publishConfig.access: "public"`). */
function publishablePackages(): readonly string[] {
	const dir = join(REPO_ROOT, "packages");
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.flatMap((entry) => {
			const manifest = join(dir, entry.name, "package.json");
			if (!existsSync(manifest)) return [];
			const parsed = JSON.parse(readFileSync(manifest, "utf8")) as {
				name?: string;
				publishConfig?: { access?: string };
			};
			return parsed.publishConfig?.access === "public" && parsed.name !== undefined ? [parsed.name] : [];
		})
		.sort();
}

/** One named catalog block of the root pnpm-workspace.yaml, which `pnpm:export` writes. */
function workspaceCatalog(name: string): Record<string, string> {
	const lines = readFileSync(join(REPO_ROOT, "pnpm-workspace.yaml"), "utf8").split("\n");
	const start = lines.indexOf(`  ${name}:`);
	assert.notStrictEqual(start, -1, `pnpm-workspace.yaml declares no \`${name}\` catalog`);
	const entries: Record<string, string> = {};
	for (const line of lines.slice(start + 1)) {
		const match = /^ {4}"?([^":]+)"?: (.+)$/.exec(line);
		if (match === null) break;
		const [, pkg, range] = match;
		if (pkg !== undefined && range !== undefined) entries[pkg] = range;
	}
	return entries;
}

// Membership is also gated by `rolldown-pnpm-config sync --local` (pre-push) and `sync --check`
// (the Catalog Sync job); these keep the same guarantees on every PR's test run.
describe("the vitest-agent catalog", () => {
	it("names every publishable family package a consumer installs directly, and nothing else", async () => {
		const names = Object.keys((await served())["vitest-agent"] ?? {}).sort();
		const expected = publishablePackages().filter((name) => name !== PLUGIN && !name.startsWith(PLATFORM_PREFIX));
		assert.deepStrictEqual(names, expected);
	});

	it("never names the plugin itself, or the release loop never terminates", async () => {
		assert.notProperty((await served())["vitest-agent"] ?? {}, PLUGIN);
	});

	it("never names a sidecar platform package", async () => {
		for (const name of Object.keys((await served())["vitest-agent"] ?? {})) {
			assert.isFalse(name.startsWith(PLATFORM_PREFIX), `${name} reaches consumers through @vitest-agent/sidecar`);
		}
	});

	it("serves every entry as a caret on a plain version, with the peer floored to the minor", async () => {
		const catalogs = await served();
		for (const [name, range] of Object.entries(catalogs["vitest-agent"] ?? {})) {
			const parts = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
			assert.isNotNull(parts, `${name} range ${range} is not a caret on a plain version`);
			assert.strictEqual(catalogs["vitest-agent:peers"]?.[name], `^${parts?.[1]}.${parts?.[2]}.0`, name);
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
