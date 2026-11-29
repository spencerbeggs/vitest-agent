/*
 * The repository identity a git remote URL names, and the project key that
 * identity maps to. Both the identity resolver (`ProjectIdentity`) and the
 * synchronous `resolveProjectKeyFromCwd` key a repository through here, so
 * the two agree on which `data.db` a checkout reads.
 */

import { GitRemote } from "@effected/git";
import { AppDirs } from "@effected/xdg";
import { Option, Result } from "effect";

/**
 * The canonical `host/path` identity of the network repository `raw` names,
 * from `@effected/git`'s `GitRemote.identity`: the HTTPS, ssh and scp forms
 * of one repository give one identity, with the port, the userinfo and a
 * trailing `.git` dropped, the host lowercased, and the path lowercased only
 * on github.com, gitlab.com and bitbucket.org. `null` when `raw` names no
 * network repository (a local path, a `file://` URL, text that is no remote).
 *
 * @internal
 */
export const repositoryIdentityOf = (raw: string): string | null =>
	Option.getOrNull(Option.flatMap(GitRemote.parse(raw.trim()), GitRemote.identity));

/**
 * The project key an identity maps to: `host/path` as one filesystem-safe
 * segment (`github.com__owner__name`), through the same `AppDirs.segment`
 * every other key source uses. `null` when no usable segment results.
 *
 * @internal
 */
export const identityProjectKey = (identity: string): string | null => Result.getOrNull(AppDirs.segment(identity));
