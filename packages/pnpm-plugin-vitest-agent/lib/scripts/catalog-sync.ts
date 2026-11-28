/**
 * Sync the `vitest-agent` catalog to the family's next release versions.
 *
 * Ported from the effected kit's `lib/scripts/catalog-sync.ts` (spencerbeggs/effected), minus its
 * breaking-floor pass: every `@vitest-agent/*` package is past 1.0 and depends on its siblings
 * through `workspace:*`, so no release can publish a floor that crosses a dependency's breaking line.
 *
 * The CLI is the only writer. `rolldown-pnpm-config upgrade --yes` resolves every
 * `source: "workspace"` entry against the local workspace and rewrites the literal in
 * `lib/configs/pnpm-config.plugin.ts`; this script decides whether that rewrite earns a changeset.
 * Builds never write — an earlier revision of the seam rewrote the config from the build's
 * freeze path, which made a developer's build and every CI build mutate the repo.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodePath from "@effect/platform-node/NodePath";
import { ReleasePlan as ChangesetsPlan } from "@effected/changesets";
import { WorkspaceDiscovery, WorkspaceRoot } from "@effected/workspaces";
import { Effect, Layer } from "effect";

/** One upgrade CLI invocation: its exit code and whatever it wrote to stdout. */
export interface UpgradeResult {
	readonly code: number;
	readonly stdout: string;
}

/** Runs the upgrade CLI. Injectable so tests need no CLI. */
export type UpgradeRunner = (args: readonly string[], cwd: string) => Promise<UpgradeResult>;

/** Options for {@link sync} and {@link check}. */
export interface SyncOptions {
	/** Repository root. Defaults to the root this script ships in. */
	readonly root?: string;
	/** Override the upgrade invocation. Defaults to the real CLI. */
	readonly run?: UpgradeRunner;
	/** Override the release-plan read. Defaults to `@effected/changesets`. */
	readonly status?: StatusRunner;
	/** Where progress and gate output goes. Defaults to stdout; tests pass a sink. */
	readonly write?: (text: string) => void;
}

const defaultWrite = (text: string): void => {
	process.stdout.write(text);
};

/** The package whose build config carries the catalog, and which the changeset bumps. */
export const PLUGIN = "@vitest-agent/pnpm-plugin-vitest-agent";

/** The config file the CLI rewrites, relative to the plugin package. */
export const PLUGIN_CONFIG = "lib/configs/pnpm-config.plugin.ts";

/** The plugin package's directory, relative to the repository root. */
export const PLUGIN_DIR = "packages/pnpm-plugin-vitest-agent";

/** The config file the CLI rewrites, relative to the repository root. */
export const CONFIG_PATH = `${PLUGIN_DIR}/${PLUGIN_CONFIG}`;

/**
 * The one catalog the sync manages, passed to the upgrade CLI as `--catalog` in both modes.
 *
 * @remarks
 * The config also declares `vitest`, the Vitest versions. `--catalog` scopes the walk, so
 * `--yes` rewrites and `--check` reports only this catalog. Vitest entries move only through
 * the user-run `pnpm:up`. An unknown name exits 1 with an `error.kind` of `catalog`.
 */
export const SYNC_CATALOG = "vitest-agent";

/** Fixed name: repeated runs overwrite one changeset rather than accumulating many. */
export const CHANGESET_PATH = ".changeset/catalog-sync.md";

/**
 * Where the commit message is written for the workflow to read.
 *
 * @remarks
 * Untracked and gitignored: the sync's own commit step stages exactly the
 * catalog literal and the changeset, so this file never enters a commit. It
 * exists because the message names the moves, and only this script knows them.
 */
export const COMMIT_MESSAGE_PATH = ".changeset/catalog-sync.commit.txt";

/**
 * Fallback body, used only when the rewrite moved something the CLI did not
 * report — a shape that should not occur, and one worth not crashing over.
 */
const CHANGESET_BODY = `---
"${PLUGIN}": patch
---

## Maintenance

- Synced the \`vitest-agent\` catalog to the current release versions
`;

const DEFAULT_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

const defaultRunner: UpgradeRunner = (args, cwd) =>
	new Promise((resolve, reject) => {
		// stdout is captured because `--format json` puts its document there; stderr is inherited
		// so the CLI's human commentary reaches the terminal live either way. The two
		// modes have two audiences: `--format json` for this script, text for whoever is reading
		// a red check, which is why the gate below prints what it captured.
		const child = spawn("pnpm", ["exec", "rolldown-pnpm-config", ...args], {
			cwd,
			stdio: ["ignore", "pipe", "inherit"],
		});
		let stdout = "";
		child.stdout.setEncoding("utf8");
		child.stdout.on("data", (chunk: string) => {
			stdout += chunk;
		});
		child.on("error", reject);
		// A non-zero exit is the gate reporting drift, not a failure to run.
		child.on("close", (code) => resolve({ code: code ?? 1, stdout }));
	});

/**
 * Read the moved entries out of a `--format json` upgrade document. Reporting only: whether the
 * catalog moved is decided by the config file, which cannot disagree with itself.
 */
function parseChanged(stdout: string): { catalog: string; pkg: string; from: string; to: string }[] {
	try {
		const doc = JSON.parse(stdout) as { changed?: { catalog: string; pkg: string; from: string; to?: string }[] };
		return (doc.changed ?? []).map((entry) => ({ ...entry, to: entry.to ?? "?" }));
	} catch {
		// A non-JSON stdout is not worth failing a completed sync over.
		return [];
	}
}

/** One catalogued version move, with the peer range the rewrite settled on. */
export interface CatalogMove {
	readonly catalog: string;
	readonly pkg: string;
	readonly from: string;
	readonly to: string;
	/** Absent only if the rewritten entry somehow declares no peer. */
	readonly peer: string | undefined;
}

/** The `peer:` range declared by one catalog entry's literal body. */
function peerOf(spec: string): string | undefined {
	return /\bpeer:\s*"([^"]+)"/.exec(spec)?.[1];
}

/**
 * Join the CLI's reported moves to the peer ranges in the rewritten literal.
 *
 * @remarks
 * The CLI reports the `range` move only — its `--format json` names one catalog and
 * says nothing about the peers catalog, because `lock-minor` DERIVES the peer
 * from the new range rather than moving it independently. So the peer is read
 * back out of the file the CLI just wrote, which is also the only account of
 * it that cannot disagree with what ships.
 */
function movesWithPeers(
	root: string,
	changed: readonly { catalog: string; pkg: string; from: string; to: string }[],
): CatalogMove[] {
	const specs = new Map<string, ReadonlyMap<string, string>>();
	return changed.map((entry) => {
		let entries = specs.get(entry.catalog);
		if (entries === undefined) {
			entries = catalogEntries(root, entry.catalog);
			specs.set(entry.catalog, entries);
		}
		const spec = entries.get(entry.pkg);
		return { ...entry, peer: spec === undefined ? undefined : peerOf(spec) };
	});
}

/** `4 catalog:vitest-agent versions`, pluralized. */
function moveSummary(catalog: string, count: number): string {
	return `${count} catalog:${catalog} version${count === 1 ? "" : "s"}`;
}

/** Moves grouped by catalog, each group sorted by package name. */
function byCatalog(moves: readonly CatalogMove[]): [string, CatalogMove[]][] {
	const groups = new Map<string, CatalogMove[]>();
	for (const move of moves) {
		const group = groups.get(move.catalog) ?? [];
		group.push(move);
		groups.set(move.catalog, group);
	}
	return [...groups.entries()]
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([catalog, group]) => [catalog, group.sort((a, b) => (a.pkg < b.pkg ? -1 : a.pkg > b.pkg ? 1 : 0))]);
}

/** `^0.13.0 -> ^0.13.1 (peer ^0.13.0)` — the peer parenthetical is dropped when unknown. */
function moveText(move: CatalogMove): string {
	const peer = move.peer === undefined ? "" : ` (peer ${move.peer})`;
	return `${move.from} -> ${move.to}${peer}`;
}

/**
 * The changeset body for a set of moves.
 *
 * @remarks
 * Names every package and both of its ranges. The previous body said only that
 * the catalog had been synced, which told a reader of the changelog nothing
 * they could check: consumers take their `@vitest-agent/*` ranges from this
 * catalog, so which packages moved and to what IS the release note.
 */
export function renderChangeset(moves: readonly CatalogMove[]): string {
	const sections = byCatalog(moves).map(([catalog, group]) => {
		const heading = `### Updates ${moveSummary(catalog, group.length)}`;
		const lines = group.map((move) => `- \`${move.pkg}\` ${moveText(move)}`);
		return `${heading}\n\n${lines.join("\n")}`;
	});
	return `---\n"${PLUGIN}": patch\n---\n\n## Maintenance\n\n${sections.join("\n\n")}\n`;
}

/** One `### Updates … catalog:<catalog> …` heading, capturing the catalog. */
const SECTION = /^### Updates \d+ catalog:(\S+) versions?$/;
/**
 * One move line as {@link renderChangeset} writes it: `` - `<pkg>` <from> -> <to>[ (peer <peer>)] ``.
 *
 * @remarks
 * Every range may hold spaces (`^0.33.0 || ^0.34.0`, `>=0.1.0 <1`), so none is matched as `\S+`: a line the
 * parser skipped would drop that move on the next sync with no warning, and the stale-list gate would never
 * see it. The ` -> ` and ` (peer ` separators are what split them; a semver range holds neither.
 */
const MOVE_LINE = /^- `([^`]+)` (.+?) -> (.+?)(?: \(peer (.+)\))?$/;

/**
 * The moves an existing `catalog-sync.md` records, read back from its body.
 *
 * @remarks
 * The inverse of {@link renderChangeset}, so a round trip is exact. The fallback body, and any
 * line that is not a move under an `### Updates` heading, contributes nothing.
 */
export function parseChangeset(text: string): CatalogMove[] {
	const moves: CatalogMove[] = [];
	let catalog: string | undefined;
	for (const line of text.split("\n")) {
		const section = SECTION.exec(line);
		if (section !== null) {
			catalog = section[1];
			continue;
		}
		const move = MOVE_LINE.exec(line);
		if (move === null || catalog === undefined) continue;
		const [, pkg, from, to, peer] = move;
		if (pkg === undefined || from === undefined || to === undefined) continue;
		moves.push({ catalog, pkg, from, to, peer });
	}
	return moves;
}

/** The `range:` an entry's literal body declares. */
function rangeOf(spec: string): string | undefined {
	return /\brange:\s*"([^"]+)"/.exec(spec)?.[1];
}

/**
 * The moves the pending changeset should list once `fresh` lands on top of `pending`.
 *
 * @remarks
 * `catalog-sync.md` is the release's running list: every catalog move since the last release, because a release
 * consumes it and a sync before that release must add to it, never replace it (spencerbeggs/effected#1386). A second sync on one branch,
 * or a branch syncing while `main` still carries an unreleased list, used to overwrite the file with its own run's
 * moves alone, so the plugin's changelog under-reported the release while `catalog:check` stayed green.
 *
 * A package already listed keeps its first `from`, the range the last release published. Every listed package
 * takes its `to` and peer from `current`, the config as it now stands, so the list can never disagree with what
 * ships. A move that `current` has returned to its `from` drops out, and so does one whose package left the catalog.
 */
export function mergeMoves(
	pending: readonly CatalogMove[],
	fresh: readonly CatalogMove[],
	current: (catalog: string) => ReadonlyMap<string, string>,
): CatalogMove[] {
	const merged = new Map<string, CatalogMove>();
	for (const move of [...pending, ...fresh]) {
		const key = `${move.catalog}\0${move.pkg}`;
		const first = merged.get(key);
		merged.set(key, first === undefined ? move : { ...move, from: first.from });
	}
	const out: CatalogMove[] = [];
	for (const move of merged.values()) {
		const spec = current(move.catalog).get(move.pkg);
		if (spec === undefined) continue;
		const to = rangeOf(spec) ?? move.to;
		if (to === move.from) continue;
		out.push({ ...move, to, peer: peerOf(spec) });
	}
	return out;
}

/**
 * The listed moves whose `to` or peer no longer match the config, rendered one per line.
 *
 * @remarks
 * A stale list fails the gate the way a stale config does: a changeset whose ranges disagree with the config it
 * ships beside describes a release that is not the one being cut (spencerbeggs/effected#1386).
 */
export function staleMoves(
	listed: readonly CatalogMove[],
	current: (catalog: string) => ReadonlyMap<string, string>,
): string[] {
	const stale: string[] = [];
	for (const move of listed) {
		const spec = current(move.catalog).get(move.pkg);
		const range = spec === undefined ? undefined : rangeOf(spec);
		const peer = spec === undefined ? undefined : peerOf(spec);
		if (range !== move.to || peer !== move.peer) {
			stale.push(
				`  ${move.catalog}.${move.pkg}  listed ${moveText(move)}, config ${range ?? "(absent)"}${peer === undefined ? "" : ` (peer ${peer})`}`,
			);
		}
	}
	return stale;
}

/**
 * The commit message for a set of moves: a conventional-commit headline, a
 * blank line, then one bullet per package.
 *
 * @remarks
 * Deliberately free of backticks — the repo's commit contract allows at most
 * two inline-code spans in a body, and a per-package list would blow past that
 * instantly. The changeset is where the formatted version lives.
 */
export function renderCommitMessage(moves: readonly CatalogMove[]): string {
	const groups = byCatalog(moves);
	const headline =
		groups.length === 1 && groups[0] !== undefined
			? `chore(pnpm-plugin-vitest-agent): update ${moveSummary(groups[0][0], groups[0][1].length)}`
			: `chore(pnpm-plugin-vitest-agent): update ${moves.length} catalog version${moves.length === 1 ? "" : "s"}`;
	const body = groups.flatMap(([catalog, group]) => [
		...(groups.length === 1 ? [] : [`${catalog}:`]),
		...group.map((move) => `- ${move.pkg} ${moveText(move)}`),
	]);
	return `${headline}\n\n${body.join("\n")}\n`;
}

function configFile(root: string): string {
	return join(root, CONFIG_PATH);
}

function readConfig(root: string): string {
	const file = configFile(root);
	if (!existsSync(file)) throw new Error(`no catalog config at ${file}`);
	return readFileSync(file, "utf8");
}

// ── Membership ──────────────────────────────────────────────────────────
//
// The upgrade CLI answers one question: are the versions of the packages the
// catalog ALREADY NAMES current. It never asks whether every publishable
// package is named at all, because it walks the literal rather than the
// workspace. So a package added to the repo and not to the catalog is
// invisible to it, and `--check` reported "in sync" on a tree whose catalog
// was incomplete — a successful-looking answer to a question that was never
// evaluated.
//
// That is how a package reached an effected release branch absent from that
// kit's catalog while its gate stayed green (the case this port inherits), so
// the gate asks the question itself.

/** The catalog whose membership is derived from the workspace. */
const MEMBERSHIP_CATALOG = SYNC_CATALOG;

/** The family's npm scope: the only names membership counts. */
const SCOPE = "@vitest-agent/";

/**
 * The prefix of the per-platform sidecar binaries. They reach a consumer as
 * `optionalDependencies` of `@vitest-agent/sidecar`, never as a direct install,
 * so they are publishable but not catalogued.
 */
export const PLATFORM_PREFIX = "@vitest-agent/sidecar-";

/**
 * The entries a catalog literal declares, by quoted package name, each with its literal body.
 *
 * @remarks
 * Reads the plugin module as SOURCE TEXT, the same way the upgrade CLI does,
 * and for the same reason: the literal must stay inline at the
 * `PnpmConfigPlugin(...)` call site or the CLI's static walk cannot find it.
 * Hoisting it into an exported `const` would make it importable here and
 * invisible to the rewriter, and importing the module would run the plugin
 * factory.
 */
/**
 * The index of the `}` closing the `{` at or after `from`, by depth scan.
 *
 * Shared by the reader (`catalogEntries`) and the writer (`applyRipples`) deliberately:
 * a naive first-`}` search agrees with a depth scan only while every entry body stays
 * flat, and the day one gains a nested field the writer would truncate it mid-entry —
 * silently, against the file that gates a release.
 */
function matchingBrace(source: string, from: number): number {
	const open = source.indexOf("{", from);
	if (open === -1) return -1;
	let depth = 0;
	for (let i = open; i < source.length; i++) {
		if (source[i] === "{") depth++;
		else if (source[i] === "}") {
			depth--;
			if (depth === 0) return i;
		}
	}
	return -1;
}

export function catalogEntries(root: string, catalog: string = MEMBERSHIP_CATALOG): ReadonlyMap<string, string> {
	const source = readConfig(root);
	// A name with a dash or colon is a quoted key; a bare identifier is not.
	const quoted = source.indexOf(`"${catalog}": {`);
	const anchor = quoted !== -1 ? quoted : source.indexOf(`\t${catalog}: {`);
	// An absent catalog yields NO members rather than an error, and the caller is
	// still safe: `missingFromCatalog` subtracts members from the packages it
	// discovers, so a real config that lost its catalog reports every publishable
	// package as missing — loudly — while a fixture that declares no catalog and
	// contains no packages reports nothing. Throwing here instead would couple
	// every test of the version-sync behaviour to a concern it is not exercising.
	if (anchor === -1) return new Map();
	const packagesAt = source.indexOf("packages: {", anchor);
	if (packagesAt === -1) return new Map();

	const open = source.indexOf("{", packagesAt);
	const close = matchingBrace(source, packagesAt);
	if (close === -1) return new Map();

	const body = source.slice(open + 1, close);
	const entries = new Map<string, string>();
	for (const match of body.matchAll(/"(@[^"]+)"\s*:\s*\{/g)) {
		const name = match[1];
		if (name === undefined || match.index === undefined) continue;
		// Capture the entry's own braces so a caller can assert on its VALUES —
		// `strategy` and `source` are policy, and a presence-only check cannot tell
		// a changed policy from an intact one.
		const valueOpen = body.indexOf("{", match.index);
		const valueClose = matchingBrace(body, match.index);
		if (valueClose === -1) continue;
		entries.set(name, body.slice(valueOpen, valueClose + 1));
	}
	return entries;
}

/**
 * The `@vitest-agent/*` names a catalog literal declares.
 *
 * @remarks
 * Only the family's own scope counts as workspace membership.
 */
export function catalogMembers(root: string, catalog: string = MEMBERSHIP_CATALOG): ReadonlySet<string> {
	return new Set([...catalogEntries(root, catalog).keys()].filter((name) => name.startsWith(SCOPE)));
}

/**
 * Every publishable package in the workspace.
 *
 * @remarks
 * Publishability is `publishConfig.access === "public"`, **never**
 * `private === false`: every source manifest in this repo is `private: true`
 * and the bundler's `publishConfig` transform produces the publishable one at
 * build time. A membership check written against `private` classifies the
 * whole family as unpublishable and silently reports an empty set, which passes
 * every comparison it is used in.
 */
export function publishablePackages(root: string): readonly string[] {
	const dir = join(root, "packages");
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

/**
 * Publishable packages the catalog does not name, sorted.
 *
 * @remarks
 * {@link PLUGIN} is excluded deliberately and must stay excluded: cataloguing
 * the plugin makes every rewrite bump it, invalidating the catalog and writing
 * another changeset — a release loop with no termination condition. Its
 * absence IS the termination condition. The sidecar platform packages
 * ({@link PLATFORM_PREFIX}) are excluded because no consumer installs one directly.
 */
export function missingFromCatalog(root: string): readonly string[] {
	const members = catalogMembers(root);
	return publishablePackages(root).filter(
		(name) => name !== PLUGIN && !name.startsWith(PLATFORM_PREFIX) && !members.has(name),
	);
}

/** Human-readable instruction for a gap the CLI cannot close on its own. */
export function membershipFailure(missing: readonly string[]): string {
	return [
		`Catalog is missing ${missing.length} publishable package(s): ${missing.join(", ")}.`,
		"",
		"The upgrade CLI cannot add these: it walks the catalog literal, so a package",
		"that is not already in it is invisible to the sync. Add an entry by hand at the",
		`PnpmConfigPlugin(...) call site in ${CONFIG_PATH}, keeping the literal inline,`,
		'with range and peer at the package\'s next release version, strategy: "lock-minor"',
		'and source: "workspace".',
	].join("\n");
}

// ── Ripple bumps ────────────────────────────────────────────────────────
//
// The upgrade CLI resolves a `source: "workspace"` entry to its next release
// version from the package manifest plus the pending changesets. A package
// that changesets bumps only as a DEPENDENCY RIPPLE has no changeset naming
// it, so the CLI leaves it at its current version and the catalog goes stale
// the moment the release branch bumps it — reliably, on the one branch where
// the catalog matters most (spencerbeggs/effected#542).
//
// `@effected/changesets` computes the true plan, ripples included, and its
// tests hold it to `@changesets/get-release-plan`, so this asks it rather than
// reimplementing changesets' dependency resolution.

/** One package's next release version, as changesets computes it. */
export type ReleasePlan = ReadonlyMap<string, string>;

/**
 * Writes the release plan to `outputPath` as `{ releases: [{ name, type, newVersion }] }`.
 * A non-zero `code` means no plan, with the reason in `stdout`. Injectable so
 * tests need no workspace to plan.
 */
export type StatusRunner = (outputPath: string, cwd: string) => Promise<UpgradeResult>;

const defaultStatusRunner: StatusRunner = (outputPath, cwd) =>
	ChangesetsPlan.read(cwd).pipe(
		Effect.map((plan) => {
			const releases = plan.releases.map(({ name, type, newVersion }) => ({ name, type, newVersion }));
			writeFileSync(outputPath, JSON.stringify({ releases }));
			return { code: 0, stdout: "" };
		}),
		Effect.catch((error) => Effect.succeed({ code: 1, stdout: error.message })),
		Effect.provide(
			WorkspaceDiscovery.layer({ cwd }).pipe(
				Layer.provide(WorkspaceRoot.layer),
				Layer.provideMerge(Layer.merge(NodeFileSystem.layer, NodePath.layer)),
			),
		),
		Effect.runPromise,
	);

/**
 * Every package changesets would release, and the version it would get.
 *
 * @remarks
 * Empty when there are no pending changesets: no changesets means no ripples.
 * Every failure of the read is a real fault, so it rejects rather than answer
 * an empty plan, which would pass the gate with ripples unchecked.
 */
export async function releasePlan(root: string, run: StatusRunner = defaultStatusRunner): Promise<ReleasePlan> {
	const dir = mkdtempSync(join(tmpdir(), "catalog-plan-"));
	const outputPath = join(dir, "status.json");
	try {
		const { code, stdout } = await run(outputPath, root);
		if (code !== 0) throw new Error(stdout === "" ? `the read exited ${code}` : stdout);
		const doc = JSON.parse(readFileSync(outputPath, "utf8")) as {
			releases?: { name: string; newVersion: string; type: string }[];
		};
		const plan = new Map<string, string>();
		for (const release of doc.releases ?? []) {
			// `type: "none"` entries are listed but not released; taking their
			// version would pin the catalog to a version nothing publishes.
			if (release.type !== "none") plan.set(release.name, release.newVersion);
		}
		return plan;
	} catch (error) {
		throw new Error(`Release plan could not be read: ${error instanceof Error ? error.message : String(error)}`);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

/** `lock-minor`: the peer floors the patch, so `0.4.5` advertises `^0.4.0`. */
function peerFor(version: string): string {
	const [major = "0", minor = "0"] = version.split(".");
	return `^${major}.${minor}.0`;
}

/** Catalogued packages whose entry does not name the version the plan would release. */
export function rippleMismatches(
	root: string,
	plan: ReleasePlan,
): readonly { pkg: string; from: string; to: string }[] {
	const mismatches: { pkg: string; from: string; to: string }[] = [];
	for (const [pkg, spec] of catalogEntries(root)) {
		const planned = plan.get(pkg);
		if (planned === undefined) continue;
		const range = /\brange:\s*"([^"]+)"/.exec(spec)?.[1];
		const expected = `^${planned}`;
		if (range !== undefined && range !== expected) mismatches.push({ pkg, from: range, to: expected });
	}
	return mismatches;
}

/**
 * Rewrite each mismatched entry's `range` and `peer` in place.
 *
 * @remarks
 * A targeted per-entry replacement rather than a re-render: the literal is
 * hand-maintained and inline at the `PnpmConfigPlugin(...)` call site, and the
 * upgrade CLI owns rewriting it wholesale. This only touches the two fields of
 * the entries the CLI could not see.
 */
function applyRipples(root: string, mismatches: readonly { pkg: string; from: string; to: string }[]): void {
	if (mismatches.length === 0) return;
	const file = configFile(root);
	let source = readFileSync(file, "utf8");
	for (const { pkg, to } of mismatches) {
		const at = source.indexOf(`"${pkg}": {`);
		if (at === -1) continue;
		const close = matchingBrace(source, at);
		if (close === -1) continue;
		const body = source.slice(at, close);
		const rewritten = body
			.replace(/\brange:\s*"[^"]+"/, `range: "${to}"`)
			.replace(/\bpeer:\s*"[^"]+"/, `peer: "${peerFor(to.slice(1))}"`);
		source = source.slice(0, at) + rewritten + source.slice(close);
	}
	writeFileSync(file, source);
}

/** {@link catalogEntries} per catalog, read once each from the config as it stands. */
function cachedEntries(root: string): (catalog: string) => ReadonlyMap<string, string> {
	const cache = new Map<string, ReadonlyMap<string, string>>();
	return (catalog) => {
		let entries = cache.get(catalog);
		if (entries === undefined) {
			entries = catalogEntries(root, catalog);
			cache.set(catalog, entries);
		}
		return entries;
	};
}

/**
 * Apply the sync. Returns whether it wrote anything.
 *
 * A move is decided by comparing the config file around the CLI invocation rather than by
 * parsing the CLI's output: the file is the artifact that matters, and a diff cannot
 * disagree with it. When it moved, this run's moves are merged into the pending changeset
 * ({@link mergeMoves}). When it did not, the pending changeset is rewritten only if it is
 * stale ({@link staleMoves}), so the gate's remedy repairs it; otherwise nothing is written.
 */
export async function sync(options: SyncOptions = {}): Promise<boolean> {
	const root = options.root ?? DEFAULT_ROOT;
	const run = options.run ?? defaultRunner;
	const write = options.write ?? defaultWrite;

	// Checked BEFORE the CLI runs: a sync that upgrades versions while a package is
	// missing entirely would write a changeset and commit, reporting success for a
	// catalog that is still incomplete. Refusing here keeps "synced" meaning what a
	// reader assumes it means.
	const missing = missingFromCatalog(root);
	if (missing.length > 0) throw new Error(membershipFailure(missing));

	// Read first: the CLI writes the config, and a plan that cannot be read must
	// fail the run before anything has changed.
	const plan = await releasePlan(root, options.status);

	const before = readConfig(root);
	const { code, stdout } = await run(
		["upgrade", PLUGIN_CONFIG, "--yes", "--catalog", SYNC_CATALOG, "--format", "json"],
		join(root, PLUGIN_DIR),
	);
	if (code !== 0) throw new Error(`rolldown-pnpm-config upgrade --yes exited ${code}`);

	const changed = parseChanged(stdout);
	for (const entry of changed) {
		write(`  ${entry.catalog}.${entry.pkg}  ${entry.from} -> ${entry.to}\n`);
	}

	// The CLI cannot see a package bumped only as a dependency ripple, so ask
	// changesets for the real plan and close the gap it leaves.
	const ripples = rippleMismatches(root, plan);
	applyRipples(root, ripples);
	for (const ripple of ripples) {
		write(`  ${SYNC_CATALOG}.${ripple.pkg}  ${ripple.from} -> ${ripple.to}  (ripple)\n`);
	}

	if (readConfig(root) === before) {
		// The config is current, but a pending list can still be stale: hand-edited, or carried over a merge. Rewrite
		// it from the config so the gate's remedy, a sync, actually repairs it (spencerbeggs/effected#1386).
		const changesetFile = join(root, CHANGESET_PATH);
		if (!existsSync(changesetFile)) return false;
		const pending = parseChangeset(readFileSync(changesetFile, "utf8"));
		const current = cachedEntries(root);
		if (staleMoves(pending, current).length === 0) return false;
		const moves = mergeMoves(pending, [], current);
		writeFileSync(changesetFile, moves.length > 0 ? renderChangeset(moves) : CHANGESET_BODY);
		writeFileSync(join(root, COMMIT_MESSAGE_PATH), renderCommitMessage(moves));
		return true;
	}

	// Peers are read AFTER the rewrite, from the file the CLI just wrote.
	const fresh = movesWithPeers(root, [
		...changed,
		...ripples.map((r) => ({ catalog: SYNC_CATALOG, pkg: r.pkg, from: r.from, to: r.to })),
	]);
	// Add to the pending list rather than replace it: it holds every move since the last release (spencerbeggs/effected#1386).
	const changesetFile = join(root, CHANGESET_PATH);
	const pending = existsSync(changesetFile) ? parseChangeset(readFileSync(changesetFile, "utf8")) : [];
	const current = cachedEntries(root);
	const moves = mergeMoves(pending, fresh, current);
	writeFileSync(changesetFile, moves.length > 0 ? renderChangeset(moves) : CHANGESET_BODY);
	writeFileSync(join(root, COMMIT_MESSAGE_PATH), renderCommitMessage(moves));
	return true;
}

/** One drift row of the CLI's `--check --format json` document. */
interface DriftRow {
	readonly catalog: string;
	readonly pkg: string;
	readonly from: string;
	readonly to?: string;
	readonly source: string;
}

/**
 * The gate's verdict on the CLI's `--check --format json` run, with the human text a red check shows.
 *
 * @remarks
 * The run is scoped to {@link SYNC_CATALOG} by `--catalog`, so every drift row is the sync's.
 * A stdout that is not a check document (a crash, or a test double) passes through with the
 * CLI's own code, so no failure is swallowed. An `error` document (`resolution`, or `catalog`
 * for a name the config does not declare) is always red.
 */
export function checkVerdict(code: number, stdout: string): { code: number; text: string } {
	let doc: { command?: string; drift?: DriftRow[]; error?: { kind?: string; message?: string } };
	try {
		doc = JSON.parse(stdout) as typeof doc;
	} catch {
		return { code, text: stdout };
	}
	if (doc.error !== undefined) {
		const message = doc.error.message ?? "unknown error";
		const kind = doc.error.kind === undefined ? "" : ` (${doc.error.kind})`;
		return {
			code: code === 0 ? 1 : code,
			text: `Catalog check failed before drift could be evaluated${kind}: ${message}\n`,
		};
	}
	if (doc.command !== "check" || !Array.isArray(doc.drift)) return { code, text: stdout };
	if (doc.drift.length === 0) return { code: 0, text: "Catalogs are in sync.\n" };
	const rows = doc.drift.map((row) => `  ${row.catalog}.${row.pkg}  ${row.from} -> ${row.to ?? "?"}  (${row.source})`);
	return {
		code: 1,
		text: `Catalog drift detected in ${doc.drift.length} package(s):\n${rows.join("\n")}\nRun \`pnpm catalog:sync\` to apply.\n`,
	};
}

/**
 * Gate mode: report drift and write nothing. Returns 0 in sync and non-zero on drift, for a
 * caller to propagate.
 *
 * The CLI runs with `--format json` so its drift is structured, and the
 * gate renders the rows as text itself: this is what a release gate runs, and the failure message
 * a human reads on a red check should be the drift list, not a blob.
 */
export async function check(options: SyncOptions = {}): Promise<number> {
	const root = options.root ?? DEFAULT_ROOT;
	const run = options.run ?? defaultRunner;
	const write = options.write ?? defaultWrite;
	const result = await run(
		["upgrade", PLUGIN_CONFIG, "--check", "--catalog", SYNC_CATALOG, "--format", "json"],
		join(root, PLUGIN_DIR),
	);
	const { code, text } = checkVerdict(result.code, result.stdout);
	if (text !== "") write(text);

	// The CLI's verdict covers versions only. Membership is this script's to check,
	// and a green CLI over an incomplete catalog is the exact false pass this gate
	// exists to stop: both answers are correct about different questions, and only
	// one of them was being asked.
	const missing = missingFromCatalog(root);
	if (missing.length > 0) {
		write(`${membershipFailure(missing)}\n`);
		return code === 0 ? 1 : code;
	}

	// The pending changeset lists the release's catalog moves; one whose ranges disagree with the config
	// describes a different release than the one being cut (spencerbeggs/effected#1386).
	const changesetFile = join(root, CHANGESET_PATH);
	if (existsSync(changesetFile)) {
		const stale = staleMoves(parseChangeset(readFileSync(changesetFile, "utf8")), cachedEntries(root));
		if (stale.length > 0) {
			write(
				`${CHANGESET_PATH} disagrees with the catalog config on ${stale.length} package(s):\n${stale.join("\n")}\nRun \`pnpm catalog:sync\` to rewrite it from the config.\n`,
			);
			return code === 0 ? 1 : code;
		}
	}

	// Ripple drift is invisible to the CLI for the same reason it is invisible
	// to the sync: no changeset names the package, so its own resolution never
	// moves it. Asking changesets for the plan is what makes this gate honest
	// on a release branch (spencerbeggs/effected#542).
	const ripples = rippleMismatches(root, await releasePlan(root, options.status));
	if (ripples.length > 0) {
		const lines = ripples.map((r) => `  ${r.pkg}  ${r.from} -> ${r.to}`).join("\n");
		write(
			`Catalog is behind on ${ripples.length} dependency-ripple bump(s):\n${lines}\n\nThese carry no changeset of their own, so the upgrade CLI cannot see them. Run \`pnpm catalog:sync\`.\n`,
		);
		return code === 0 ? 1 : code;
	}

	return code;
}

// ── Local gate ──────────────────────────────────────────────────────────
//
// Version drift is not a push-time question: any branch carrying a changeset
// is "behind" until the release PR's Catalog Sync job rewrites the literal. What
// a push CAN break is membership (a new package never added to the literal) and
// the export (a `pnpm:up` whose new Vitest ranges never reached this repo's
// pnpm-workspace.yaml, so the plugin publishes peers the config dependency does
// not serve). `checkLocal` asks those two, offline, against the built pnpmfile.

/** The built pnpmfile, relative to the plugin package: what a consumer's pnpm actually runs. */
export const BUILT_PNPMFILE = "dist/prod/npm/pkg/pnpmfile.mjs";

/** The catalogs `pnpm:export` writes that this repository itself resolves against. */
export const EXPORTED_CATALOGS = ["vitest", "vitest:peers"] as const;

/**
 * One top-level catalog block of the root `pnpm-workspace.yaml`, as a flat map, or
 * `undefined` when the file declares no such block.
 *
 * @remarks
 * The `catalogs:` blocks are plain two-level maps (`  <name>:` then
 * `    <pkg>: <range>`), so a line reader is enough and keeps a YAML parser out of
 * this package's dependencies.
 */
export function workspaceCatalog(root: string, name: string): Record<string, string> | undefined {
	const lines = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split("\n");
	const start = lines.indexOf(`  ${name}:`);
	if (start === -1) return undefined;
	const entries: Record<string, string> = {};
	for (const line of lines.slice(start + 1)) {
		const match = /^ {4}"?([^":]+)"?: (.+)$/.exec(line);
		if (match === null) break;
		const [, pkg, range] = match;
		if (pkg !== undefined && range !== undefined) entries[pkg] = range;
	}
	return entries;
}

/** The catalogs the built pnpmfile serves to an empty consumer config. */
export type ServedReader = (root: string) => Promise<Readonly<Record<string, Readonly<Record<string, string>>>>>;

const defaultServed: ServedReader = async (root) => {
	const file = join(root, PLUGIN_DIR, BUILT_PNPMFILE);
	if (!existsSync(file)) throw new Error(`no built pnpmfile at ${file}; build ${PLUGIN} first`);
	const mod = (await import(pathToFileURL(file).href)) as {
		hooks: { updateConfig(config: object): unknown };
	};
	const config = (await mod.hooks.updateConfig({})) as { catalogs?: Record<string, Record<string, string>> };
	return config.catalogs ?? {};
};

/** Per exported catalog, the packages whose served range differs from pnpm-workspace.yaml. */
export function exportDrift(
	served: Readonly<Record<string, Readonly<Record<string, string>>>>,
	local: (name: string) => Readonly<Record<string, string>> | undefined,
): string[] {
	const rows: string[] = [];
	for (const name of EXPORTED_CATALOGS) {
		const want = served[name] ?? {};
		const have = local(name);
		if (have === undefined) {
			rows.push(`  ${name}: absent from pnpm-workspace.yaml`);
			continue;
		}
		for (const pkg of [...new Set([...Object.keys(want), ...Object.keys(have)])].sort()) {
			if (want[pkg] !== have[pkg]) {
				rows.push(
					`  ${name}.${pkg}  served ${want[pkg] ?? "(absent)"}, pnpm-workspace.yaml ${have[pkg] ?? "(absent)"}`,
				);
			}
		}
	}
	return rows;
}

/** Options for {@link checkLocal}. */
export interface LocalCheckOptions {
	readonly root?: string;
	/** Override the built-pnpmfile read. Defaults to importing the real build. */
	readonly served?: ServedReader;
	readonly write?: (text: string) => void;
}

/**
 * The push-time gate: membership, and that the exported Vitest catalogs match what the
 * built plugin serves. Offline, writes nothing; returns 0 when both hold.
 */
export async function checkLocal(options: LocalCheckOptions = {}): Promise<number> {
	const root = options.root ?? DEFAULT_ROOT;
	const write = options.write ?? defaultWrite;
	let code = 0;
	const missing = missingFromCatalog(root);
	if (missing.length > 0) {
		write(`${membershipFailure(missing)}\n`);
		code = 1;
	}
	const drift = exportDrift(await (options.served ?? defaultServed)(root), (name) => workspaceCatalog(root, name));
	if (drift.length > 0) {
		write(
			`pnpm-workspace.yaml disagrees with the catalogs the plugin serves:\n${drift.join("\n")}\nRun \`pnpm pnpm:export\` (after \`pnpm pnpm:up\`), then rebuild the plugin.\n`,
		);
		code = 1;
	}
	if (code === 0) write("Catalog membership and the exported Vitest catalogs are in sync.\n");
	return code;
}

if (import.meta.main) {
	try {
		if (process.argv.includes("--local")) {
			// The push-time gate: offline, no release plan, no version drift.
			process.exitCode = await checkLocal();
		} else if (process.argv.includes("--check")) {
			// Propagate the gate's verdict: non-zero is drift, and the caller is a CI gate.
			process.exitCode = await check();
		} else {
			const changed = await sync();
			console.log(changed ? `Catalog synced; wrote ${CHANGESET_PATH}` : "Catalog already in sync; nothing written");
		}
	} catch (error) {
		// A membership gap or an unreadable plan is an actionable instruction, not a
		// crash. A stack trace buries the one line telling the reader what to fix.
		process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
		process.exitCode = 1;
	}
}
