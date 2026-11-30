import { Git } from "@effected/git";
import type { FileSystem, Path } from "effect";
import { Effect, Layer, Option } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { AgentContext, RunContext, RunContextService } from "../services/RunContext.js";
import { probeHostMetadataFromEnv } from "../utils/host-metadata.js";

type GitService = (typeof Git)["Service"];

/** Every git failure (not a repository, no `git` on PATH, an unborn HEAD) is "no answer". */
const orNull = <A, E>(effect: Effect.Effect<A, E>): Effect.Effect<A | null> =>
	effect.pipe(Effect.orElseSucceed(() => null));

// A detached HEAD has no `WorkTreeState.branch`; 2.x persisted the literal
// "HEAD" in `git_branch` / `start_git_branch`, so that literal is kept for
// existing rows to compare.
const DETACHED_HEAD = "HEAD";

interface GitReading {
	readonly branch: string | null;
	readonly sha: string | null;
	readonly dirty: boolean | null;
	readonly upstream: string | null;
}

const NO_READING: GitReading = { branch: null, sha: null, dirty: null, upstream: null };

// One `git status --porcelain=v2 --branch` (`Git.workTreeState`) answers the
// branch, `HEAD`, the upstream and whether anything changed. Untracked files
// are read in `normal` mode, as the former bare `git status --porcelain`
// was. A deleted upstream reads `gone: true` and still records its name. An
// unborn branch has no `head`, so it records no sha and, as the former
// `git rev-parse --abbrev-ref HEAD` failure did, no branch either.
const readingOf = (git: GitService, cwd: string): Effect.Effect<GitReading> =>
	git.workTreeState(cwd).pipe(
		Effect.map(
			(state): GitReading => ({
				branch: state.head === undefined ? null : (state.branch ?? DETACHED_HEAD),
				sha: state.head ?? null,
				dirty: state.staged || state.unstaged || state.conflicted || state.untracked,
				upstream: state.upstream?.name ?? null,
			}),
		),
		Effect.orElseSucceed(() => NO_READING),
	);

const toplevelOf = (git: GitService, cwd: string): Effect.Effect<string | null> => orNull(git.repoRoot(cwd));

const captureRunContextEffect = (
	cwd: string,
	git: GitService,
	env: Record<string, string | undefined>,
): Effect.Effect<RunContext> =>
	Effect.gen(function* () {
		const reading = yield* readingOf(git, cwd);
		const gitWorktreeDir = yield* toplevelOf(git, cwd);

		const host = probeHostMetadataFromEnv(env);

		return new RunContext({
			gitBranch: reading.branch,
			gitCommitSha: reading.sha,
			gitDirty: reading.dirty,
			gitUpstream: reading.upstream,
			gitWorktreeDir,
			hostSource: host.source,
			hostValue: host.value,
			hostMetadata: host.metadata,
		});
	});

// Agent context records only the branch, sha and toplevel, and runs on the
// SessionStart / SubagentStart hook path, so it keeps the cheap `rev-parse`
// reads rather than paying for `workTreeState`'s full status walk.
// `currentBranch` fails on an unborn branch, which records `null` as before.
const captureAgentContextEffect = (cwd: string, git: GitService): Effect.Effect<AgentContext> =>
	Effect.gen(function* () {
		return new AgentContext({
			startGitBranch: yield* orNull(git.currentBranch(cwd).pipe(Effect.map(Option.getOrElse(() => DETACHED_HEAD)))),
			startGitCommitSha: yield* orNull(git.revParse(cwd, "HEAD")),
			startWorktreeDir: yield* toplevelOf(git, cwd),
		});
	});

/**
 * Live layer. Requires `ChildProcessSpawner` (provided by
 * `NodeServices.layer` at the entry point), which feeds `@effected/git`'s
 * `Git` for branch / sha / dirty / upstream / toplevel. Every git failure is
 * recorded as `null`. Host metadata comes from `probeHostMetadataFromEnv`
 * over the injected `env` map, captured once when the layer is built.
 *
 * @param env - the environment map to probe (the front end passes `process.env`)
 * @public
 */
export const RunContextLive = (
	env: Record<string, string | undefined>,
): Layer.Layer<RunContextService, never, ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path> =>
	Layer.effect(
		RunContextService,
		Effect.gen(function* () {
			const git = yield* Git;
			return {
				captureRunContext: (cwd: string) => captureRunContextEffect(cwd, git, env),
				captureAgentContext: (cwd: string) => captureAgentContextEffect(cwd, git),
			};
		}),
	).pipe(Layer.provide(Git.layer));

/**
 * Build a Test layer that returns fixed `RunContext` and
 * `AgentContext` values regardless of `cwd`.
 * @public
 */
export const RunContextTest = (fixture: {
	readonly runContext: RunContext;
	readonly agentContext: AgentContext;
}): Layer.Layer<RunContextService, never, never> =>
	Layer.succeed(RunContextService, {
		captureRunContext: () => Effect.succeed(fixture.runContext),
		captureAgentContext: () => Effect.succeed(fixture.agentContext),
	});
