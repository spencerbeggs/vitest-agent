// Where a coverage read came from and whether it is still current (issue
// 809). Coverage is an opt-in run, so a read can answer from an old run;
// every coverage tool names that run and says whether the files changed
// after it.

import * as NodeChildProcessSpawner from "@effect/platform-node/NodeChildProcessSpawner";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodePath from "@effect/platform-node/NodePath";
import { Git } from "@effected/git";
import type { CoverageRunSource } from "@vitest-agent/engine";
import { Clock, Effect, FileSystem, Layer, Option, Path, Schema } from "effect";

/**
 * The run a coverage result was read from.
 *
 * @public
 */
export const CoverageSource = Schema.Struct({
	runId: Schema.Finite.annotate({ description: "Id of the coverage run this result was read from." }),
	timestamp: Schema.String.annotate({ description: "ISO-8601 time the coverage run was recorded." }),
	ageSeconds: Schema.Finite.annotate({ description: "Seconds between that run and this call." }),
	scope: Schema.String.annotate({ description: "Scope key the coverage was recorded under." }),
	commit: Schema.optional(Schema.String).annotate({ description: "Commit the run's checkout was at." }),
	branch: Schema.optional(Schema.String),
	dirty: Schema.optional(Schema.Boolean).annotate({
		description: "Whether that checkout had uncommitted changes when the run was recorded.",
	}),
}).annotate({ identifier: "CoverageSource" });
/**
 * The decoded {@link CoverageSource}.
 *
 * @public
 */
export type CoverageSourceType = Schema.Schema.Type<typeof CoverageSource>;

/**
 * Whether the files a coverage result describes changed after its run.
 *
 * @public
 */
export const CoverageFreshness = Schema.Struct({
	status: Schema.Literals(["fresh", "stale", "unknown"]).annotate({
		description:
			"`stale`: files changed after the coverage run, so refresh before acting on the numbers. `fresh`: none did. `unknown`: the run's checkout could not be compared.",
	}),
	changedFiles: Schema.Array(Schema.String).annotate({
		description: "Files changed after the coverage run, relative to the repository root. At most 20.",
	}),
	changedCount: Schema.Finite.annotate({ description: "How many files changed, before the cap." }),
	note: Schema.optional(Schema.String).annotate({
		description: "What to do next when `status` is `stale`, or why it is `unknown`.",
	}),
}).annotate({ identifier: "CoverageFreshness" });
/**
 * The decoded {@link CoverageFreshness}.
 *
 * @public
 */
export type CoverageFreshnessType = Schema.Schema.Type<typeof CoverageFreshness>;

/** Most changed files listed in one result. */
const MAX_CHANGED_FILES = 20;

/** Most candidate files whose modification time is read in one call. */
const MAX_PROBED_FILES = 500;

/** Extensions a coverage provider instruments; a changed doc or lockfile is not stale coverage. */
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/;

/**
 * A file that differs from the run's commit, with the time it last changed.
 * `mtimeMs` is `null` for a file that no longer exists.
 */
export interface ChangedFileProbe {
	readonly path: string;
	readonly mtimeMs: number | null;
}

/**
 * The tool-facing {@link CoverageSource} of a run.
 *
 * @internal
 */
export const describeCoverageSource = (source: CoverageRunSource, nowMs: number): CoverageSourceType => {
	const recordedMs = new Date(source.timestamp).getTime();
	return {
		runId: source.runId,
		timestamp: source.timestamp,
		ageSeconds: Number.isFinite(recordedMs) ? Math.max(0, Math.round((nowMs - recordedMs) / 1000)) : 0,
		scope: source.scopeKey,
		...(source.commitSha !== null && { commit: source.commitSha }),
		...(source.branch !== null && { branch: source.branch }),
		...(source.dirty !== null && { dirty: source.dirty }),
	};
};

/** Whether a repository-relative path names the file a caller asked about. */
const namesFile = (changed: string, wanted: string): boolean =>
	changed === wanted || changed.endsWith(`/${wanted}`) || wanted.endsWith(`/${changed}`);

/**
 * Judge freshness from the files that differ from the run's commit.
 * `probes` is `None` when the checkout could not be compared. A file counts
 * as changed after the run when it was modified after the run's timestamp,
 * or no longer exists: a file edited before a dirty run was measured by it.
 * `filePath` narrows the judgement to one file.
 *
 * @internal
 */
export const judgeCoverageFreshness = (
	source: CoverageRunSource,
	probes: Option.Option<ReadonlyArray<ChangedFileProbe>>,
	filePath?: string,
): CoverageFreshnessType => {
	if (Option.isNone(probes)) {
		return {
			status: "unknown",
			changedFiles: [],
			changedCount: 0,
			note:
				source.worktreeDir === null || source.commitSha === null
					? "The coverage run recorded no git checkout, so later changes cannot be detected. Compare `source.timestamp` with your own edits."
					: "The checkout the coverage run was recorded in could not be read with git. Compare `source.timestamp` with your own edits.",
		};
	}
	const recordedMs = new Date(source.timestamp).getTime();
	const changed = probes.value
		.filter((p) => SOURCE_FILE.test(p.path))
		.filter((p) => filePath === undefined || namesFile(p.path, filePath))
		.filter((p) => p.mtimeMs === null || p.mtimeMs > recordedMs)
		.map((p) => p.path)
		.sort();
	if (changed.length === 0) return { status: "fresh", changedFiles: [], changedCount: 0 };
	const scopeHint = source.scopeKey === "all" ? "" : `, in the same scope (\`${source.scopeKey}\`)`;
	const subject =
		filePath !== undefined
			? "This file changed"
			: `${changed.length} source file${changed.length === 1 ? "" : "s"} changed`;
	return {
		status: "stale",
		changedFiles: changed.slice(0, MAX_CHANGED_FILES),
		changedCount: changed.length,
		note: `${subject} after the coverage run. Run coverage again before acting on these numbers: \`run_tests\` with \`coverage: true\`${scopeHint}.`,
	};
};

/** The Node platform the checkout comparison runs on; bound once so it memoizes. */
const ProbePlatform = Layer.mergeAll(
	Git.layer.pipe(
		Layer.provide(NodeChildProcessSpawner.layer),
		Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer)),
	),
	NodeFileSystem.layer,
	NodePath.layer,
);

/**
 * The files of the run's checkout that differ from the run's commit
 * (tracked changes against it, plus untracked files), each with its
 * modification time. `None` when the run recorded no checkout or git cannot
 * read it.
 */
const probeChangedFiles = (
	source: CoverageRunSource,
): Effect.Effect<Option.Option<ReadonlyArray<ChangedFileProbe>>> => {
	const { worktreeDir, commitSha } = source;
	if (worktreeDir === null || commitSha === null) return Effect.succeed(Option.none());
	return Effect.gen(function* () {
		const git = yield* Git;
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const tracked = yield* git.nameStatus(worktreeDir, { base: commitSha, relative: false, renames: false });
		const untracked = yield* git.untrackedFiles(worktreeDir, { relative: false });
		const paths = [...new Set([...tracked.map((entry) => entry.path), ...untracked])]
			.filter((p) => SOURCE_FILE.test(p))
			.slice(0, MAX_PROBED_FILES);
		const probes = yield* Effect.forEach(
			paths,
			(p) =>
				fs.stat(path.join(worktreeDir, p)).pipe(
					Effect.map((info) => ({
						path: p,
						mtimeMs: Option.match(info.mtime, { onNone: () => null, onSome: (d) => d.getTime() }),
					})),
					Effect.orElseSucceed((): ChangedFileProbe => ({ path: p, mtimeMs: null })),
				),
			{ concurrency: 16 },
		);
		return Option.some<ReadonlyArray<ChangedFileProbe>>(probes);
	}).pipe(
		Effect.provide(ProbePlatform),
		Effect.orElseSucceed(() => Option.none<ReadonlyArray<ChangedFileProbe>>()),
	);
};

/**
 * The `source` and `freshness` a coverage tool attaches to its result.
 *
 * @internal
 */
export const coverageProvenance = (
	source: CoverageRunSource,
	filePath?: string,
): Effect.Effect<{ readonly source: CoverageSourceType; readonly freshness: CoverageFreshnessType }> =>
	Effect.gen(function* () {
		const now = yield* Clock.currentTimeMillis;
		const probes = yield* probeChangedFiles(source);
		return {
			source: describeCoverageSource(source, now),
			freshness: judgeCoverageFreshness(source, probes, filePath),
		};
	});
