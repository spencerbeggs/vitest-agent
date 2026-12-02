#!/bin/sh
# start-mcp.sh — plugin MCP server loader, on pluginfinity's server library.
#
# Execs the project's own `node_modules/.bin/vitest-agent-mcp` when it is
# present (the carrier `@vitest-agent/plugin` links that bin into every
# consumer that depends on it — issue #412). The package manager is detected
# only to choose the install-command line in the not-installed message; the
# exec target is never a package-manager dispatch (`pnpm exec` / `yarn run` /
# `bunx`), which adds a dispatch layer and resolves bins differently per PM.
# The last resort is `npx --yes @vitest-agent/mcp@6`, pinned to the major the
# hooks were written for (Decision 30) — deliberately not the library's
# server_exec_bin, which would dispatch through the detected manager.
#
# Zero jq dependency at runtime: the `packageManager` field is read with
# grep/sed. Detection order: packageManager field first, then lockfiles
# (pnpm-lock.yaml, bun.lock, bun.lockb, yarn.lock, package-lock.json); npm is
# the default.
#
# Just before either exec it records what the server will load (issue #461,
# hooks/lib/vitest-agent/server-fingerprint.sh), keyed by the project and this
# pid, which exec hands to the server. install-drift/check.sh compares the
# install against that record, so the baseline always describes the running
# process and a restart (/mcp, /reload-plugins) resets it with no hook firing.
#
# Nothing but the server may write to stdout: it carries the MCP protocol.
# Positional args (e.g. `--noop=1` from the config) pass through verbatim.

set -eu
. "$PLUGINFINITY_LIB/server.sh"

# The user's project. Claude Code starts the server in the project but does not
# reliably pass CLAUDE_PROJECT_DIR, so keep the cwd as its fallback rather than
# server_project_dir's walk up to the git root, which misses a project opened in
# a sub-directory with its own node_modules. A Copilot MCP server starts in the
# plugin root and cannot learn the project (server_project_dir returns 1), so
# fall back to the working directory there.
KNOWN_ROOT=1
if [ "$(server_host)" = claude ]; then
	ROOT="${CLAUDE_PROJECT_DIR:-$(pwd)}"
	export VITEST_AGENT_REPORTER_PROJECT_DIR="$ROOT"
elif ROOT=$(server_project_dir); then
	# Pin the server's data.db key explicitly.
	export VITEST_AGENT_REPORTER_PROJECT_DIR="$ROOT"
else
	ROOT=$(pwd)
	KNOWN_ROOT=0
	server_log "no project directory for the MCP server; using $ROOT"
fi

# record_server — write this server's fingerprint record. Only for a known
# project: the hooks look records up by their project, and a plugin-root cwd
# names none. CLAUDE_CODE_SESSION_ID (set for a Claude Code MCP server, equal
# to the hooks' session_id; measured on Claude Code, 2026-12-02) lets a hook
# pick its own session's server when two share a project. Fails open.
record_server() {
	[ "$KNOWN_ROOT" = 1 ] || return 0
	_fp_lib="$(server_plugin_root)/hooks/lib/vitest-agent/server-fingerprint.sh"
	[ -f "$_fp_lib" ] || {
		server_log "missing $_fp_lib; MCP server fingerprint not recorded"
		return 0
	}
	# shellcheck source=../hooks/lib/vitest-agent/server-fingerprint.sh
	. "$_fp_lib"
	if va_server_record "$ROOT" "$$" "${CLAUDE_CODE_SESSION_ID:-}" 2>/dev/null; then
		server_debug "MCP server fingerprint recorded for pid $$"
	else
		server_debug "no MCP server fingerprint recorded for $ROOT"
	fi
	return 0
}

# detect_pm — prints one of npm/pnpm/yarn/bun. package.json's packageManager
# field wins outright over any lockfile (even a co-present one); otherwise the
# first lockfile present in source order wins; npm is the default.
detect_pm() {
	pm=""
	if [ -f "$ROOT/package.json" ]; then
		pm=$(grep -o '"packageManager"[[:space:]]*:[[:space:]]*"[^"]*"' "$ROOT/package.json" 2>/dev/null |
			sed -E 's/.*:[[:space:]]*"([a-z]+)@.*/\1/') || pm=""
	fi
	case "$pm" in
	npm | pnpm | yarn | bun)
		printf '%s\n' "$pm"
		return
		;;
	esac
	if [ -f "$ROOT/pnpm-lock.yaml" ]; then
		printf '%s\n' "pnpm"
	elif [ -f "$ROOT/bun.lock" ]; then
		printf '%s\n' "bun"
	elif [ -f "$ROOT/bun.lockb" ]; then
		printf '%s\n' "bun"
	elif [ -f "$ROOT/yarn.lock" ]; then
		printf '%s\n' "yarn"
	else
		printf '%s\n' "npm"
	fi
}

# install_line pm — prints the one install command line matching pm.
install_line() {
	case "$1" in
	pnpm) printf '  pnpm add -D @vitest-agent/plugin\n' ;;
	yarn) printf '  yarn add -D @vitest-agent/plugin\n' ;;
	bun) printf '  bun add -d @vitest-agent/plugin\n' ;;
	*) printf '  npm install --save-dev @vitest-agent/plugin\n' ;;
	esac
}

record_server

BIN="$ROOT/node_modules/.bin/vitest-agent-mcp"
if [ -x "$BIN" ]; then
	server_debug "exec $BIN"
	exec "$BIN" "$@"
fi

PM="$(detect_pm)"
server_log "vitest-agent-mcp is not installed in $ROOT; falling back to npx --yes @vitest-agent/mcp@6"
{
	printf 'vitest-agent plugin: vitest-agent-mcp is not installed in this project.\n'
	printf '\n'
	printf 'Detected package manager: %s\n' "$PM"
	printf 'Project directory: %s\n' "$ROOT"
	printf '\n'
	printf 'Install it with:\n'
	install_line "$PM"
	printf '\n'
	printf 'Falling back to `npx --yes @vitest-agent/mcp@6`, which will download it.\n'
} >&2

exec npx --yes @vitest-agent/mcp@6 "$@"
