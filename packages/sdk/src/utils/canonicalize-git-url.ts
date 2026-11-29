const SCHEME_PREFIXES = ["git+ssh://", "git+https://", "ssh://", "https://", "http://"] as const;

const SSH_SHORTHAND_REGEX = /^(?:[\w.-]+@)?([\w.-]+):(.+)$/;

/**
 * Canonicalize a git remote URL.
 *
 * Returns `null` when the input is empty, whitespace-only, or has
 * neither a host nor a path after stripping known prefixes.
 *
 * Steps applied in order:
 *
 * 1. Trim whitespace.
 * 2. If the value starts with `[git+]ssh|https|http://`, strip the
 *    scheme. After stripping, drop any embedded `user@` segment.
 * 3. Otherwise, try the SSH shorthand `user@host:path` pattern; on a
 *    match, rebuild as `host/path` (drop the user).
 * 4. Strip trailing `.git`.
 * 5. Strip trailing `/`.
 * 6. Lowercase the entire string.
 * 7. Reject if the result is empty or has no `/` (no path) — a bare
 *    host like `github.com` is not a project identity.
 *
 * @deprecated No longer what vitest-agent keys a repository by: the engine
 * now derives the project key from `@effected/git`'s `GitRemote.identity`,
 * which drops ports and keeps a self-hosted forge's path case. Use
 * `GitRemote.identity` instead. Removed at the next major.
 * @public
 */
export const canonicalizeGitUrl = (raw: string): string | null => {
	const trimmed = raw.trim();
	if (trimmed.length === 0) return null;

	let value = trimmed;

	const matchedPrefix = SCHEME_PREFIXES.find((prefix) => value.startsWith(prefix));
	if (matchedPrefix !== undefined) {
		value = value.slice(matchedPrefix.length);
		const atIndex = value.indexOf("@");
		const slashIndex = value.indexOf("/");
		if (atIndex !== -1 && (slashIndex === -1 || atIndex < slashIndex)) {
			value = value.slice(atIndex + 1);
		}
	} else {
		const sshMatch = value.match(SSH_SHORTHAND_REGEX);
		if (sshMatch !== null) {
			value = `${sshMatch[1]}/${sshMatch[2]}`;
		}
	}

	if (value.endsWith(".git")) value = value.slice(0, -".git".length);
	if (value.endsWith("/")) value = value.slice(0, -1);
	value = value.toLowerCase();

	if (value.length === 0 || !value.includes("/")) return null;
	const slashIndex = value.indexOf("/");
	if (slashIndex === 0 || slashIndex === value.length - 1) return null;

	return value;
};

/**
 * Convert a (possibly raw) git URL to the filesystem-safe `project_key`
 * form. The canonical `host/path` is mapped 1:1 to `host__path` so it
 * can serve as a single path segment under
 * `$XDG_DATA_HOME/vitest-agent/`.
 *
 * @deprecated Built on {@link canonicalizeGitUrl}, which vitest-agent no
 * longer keys a repository by; the engine maps `@effected/git`'s
 * `GitRemote.identity` to the key instead. Removed at the next major.
 * @public
 */
export const gitUrlToProjectKey = (raw: string): string | null => {
	const canonical = canonicalizeGitUrl(raw);
	if (canonical === null) return null;
	return canonical.replaceAll("/", "__");
};
