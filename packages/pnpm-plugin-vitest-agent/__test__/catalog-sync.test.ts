import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, assert, describe, it } from "vitest";
import type { CatalogMove, StatusRunner, UpgradeResult, UpgradeRunner } from "../lib/scripts/catalog-sync.js";
import {
	CHANGESET_PATH,
	CONFIG_PATH,
	PLATFORM_PREFIX,
	PLUGIN,
	PLUGIN_CONFIG,
	PLUGIN_DIR,
	SYNC_CATALOG,
	catalogEntries,
	check,
	checkLocal,
	checkVerdict,
	exportDrift,
	mergeMoves,
	parseChangeset,
	releasePlan,
	renderChangeset,
	renderCommitMessage,
	rippleMismatches,
	staleMoves,
	sync,
	workspaceCatalog,
} from "../lib/scripts/catalog-sync.js";

const SYNCED = 'range: "^0.10.0"';
const DRIFTED = 'range: "^0.11.0"';

const roots: string[] = [];

/** A catalog literal shaped the way the real one is, naming exactly `packages`. */
function catalogConfig(packages: readonly string[]): string {
	const entries = packages
		.map(
			(name) =>
				`\t\t\t\t\t\t"${name}": { range: "^0.1.0", peer: "^0.1.0", strategy: "lock-minor", source: "workspace" },`,
		)
		.join("\n");
	return `await build({\n\tmeta: {\n\t\tcatalogs: {\n\t\t\t"vitest-agent": {\n\t\t\t\tpackages: {\n${entries}\n\t\t\t\t},\n\t\t\t},\n\t\t},\n\t},\n});\n`;
}

/** Write a publishable package manifest into a root, the way membership discovers one. */
function addPublishable(root: string, name: string): void {
	const dir = join(root, "packages", name.replace("@vitest-agent/", ""));
	mkdirSync(dir, { recursive: true });
	writeFileSync(
		join(dir, "package.json"),
		JSON.stringify({ name, private: true, publishConfig: { access: "public" } }),
	);
}

/** Output goes nowhere: what the script prints is the CLI's concern, and it leaks through the reporter otherwise. */
/** A plan read that finds nothing pending. */
const emptyPlan: StatusRunner = async (outputPath) => {
	writeFileSync(outputPath, JSON.stringify({ releases: [] }));
	return { code: 0, stdout: "" };
};

const quiet = { write: () => {}, status: emptyPlan } as const;

const fixtureWorkspace = (name: string): string => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

/** Asserts `promise` rejects with a message matching `pattern`. */
async function rejects(promise: Promise<unknown>, pattern: RegExp): Promise<void> {
	const error = await promise.then(
		() => undefined,
		(cause: unknown) => cause,
	);
	assert.instanceOf(error, Error);
	assert.match((error as Error).message, pattern);
}

/** A repo-shaped temp tree: the config the CLI would rewrite, and a .changeset directory. */
function makeRoot(config: string): string {
	const root = mkdtempSync(join(tmpdir(), "catalog-sync-"));
	roots.push(root);
	mkdirSync(dirname(join(root, CONFIG_PATH)), { recursive: true });
	mkdirSync(join(root, ".changeset"), { recursive: true });
	writeFileSync(join(root, CONFIG_PATH), config);
	return root;
}

/** Stands in for the CLI: records its invocation, optionally rewriting the config. */
function runner(rewrite?: string, stdout = ""): UpgradeRunner & { calls: { args: readonly string[]; cwd: string }[] } {
	const calls: { args: readonly string[]; cwd: string }[] = [];
	const fn = async (args: readonly string[], cwd: string): Promise<UpgradeResult> => {
		calls.push({ args, cwd });
		if (rewrite !== undefined) writeFileSync(join(cwd, PLUGIN_CONFIG), rewrite);
		return { code: 0, stdout };
	};
	return Object.assign(fn, { calls });
}

afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("catalog:sync", () => {
	it("is a no-op on a synced tree", async () => {
		const root = makeRoot(SYNCED);
		const run = runner();

		const changed = await sync({ ...quiet, root, run });

		assert.isFalse(changed);
		assert.strictEqual(readFileSync(join(root, CONFIG_PATH), "utf8"), SYNCED);
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)), "a no-op must write no changeset");
	});

	it("writes exactly one fixed-name changeset when the catalog moves", async () => {
		const root = makeRoot(SYNCED);

		const changed = await sync({ ...quiet, root, run: runner(DRIFTED) });

		assert.isTrue(changed);
		assert.strictEqual(readFileSync(join(root, CONFIG_PATH), "utf8"), DRIFTED);
		const changeset = readFileSync(join(root, CHANGESET_PATH), "utf8");
		assert.include(changeset, `"${PLUGIN}": patch`);
		assert.include(changeset, "## Maintenance");
	});

	it("overwrites rather than accumulates across repeated runs", async () => {
		const root = makeRoot(SYNCED);

		await sync({ ...quiet, root, run: runner(DRIFTED) });
		await sync({ ...quiet, root, run: runner('range: "^0.12.0"') });

		// Changesets only: the sync also writes a commit-message file beside them,
		// which is gitignored and never committed. The property under test is that
		// repeated runs do not ACCUMULATE changesets, so count those.
		const changesets = readdirSync(join(root, ".changeset")).filter((name) => name.endsWith(".md"));
		assert.deepStrictEqual(changesets, ["catalog-sync.md"]);
	});

	it("writes no changeset when only the plugin itself bumped", async () => {
		// The plugin is absent from its own catalog, so its version moving rewrites nothing
		// and the CLI reports no change. This is the termination proof: if it ever fails,
		// the plugin has leaked into the catalog and the release loop is live.
		const root = makeRoot(SYNCED);

		const changed = await sync({ ...quiet, root, run: runner() });

		assert.isFalse(changed);
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)));
	});

	it("invokes the upgrade CLI in the plugin directory, so a passing no-op cannot be vacuous", async () => {
		const root = makeRoot(SYNCED);
		const run = runner();

		await sync({ ...quiet, root, run });

		assert.lengthOf(run.calls, 1);
		assert.deepStrictEqual(run.calls[0]?.args, [
			"upgrade",
			PLUGIN_CONFIG,
			"--yes",
			"--catalog",
			SYNC_CATALOG,
			"--format",
			"json",
		]);
		// The vitest catalog is declared beside the family; an unfiltered upgrade would move it unattended.
		assert.strictEqual(SYNC_CATALOG, "vitest-agent");
		assert.strictEqual(run.calls[0]?.cwd, join(root, PLUGIN_DIR));
	});

	it("fails loudly when the CLI does, rather than reporting a clean sync", async () => {
		const root = makeRoot(SYNCED);

		let message = "";
		try {
			await sync({ ...quiet, root, run: async () => ({ code: 2, stdout: "" }) });
			assert.fail("a non-zero CLI exit must not report a clean sync");
		} catch (error) {
			message = error instanceof Error ? error.message : String(error);
		}
		assert.include(message, "exited 2");
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)));
	});
});

describe("catalog:check", () => {
	it("renders the drift as text, since a red check is read by a human", async () => {
		const root = makeRoot(SYNCED);
		const lines: string[] = [];
		const drift = JSON.stringify({
			command: "check",
			inSync: false,
			drift: [{ catalog: "vitest-agent", pkg: "@vitest-agent/git", from: "^0.1.0", to: "^0.2.0", source: "workspace" }],
		});

		const code = await check({ ...quiet, write: (text) => lines.push(text), root, run: runner(undefined, drift) });

		assert.strictEqual(code, 1);
		const text = lines.join("");
		assert.include(text, "vitest-agent.@vitest-agent/git  ^0.1.0 -> ^0.2.0");
		assert.notInclude(text, "{", "the gate's output feeds a check-run message, not a JSON blob");
	});

	it("propagates the gate's exit code and writes nothing", async () => {
		const root = makeRoot(SYNCED);
		const run = runner();

		assert.strictEqual(await check({ ...quiet, root, run }), 0);
		assert.strictEqual(await check({ ...quiet, root, run: async () => ({ code: 1, stdout: "" }) }), 1);
		assert.deepStrictEqual(run.calls[0]?.args, [
			"upgrade",
			PLUGIN_CONFIG,
			"--check",
			"--catalog",
			SYNC_CATALOG,
			"--format",
			"json",
		]);
		assert.strictEqual(readFileSync(join(root, CONFIG_PATH), "utf8"), SYNCED);
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)));
	});
});

describe("the sync is scoped to the family catalog by the CLI", () => {
	const kitRow = {
		catalog: "vitest-agent",
		pkg: "@vitest-agent/git",
		from: "^0.1.0",
		to: "^0.2.0",
		source: "workspace",
	};
	const doc = (drift: readonly object[]) => JSON.stringify({ command: "check", inSync: drift.length === 0, drift });

	it("both invocations pass --catalog vitest-agent", async () => {
		const root = makeRoot(SYNCED);
		const run = runner();

		await sync({ ...quiet, root, run });
		await check({ ...quiet, root, run });

		assert.strictEqual(SYNC_CATALOG, "vitest-agent");
		assert.lengthOf(run.calls, 2);
		for (const call of run.calls) {
			const at = call.args.indexOf("--catalog");
			assert.isAbove(at, -1);
			assert.strictEqual(call.args[at + 1], "vitest-agent");
		}
	});

	it("the gate reports every row the CLI returns and fails", () => {
		const verdict = checkVerdict(1, doc([kitRow]));
		assert.strictEqual(verdict.code, 1);
		assert.include(verdict.text, "vitest-agent.@vitest-agent/git  ^0.1.0 -> ^0.2.0");
	});

	it("the gate passes an empty drift list", () => {
		const verdict = checkVerdict(0, doc([]));
		assert.strictEqual(verdict.code, 0);
		assert.include(verdict.text, "Catalogs are in sync.");
	});

	it("the gate keeps a resolution failure red", () => {
		const failed = JSON.stringify({ command: "check", inSync: false, error: { kind: "resolution", message: "boom" } });
		const verdict = checkVerdict(1, failed);
		assert.strictEqual(verdict.code, 1);
		assert.include(verdict.text, "boom");
	});

	it("the gate names an unknown-catalog failure and stays red even on exit 0", () => {
		const failed = JSON.stringify({
			error: { kind: "catalog", message: 'No catalog named "nope" in the config (declared: vitest-agent, vitest)' },
		});
		const verdict = checkVerdict(0, failed);
		assert.strictEqual(verdict.code, 1);
		assert.include(verdict.text, "(catalog)");
		assert.include(verdict.text, "No catalog named");
	});

	it("the real config still declares the catalog the sync is scoped to", () => {
		// Positive control: `--catalog` naming an undeclared catalog exits 1 in the CLI.
		const real = readFileSync(fileURLToPath(new URL(`../${PLUGIN_CONFIG}`, import.meta.url)), "utf8");
		assert.include(real, `"${SYNC_CATALOG}": {`);
	});
});

describe("catalog:sync message rendering", () => {
	const moves: CatalogMove[] = [
		{ catalog: "vitest-agent", pkg: "@vitest-agent/spdx", from: "^0.4.0", to: "^0.5.0", peer: "^0.5.0" },
		{ catalog: "vitest-agent", pkg: "@vitest-agent/app", from: "^0.13.0", to: "^0.13.1", peer: "^0.13.0" },
	];

	it("names every package and both of its ranges, sorted", () => {
		const body = renderChangeset(moves);
		assert.include(body, `"${PLUGIN}": patch`);
		assert.include(body, "### Updates 2 catalog:vitest-agent versions");
		// Sorted by package, not by the order the CLI happened to report them.
		assert.isBelow(body.indexOf("@vitest-agent/app"), body.indexOf("@vitest-agent/spdx"));
		assert.include(body, "- `@vitest-agent/app` ^0.13.0 -> ^0.13.1 (peer ^0.13.0)");
		assert.include(body, "- `@vitest-agent/spdx` ^0.4.0 -> ^0.5.0 (peer ^0.5.0)");
	});

	it("keeps the peer range, which the CLI never reports", () => {
		// `lock-minor` derives the peer from the new range rather than moving it
		// independently, so it appears in no CLI output and is read back out of
		// the rewritten literal. A caller reading only the range would miss that
		// app's peer floors the patch it just gained.
		assert.include(renderChangeset(moves), "^0.13.0 -> ^0.13.1 (peer ^0.13.0)");
	});

	it("pluralizes on the count", () => {
		const one = moves.slice(0, 1);
		assert.include(renderChangeset(one), "Updates 1 catalog:vitest-agent version\n");
		assert.include(renderChangeset(moves), "Updates 2 catalog:vitest-agent versions");
	});

	it("drops the peer parenthetical rather than printing undefined", () => {
		const unknown: CatalogMove[] = [
			{ catalog: "vitest-agent", pkg: "@vitest-agent/spdx", from: "^0.4.0", to: "^0.5.0", peer: undefined },
		];
		const body = renderChangeset(unknown);
		assert.include(body, "- `@vitest-agent/spdx` ^0.4.0 -> ^0.5.0");
		assert.notInclude(body, "undefined");
	});

	it("groups a multi-catalog rewrite under one heading each", () => {
		const mixed: CatalogMove[] = [
			...moves,
			{ catalog: "other", pkg: "@vitest-agent/zzz", from: "^1.0.0", to: "^1.1.0", peer: "^1.1.0" },
		];
		const body = renderChangeset(mixed);
		assert.include(body, "### Updates 2 catalog:vitest-agent versions");
		assert.include(body, "### Updates 1 catalog:other version");
	});

	it("renders a commit message with a conventional headline and a blank line", () => {
		const message = renderCommitMessage(moves);
		const [headline, blank] = message.split("\n");
		assert.strictEqual(headline, "chore(pnpm-plugin-vitest-agent): update 2 catalog:vitest-agent versions");
		assert.strictEqual(blank, "", "commitlint requires a blank line before the body");
		assert.include(message, "- @vitest-agent/app ^0.13.0 -> ^0.13.1 (peer ^0.13.0)");
	});

	it("keeps backticks out of the commit body", () => {
		// The commit contract allows at most two inline-code spans in a body, and a
		// per-package list would pass that instantly. The changeset carries the
		// formatted version; the commit carries the plain one.
		assert.notInclude(renderCommitMessage(moves), "`");
	});

	it("headline stays under the 100-character limit for a large rewrite", () => {
		const many: CatalogMove[] = Array.from({ length: 30 }, (_, i) => ({
			catalog: "vitest-agent",
			pkg: `@vitest-agent/package-number-${i}`,
			from: "^0.1.0",
			to: "^0.2.0",
			peer: "^0.2.0",
		}));
		const headline = renderCommitMessage(many).split("\n")[0] ?? "";
		assert.isBelow(headline.length, 100, headline);
	});
});

describe("catalog membership gate", () => {
	it("check fails when a publishable package is absent from the catalog", async () => {
		// The defect this gate exists for: the upgrade CLI walks the LITERAL, so a
		// package that was never added to it is invisible and `--check` reports
		// being in sync. The injected runner returns 0 here precisely to model
		// that — the CLI is green and the catalog is still incomplete.
		const root = makeRoot(catalogConfig(["@vitest-agent/spdx"]));
		addPublishable(root, "@vitest-agent/spdx");
		addPublishable(root, "@vitest-agent/schema-org");

		const code = await check({ ...quiet, root, run: async () => ({ code: 0, stdout: "" }) });

		assert.notStrictEqual(code, 0, "a green CLI must not carry an incomplete catalog to success");
	});

	it("check passes when every publishable package is catalogued", () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/spdx"]));
		addPublishable(root, "@vitest-agent/spdx");

		return check({ ...quiet, root, run: async () => ({ code: 0, stdout: "" }) }).then((code) => {
			assert.strictEqual(code, 0);
		});
	});

	it("the plugin itself is excluded, or the release loop never terminates", async () => {
		// Cataloguing the plugin makes every rewrite bump it, invalidating the
		// catalog and writing another changeset. Its absence IS the termination
		// condition, so discovering it must not read as a gap.
		const root = makeRoot(catalogConfig(["@vitest-agent/spdx"]));
		addPublishable(root, "@vitest-agent/spdx");
		addPublishable(root, PLUGIN);

		assert.strictEqual(await check({ ...quiet, root, run: async () => ({ code: 0, stdout: "" }) }), 0);
	});

	it("the sidecar platform packages are excluded, since no consumer installs one directly", async () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/sidecar"]));
		addPublishable(root, "@vitest-agent/sidecar");
		addPublishable(root, `${PLATFORM_PREFIX}darwin-arm64`);

		assert.strictEqual(await check({ ...quiet, root, run: async () => ({ code: 0, stdout: "" }) }), 0);
	});

	it("sync refuses before writing anything when the catalog is incomplete", async () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/spdx"]));
		addPublishable(root, "@vitest-agent/spdx");
		addPublishable(root, "@vitest-agent/schema-org");
		const run = runner(DRIFTED);

		let message = "";
		try {
			await sync({ ...quiet, root, run });
			assert.fail("sync must refuse an incomplete catalog rather than proceeding");
		} catch (error) {
			message = error instanceof Error ? error.message : String(error);
		}
		assert.include(message, "@vitest-agent/schema-org", "the refusal names the missing package");

		assert.strictEqual(run.calls.length, 0, "the CLI must not run at all on an incomplete catalog");
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)), "a refused sync writes no changeset");
	});

	it("a directory without a manifest is not a package", async () => {
		// Build output survives a branch switch while tracked files do not, so
		// `packages/<name>/` routinely exists holding only `dist/`. Reading straight
		// through would crash the gate with an ENOENT naming a package.json nobody
		// deleted.
		const root = makeRoot(catalogConfig(["@vitest-agent/spdx"]));
		addPublishable(root, "@vitest-agent/spdx");
		mkdirSync(join(root, "packages/leftover-build-output"), { recursive: true });

		assert.strictEqual(await check({ ...quiet, root, run: async () => ({ code: 0, stdout: "" }) }), 0);
	});
});

describe("dependency-ripple bumps", () => {
	/** A release-plan double: writes the plan the real read would. */
	function planRunner(releases: readonly { name: string; newVersion: string; type?: string }[]): StatusRunner {
		return async (outputPath) => {
			writeFileSync(outputPath, JSON.stringify({ releases: releases.map((r) => ({ type: "patch", ...r })) }));
			return { code: 0, stdout: "" };
		};
	}

	it("spots a package the plan bumps that the catalog does not name at that version", () => {
		// The whole defect: `@vitest-agent/sbom` is bumped as a ripple off another
		// package, so no changeset names it and the upgrade CLI never moves it.
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		const mismatches = rippleMismatches(root, new Map([["@vitest-agent/sbom", "0.4.5"]]));
		assert.deepStrictEqual(mismatches, [{ pkg: "@vitest-agent/sbom", from: "^0.1.0", to: "^0.4.5" }]);
	});

	it("says nothing about a package already at its planned version", () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		assert.deepStrictEqual([...rippleMismatches(root, new Map([["@vitest-agent/sbom", "0.1.0"]]))], []);
	});

	it("ignores a package the plan does not release", () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		assert.deepStrictEqual([...rippleMismatches(root, new Map())], []);
	});

	it("check fails on ripple drift even when the upgrade CLI is green", async () => {
		// Both halves matter: the CLI reports success because it resolved every
		// package it can see, and the catalog is still wrong.
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		addPublishable(root, "@vitest-agent/sbom");

		const code = await check({
			...quiet,
			root,
			run: async () => ({ code: 0, stdout: "" }),
			status: planRunner([{ name: "@vitest-agent/sbom", newVersion: "0.4.5" }]),
		});

		assert.notStrictEqual(code, 0, "a green CLI must not carry stale ripple versions to success");
	});

	it("sync rewrites an entry whose body carries a nested field", async () => {
		// The reader scans braces by depth; the writer once searched for the first
		// `}`. They agree only while every body is flat, so a nested field made the
		// writer truncate the entry mid-object — silently, in the file that gates a
		// release. Nothing declares a nested field today, which is why this fixture
		// has to plant one.
		// The nested field must sit BEFORE `range`: a first-`}` slice then ends at
		// meta's brace, so `range`/`peer` fall outside the body the rewrite sees and
		// the sync reports success having changed nothing. A trailing nested field
		// is harmless — the slice boundaries reassemble symmetrically — which is
		// exactly why this fixture is ordered the way it is.
		const config = catalogConfig(["@vitest-agent/sbom"]).replace("{ range:", '{ meta: { note: "nested" }, range:');
		const root = makeRoot(config);
		addPublishable(root, "@vitest-agent/sbom");

		await sync({
			...quiet,
			root,
			run: runner(),
			status: planRunner([{ name: "@vitest-agent/sbom", newVersion: "0.4.5" }]),
		});

		const spec = catalogEntries(root).get("@vitest-agent/sbom") ?? "";
		assert.include(spec, 'range: "^0.4.5"');
		assert.include(spec, 'meta: { note: "nested" }', "the nested field must survive the rewrite");
		assert.include(spec, 'source: "workspace"', "the trailing field must survive the rewrite");
	});

	it("sync rewrites the range and floors the peer patch", async () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		addPublishable(root, "@vitest-agent/sbom");

		await sync({
			...quiet,
			root,
			run: runner(),
			status: planRunner([{ name: "@vitest-agent/sbom", newVersion: "0.4.5" }]),
		});

		const spec = catalogEntries(root).get("@vitest-agent/sbom") ?? "";
		assert.include(spec, 'range: "^0.4.5"');
		// lock-minor floors the peer patch: a caret on 0.x pins the minor, so the
		// peer stays open across the patch line the range just advanced within.
		assert.include(spec, 'peer: "^0.4.0"');
	});

	it("fails the check when the plan runner exits non-zero, carrying its reason", async () => {
		// Every failure of the read is a real fault: no pending changesets is a
		// successful empty plan. A green gate here would leave ripples unchecked.
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		addPublishable(root, "@vitest-agent/sbom");

		await rejects(
			check({
				...quiet,
				root,
				run: async () => ({ code: 0, stdout: "" }),
				status: async () => ({ code: 1, stdout: "fixed mode is not supported" }),
			}),
			/Release plan could not be read: fixed mode is not supported/,
		);
	});

	it("fails the sync before the CLI writes anything when the plan cannot be read", async () => {
		const root = makeRoot(catalogConfig(["@vitest-agent/sbom"]));
		addPublishable(root, "@vitest-agent/sbom");
		const run = runner(catalogConfig(["@vitest-agent/sbom"]).replace("^0.1.0", "^0.2.0"));
		const before = readFileSync(join(root, CONFIG_PATH), "utf8");

		await rejects(
			sync({ ...quiet, root, run, status: async () => ({ code: 1, stdout: "no plan" }) }),
			/Release plan could not be read: no plan/,
		);

		assert.deepStrictEqual(run.calls, []);
		assert.strictEqual(readFileSync(join(root, CONFIG_PATH), "utf8"), before);
		assert.isFalse(existsSync(join(root, CHANGESET_PATH)));
	});

	it("fails when a runner reports success but writes no plan", async () => {
		await rejects(
			releasePlan(makeRoot(catalogConfig([])), async () => ({ code: 0, stdout: "" })),
			/Release plan could not be read/,
		);
	});

	it("fails when the plan is not JSON", async () => {
		await rejects(
			releasePlan(makeRoot(catalogConfig([])), async (outputPath) => {
				writeFileSync(outputPath, "not json");
				return { code: 0, stdout: "" };
			}),
			/Release plan could not be read/,
		);
	});

	it("the default runner plans a real workspace, dropping nothing but none entries", async () => {
		const plan = await releasePlan(fixtureWorkspace("dev-dependent-none"));
		assert.deepStrictEqual([...plan], [["a", "1.2.1"]]);
		const ripple = await releasePlan(fixtureWorkspace("minor-ripple-0x"));
		assert.deepStrictEqual([...ripple].sort(), [
			["a", "0.24.0"],
			["b", "1.0.1"],
		]);
	});

	it("the default runner fails with the read's own message", async () => {
		await rejects(releasePlan(fixtureWorkspace("unknown-package")), /Release plan could not be read: .*names ghost/);
	});
});

/** A catalog literal whose entries carry the given `range` and `peer`, shaped the way the real one is. */
function rangedConfig(entries: Readonly<Record<string, { range: string; peer: string }>>): string {
	const lines = Object.entries(entries)
		.map(
			([name, { range, peer }]) =>
				`\t\t\t\t\t\t"${name}": { range: "${range}", peer: "${peer}", strategy: "lock-minor", source: "workspace" },`,
		)
		.join("\n");
	return `await build({\n\tmeta: {\n\t\tcatalogs: {\n\t\t\t"vitest-agent": {\n\t\t\t\tpackages: {\n${lines}\n\t\t\t\t},\n\t\t\t},\n\t\t},\n\t},\n});\n`;
}

/** The upgrade CLI's `--format json` document naming the moves it made. */
const changedDoc = (moves: ReadonlyArray<{ pkg: string; from: string; to: string }>): string =>
	JSON.stringify({ command: "upgrade", changed: moves.map((move) => ({ catalog: "vitest-agent", ...move })) });

describe("catalog:sync keeps every move since the last release (spencerbeggs/effected#1386)", () => {
	const A = "@vitest-agent/a";
	const B = "@vitest-agent/b";
	const base = { [A]: { range: "^0.1.0", peer: "^0.1.0" }, [B]: { range: "^0.2.0", peer: "^0.2.0" } };
	const aMoved = { ...base, [A]: { range: "^0.1.1", peer: "^0.1.0" } };
	const bothMoved = { ...aMoved, [B]: { range: "^0.3.0", peer: "^0.3.0" } };

	it("a second sync adds its move to the first run's list instead of replacing it", async () => {
		const root = makeRoot(rangedConfig(base));
		await sync({
			...quiet,
			root,
			run: runner(rangedConfig(aMoved), changedDoc([{ pkg: A, from: "^0.1.0", to: "^0.1.1" }])),
		});
		await sync({
			...quiet,
			root,
			run: runner(rangedConfig(bothMoved), changedDoc([{ pkg: B, from: "^0.2.0", to: "^0.3.0" }])),
		});
		const moves = parseChangeset(readFileSync(join(root, CHANGESET_PATH), "utf8"));
		assert.deepStrictEqual(
			moves.map((move) => `${move.pkg} ${move.from} -> ${move.to} (peer ${move.peer})`),
			[`${A} ^0.1.0 -> ^0.1.1 (peer ^0.1.0)`, `${B} ^0.2.0 -> ^0.3.0 (peer ^0.3.0)`],
		);
		assert.include(readFileSync(join(root, CHANGESET_PATH), "utf8"), "### Updates 2 catalog:vitest-agent versions");
	});

	it("a branch syncing over an unreleased list inherited from main merges into it", async () => {
		// main still carries a pending list naming A; the branch's own sync moves only B.
		const root = makeRoot(rangedConfig(aMoved));
		writeFileSync(
			join(root, CHANGESET_PATH),
			renderChangeset([{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.1.1", peer: "^0.1.0" }]),
		);
		await sync({
			...quiet,
			root,
			run: runner(rangedConfig(bothMoved), changedDoc([{ pkg: B, from: "^0.2.0", to: "^0.3.0" }])),
		});
		const listed = parseChangeset(readFileSync(join(root, CHANGESET_PATH), "utf8")).map((move) => move.pkg);
		assert.deepStrictEqual(listed, [A, B]);
	});

	it("a package moved twice keeps its first from and takes the config's current to and peer", () => {
		const current = () => catalogEntries(makeRoot(rangedConfig({ [A]: { range: "^0.3.0", peer: "^0.3.0" } })));
		const merged = mergeMoves(
			[{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.2.0", peer: "^0.2.0" }],
			[{ catalog: "vitest-agent", pkg: A, from: "^0.2.0", to: "^0.3.0", peer: undefined }],
			current,
		);
		assert.deepStrictEqual(merged, [{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.3.0", peer: "^0.3.0" }]);
	});

	it("a move the config has returned to its from drops out of the list", () => {
		const current = () => catalogEntries(makeRoot(rangedConfig({ [A]: { range: "^0.1.0", peer: "^0.1.0" } })));
		const merged = mergeMoves(
			[{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.2.0", peer: "^0.2.0" }],
			[],
			current,
		);
		assert.deepStrictEqual(merged, []);
	});

	it("parseChangeset reads back exactly what renderChangeset writes", () => {
		const moves: CatalogMove[] = [
			{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.1.1", peer: "^0.1.0" },
			{ catalog: "vitest-agent", pkg: B, from: "^0.2.0", to: "^0.3.0", peer: undefined },
		];
		assert.deepStrictEqual(parseChangeset(renderChangeset(moves)), moves);
		assert.deepStrictEqual(parseChangeset(`---\n"${PLUGIN}": patch\n---\n\n## Maintenance\n\n- Synced\n`), []);
	});

	it("parseChangeset reads back ranges that hold spaces, so no move is silently dropped", () => {
		// A widened peer and a bounded range both hold spaces; a `\S+` group skipped the whole line.
		const moves: CatalogMove[] = [
			{ catalog: "vitest-agent", pkg: A, from: "^0.33.0", to: "^0.34.0", peer: "^0.33.0 || ^0.34.0" },
			{ catalog: "vitest-agent", pkg: B, from: ">=0.1.0 <1", to: ">=0.2.0 <1", peer: undefined },
		];
		assert.deepStrictEqual(parseChangeset(renderChangeset(moves)), moves);
	});

	it("check fails on a list whose ranges disagree with the config, and sync repairs it", async () => {
		const root = makeRoot(rangedConfig(bothMoved));
		// A stale list: B's move is missing its newer range, as a hand edit or an old merge leaves it.
		writeFileSync(
			join(root, CHANGESET_PATH),
			renderChangeset([
				{ catalog: "vitest-agent", pkg: A, from: "^0.1.0", to: "^0.1.1", peer: "^0.1.0" },
				{ catalog: "vitest-agent", pkg: B, from: "^0.2.0", to: "^0.2.1", peer: "^0.2.0" },
			]),
		);
		const out: string[] = [];
		const code = await check({
			...quiet,
			root,
			write: (text) => out.push(text),
			run: async () => ({ code: 0, stdout: JSON.stringify({ command: "check", drift: [] }) }),
		});
		assert.notStrictEqual(code, 0);
		assert.match(out.join(""), /catalog-sync\.md disagrees with the catalog config on 1 package/);
		assert.include(out.join(""), `${B}  listed ^0.2.0 -> ^0.2.1`);

		// The config is already current, so the CLI rewrites nothing; the sync still repairs the list.
		const changed = await sync({ ...quiet, root, run: runner() });
		assert.isTrue(changed);
		const repaired = parseChangeset(readFileSync(join(root, CHANGESET_PATH), "utf8"));
		assert.deepStrictEqual(
			staleMoves(repaired, (catalog) => catalogEntries(root, catalog)),
			[],
		);
		assert.deepStrictEqual(
			repaired.map((move) => `${move.pkg} ${move.from} -> ${move.to}`),
			[`${A} ^0.1.0 -> ^0.1.1`, `${B} ^0.2.0 -> ^0.3.0`],
		);
	});
});

describe("catalog:check --local, the push-time gate", () => {
	const SERVED = {
		vitest: { vitest: "^5.1.2", vite: "^8.4.0" },
		"vitest:peers": { vitest: "^5.1.0", vite: "^8.4.0" },
	};
	const yaml = (vitest: string) =>
		`catalogs:\n  vitest:\n    vite: ^8.4.0\n    vitest: ${vitest}\n  vitest:peers:\n    vite: ^8.4.0\n    vitest: ^5.1.0\nconfigDependencies: {}\n`;

	function localRoot(workspace: string): string {
		const root = makeRoot(catalogConfig(["@vitest-agent/plugin"]));
		addPublishable(root, "@vitest-agent/plugin");
		writeFileSync(join(root, "pnpm-workspace.yaml"), workspace);
		return root;
	}

	it("passes when membership holds and the export matches what the plugin serves", async () => {
		const root = localRoot(yaml("^5.1.2"));
		assert.strictEqual(await checkLocal({ root, write: () => {}, served: async () => SERVED }), 0);
	});

	it("fails on a pnpm:up that never reached pnpm-workspace.yaml, naming the package", async () => {
		const root = localRoot(yaml("^5.1.1"));
		const lines: string[] = [];
		const code = await checkLocal({ root, write: (text) => lines.push(text), served: async () => SERVED });
		assert.strictEqual(code, 1);
		assert.include(lines.join(""), "vitest.vitest  served ^5.1.2, pnpm-workspace.yaml ^5.1.1");
		assert.include(lines.join(""), "pnpm pnpm:export");
	});

	it("fails on a missing package without reading the release plan", async () => {
		const root = localRoot(yaml("^5.1.2"));
		addPublishable(root, "@vitest-agent/sdk");
		const lines: string[] = [];
		const code = await checkLocal({ root, write: (text) => lines.push(text), served: async () => SERVED });
		assert.strictEqual(code, 1);
		assert.include(lines.join(""), "@vitest-agent/sdk");
	});

	it("reports an exported catalog absent from the workspace file", () => {
		assert.deepStrictEqual(
			exportDrift(SERVED, () => undefined),
			["  vitest: absent from pnpm-workspace.yaml", "  vitest:peers: absent from pnpm-workspace.yaml"],
		);
	});

	it("reads a quoted package name and stops at the end of the block", () => {
		const root = localRoot(
			'catalogs:\n  vitest:\n    "@vitest/coverage-v8": ^5.1.2\n    vitest: ^5.1.2\n  other:\n    x: ^1.0.0\n',
		);
		assert.deepStrictEqual(workspaceCatalog(root, "vitest"), { "@vitest/coverage-v8": "^5.1.2", vitest: "^5.1.2" });
		assert.isUndefined(workspaceCatalog(root, "missing"));
	});
});
