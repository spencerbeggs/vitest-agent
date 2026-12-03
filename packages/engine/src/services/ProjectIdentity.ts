import { AppDirs } from "@effected/xdg";
import type { ProjectIdentityError } from "@vitest-agent/sdk";
import type { Effect } from "effect";
import { Context, Result, String as Str } from "effect";
import { identityProjectKey, repositoryIdentityOf } from "../utils/repository-identity.js";

/**
 * Result of a successful identity resolution.
 *
 * - `projectKey` — filesystem-safe single segment for the per-project
 *   data store directory under `$XDG_DATA_HOME/vitest-agent/`.
 * - `canonicalForm` — human-readable form for display in the discovery
 *   registry. Equal to `projectKey` for non-git sources; for git
 *   sources, the original `host/path` shape (with slashes preserved).
 * - `source` — which source matched. Useful for diagnostics and the
 *   `vitest-agent doctor`-style commands.
 * @public
 */
export interface ResolvedIdentity {
	readonly projectKey: string;
	readonly canonicalForm: string;
	readonly source: ProjectIdentitySource;
}
/** @public */
export type ProjectIdentitySource = "explicit" | "toml" | "git-remote" | "package-repository" | "package-name";

/**
 * Per-source candidate values. Each is optional — an absent or empty
 * value causes the resolver to fall through to the next source.
 *
 * The Live layer collects these from real I/O (config file, git
 * subprocess, `package.json` read). Tests pass a literal object.
 * @public
 */
export interface ProjectIdentityCandidates {
	readonly explicit?: string;
	readonly toml?: string;
	readonly gitRemote?: string;
	readonly packageJsonRepoUrl?: string;
	readonly packageJsonName?: string;
}

/**
 * Options accepted by the `ProjectIdentity.resolve` service method.
 *
 * `projectId` is the priority-1 escape hatch — pass when the user has
 * configured `AgentPlugin({ projectId: "..." })` in `vitest.config.ts`.
 * @public
 */
export interface ResolveProjectIdentityOptions {
	readonly projectId?: string;
}

const isUseful = (value: string | undefined): value is string => value !== undefined && Str.hasNonWhitespace(value);

/**
 * The project key a name maps to: `@effected/xdg`'s `AppDirs.segment`, the
 * former `normalizeWorkspaceKey` rules byte for byte. `null` when the name
 * maps to `.` or `..`, which would name a directory outside the data root;
 * the resolver then falls through to the next source.
 */
const keyOf = (name: string): string | null => Result.getOrNull(AppDirs.segment(name));

/**
 * Pure priority resolver. Returns `null` when no candidate produces a
 * usable value — the caller wraps `null` into a tagged error.
 *
 * For non-git sources the `canonicalForm` equals the original
 * (un-normalized) input so the discovery registry can display
 * `@spencerbeggs/vitest-agent` rather than the underscored form. For
 * git sources, `canonicalForm` is the slash-preserving `host/path`
 * repository identity from `@effected/git`'s `GitRemote.identity`.
 * @public
 */
export const resolveProjectIdentityFromCandidates = (
	candidates: ProjectIdentityCandidates,
): ResolvedIdentity | null => {
	if (isUseful(candidates.explicit)) {
		const key = keyOf(candidates.explicit);
		if (key !== null) return { projectKey: key, canonicalForm: candidates.explicit, source: "explicit" };
	}

	if (isUseful(candidates.toml)) {
		const key = keyOf(candidates.toml);
		if (key !== null) return { projectKey: key, canonicalForm: candidates.toml, source: "toml" };
	}

	if (isUseful(candidates.gitRemote)) {
		const identity = repositoryIdentityOf(candidates.gitRemote);
		const key = identity === null ? null : identityProjectKey(identity);
		if (identity !== null && key !== null) {
			return { projectKey: key, canonicalForm: identity, source: "git-remote" };
		}
	}

	if (isUseful(candidates.packageJsonRepoUrl)) {
		const identity = repositoryIdentityOf(candidates.packageJsonRepoUrl);
		const key = identity === null ? null : identityProjectKey(identity);
		if (identity !== null && key !== null) {
			return { projectKey: key, canonicalForm: identity, source: "package-repository" };
		}
	}

	if (isUseful(candidates.packageJsonName)) {
		const key = keyOf(candidates.packageJsonName);
		if (key !== null) return { projectKey: key, canonicalForm: candidates.packageJsonName, source: "package-name" };
	}

	return null;
};

/**
 * Service tag. The Live layer (in `layers/ProjectIdentityLive.ts`)
 * wires up the I/O sources; tests provide a stub that returns a
 * pre-built `ResolvedIdentity`.
 *
 * `resolve` fails with `ProjectIdentityNotResolvableError` when every
 * source is absent or empty, and with `ProjectIdentitySourceError` when a
 * source is present but unusable (a malformed `vitest-agent.config.toml`,
 * an unreadable root `package.json`): a broken config is reported, never
 * silently replaced by the default identity (issue 321).
 * @public
 */
export class ProjectIdentity extends Context.Service<
	ProjectIdentity,
	{
		readonly resolve: (
			workspaceRoot: string,
			options?: ResolveProjectIdentityOptions,
		) => Effect.Effect<ResolvedIdentity, ProjectIdentityError>;
	}
>()("vitest-agent/ProjectIdentity") {}
