#!/bin/bash
# find-cli.sh — the one definition of how plugin code finds the vitest-agent
# CLI. common.sh sources it for the hooks; session/end-record-worker.sh, which
# cannot source the hook library, sources it directly.
#
# House hook-resolution order (never `<pm> exec`, never `npx`): a hook fires
# far more often than a server starts, so a silent multi-second `npx`
# download — or a package-manager dispatch whose behavior depends on which PM
# happens to be installed — is not acceptable on this hot path. Contrast with
# bin/start-mcp.sh, which starts once per session and may fall back to a
# major-pinned `npx` as a last resort.
#
# Resolution order:
#   1. $VITEST_AGENT_CLI_CMD override — word-split by the caller, never quoted
#      as one token. Also the seam every bats test uses to stub the CLI.
#   2. `node_modules/.bin/vitest-agent` in <dir> or the nearest directory above
#      it, no higher than the root of the repository <dir> is in — the bin the
#      `@vitest-agent/plugin` carrier links into every consumer (issue #412).
#      <dir> is a hook's cwd, which follows the session's `cd` and is inherited
#      by a subagent, so it is often a subdirectory (issue #796). Printed as a
#      RELATIVE path, because call sites expand it unquoted after `cd "<dir>"`,
#      so a space in the project path cannot word-split it.
#   3. `vitest-agent` on PATH.
#   4. Fail: return 1 and print nothing. Every call site falls back to its own
#      no-op response — the resolution failing must never block a tool call.
#
#   cli=$(va_cli "$cwd") || { hook_noop; exit 0; }
#   (cd "$cwd" && $cli agent record turn ...)   # unquoted on purpose
va_cli() {
	local dir up=""
	if [ -n "${VITEST_AGENT_CLI_CMD:-}" ]; then
		printf '%s\n' "${VITEST_AGENT_CLI_CMD}"
		return 0
	fi
	# The physical path: `../` is resolved from there, not from a symlink's name.
	dir=$(cd -P "$1" 2>/dev/null && pwd -P) || dir=""
	while [ -n "$dir" ]; do
		if [ -x "$dir/node_modules/.bin/vitest-agent" ]; then
			printf '%s\n' "${up}node_modules/.bin/vitest-agent"
			return 0
		fi
		# A linked worktree's .git is a file, so test existence alone.
		[ ! -e "$dir/.git" ] || break
		dir="${dir%/*}"
		up="../$up"
	done
	if command -v vitest-agent >/dev/null 2>&1; then
		printf '%s\n' "vitest-agent"
		return 0
	fi
	return 1
}
