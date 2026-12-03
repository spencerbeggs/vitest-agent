/**
 * Normalize a filesystem path to forward-slash separators.
 *
 * Folds backslashes to forward slashes on every platform, so a path
 * `node:path` produced on Windows can be compared against a slash-only
 * pattern or stored as a portable key. On POSIX the call returns its input.
 *
 * Only the separator characters are touched. A caller that needs the
 * platform-native form (for `readFile`, say) keeps the original path.
 */
export function toPosixPath(p: string): string {
	return p.indexOf("\\") === -1 ? p : p.split("\\").join("/");
}
