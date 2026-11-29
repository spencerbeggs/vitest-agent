/*
 * The two `package.json` fields vitest-agent reads — `name` and the
 * `repository` URL — over `@effected/package-json`'s shape-lenient
 * `LenientManifest` (strict `JSON.parse` syntax, a malformed field degrades to
 * absence) and its `Repository` model (string and object forms alike). Every
 * engine reader of these fields goes through here, so the project key and the
 * identity source agree on what a manifest says.
 */

import { Repository } from "@effected/package-json";
import { Option, Schema } from "effect";

const decodeRepository = Schema.decodeUnknownOption(Repository.FromValue);

/**
 * The `repository` URL a manifest names, from the string form or the object
 * form's `url`, trimmed, or `null` when there is none (absent, blank, an
 * object with no string `url`, or a value of neither form).
 *
 * npm's shorthand is expanded to the clone URL npm resolves it to through
 * `Repository.gitUrl` (`owner/name` and `github:owner/name` both give
 * `https://github.com/owner/name.git`, `gitlab:` and `bitbucket:` their
 * hosts), so a shorthand keys the same repository its git remote does. A
 * form the model does not recognize is returned as written.
 *
 * @internal
 */
export const repositoryUrlOf = (repository: unknown): string | null => {
	if (repository === undefined) return null;
	const url = Option.match(decodeRepository(repository), {
		onNone: () => "",
		onSome: (repo) => repo.url.trim(),
	});
	if (url.length === 0) return null;
	return Option.match(
		Option.flatMap(decodeRepository(url), (repo) => repo.gitUrl),
		{
			onNone: () => url,
			onSome: (gitUrl) => gitUrl,
		},
	);
};
