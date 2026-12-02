# shellcheck shell=sh
# server-fingerprint.sh — what the running vitest-agent MCP server loaded from
# the project's install, and whether that install has moved since (issue #461).
#
# POSIX sh: bin/start-mcp.sh sources it before it execs the server, and
# hooks/lib/vitest-agent/common.sh sources it for the hooks. No jq, no node,
# nothing on stdout but what a function is asked to print.
#
# Why these packages. The server is one long-lived Node process. It loads its
# own graph at boot, and run_tests imports the project's vitest/node into the
# same process. Node keeps every imported module and its per-process realpath
# cache for the life of the process, so the server breaks only when a package
# it has loaded, or will lazily load from, changes on disk under it:
#
#   @vitest-agent/plugin   the carrier that owns the vitest-agent-mcp bin
#   @vitest-agent/mcp      the server, resolved from the carrier
#   @vitest-agent/engine   its platform half, resolved from mcp
#   vitest                 what run_tests imports (a pnpm store rename gives
#                          "Worker forks emitted error" / stale-install)
#   vite                   vitest's peer, loaded in-process, lazy chunks
#
# A lockfile rewrite that moves none of them (a config-dependency bump, a
# devDependency of an unrelated package, a checkout before any install)
# changes nothing the server holds, so it is not a change here.
#
# Each package is recorded as one tab-separated line:
#
#   pkg <name> <version> <links> <realpath>
#
# - realpath: under pnpm and bun's isolated layout it encodes the version and
#   the peer set, so a store rename shows here.
# - version: under a hoisted npm, yarn or bun layout an upgrade rewrites the
#   same path, so only the version shows it. A same-version reinstall writes
#   the same files and is not a change.
# - links: a checksum of the symlinks in the package's own node_modules, or
#   "-" when it has none. Only a workspace-linked package has them (this
#   repository's dogfood setup, where the bin runs workspace source and a kit
#   bump repoints packages/mcp/node_modules/@effected/*); a pnpm store
#   package's dependencies are its siblings, already covered by its realpath.
#
# The launcher writes a record per server process before it execs:
#
#   <state>/mcp-server/<project key>/<pid>          "session <id>", then pkg lines
#   <state>/mcp-server/<project key>/<pid>.warned   the drift last warned about
#
# exec keeps the pid, so <pid> is the server's; a record whose pid is gone is
# a server that has exited, and is removed. A restart (/mcp, /reload-plugins,
# a new session) writes a fresh record, which is how a warning clears itself.

# The plugin's data directory: the host's plugin data dir when it hands one
# over, else a vitest-agent directory under the user's XDG state home.
va_state_dir() {
	printf '%s\n' "${CLAUDE_PLUGIN_DATA:-${COPILOT_PLUGIN_DATA:-${XDG_STATE_HOME:-$HOME/.local/state}/vitest-agent}}"
}

# A literal tab: BSD sed reads no \t escape.
_va_fp_tab=$(printf '\t')

# The physical path of directory $1, or fail.
_va_fp_real() { (cd -P -- "$1" 2>/dev/null && pwd -P); }

# va_pkg_dir <from-dir> <package>: the real directory Node would load
# <package> from, starting at <from-dir> and trying each ancestor's
# node_modules in turn (pnpm siblings, npm nesting and hoisting, a workspace
# link). Fails when it resolves nowhere.
va_pkg_dir() {
	_va_fp_d=$1
	while [ -n "$_va_fp_d" ]; do
		case "$_va_fp_d" in
		*/node_modules) ;;
		*)
			if [ -f "$_va_fp_d/node_modules/$2/package.json" ]; then
				_va_fp_real "$_va_fp_d/node_modules/$2"
				return
			fi
			;;
		esac
		[ "$_va_fp_d" != / ] || return 1
		_va_fp_d=${_va_fp_d%/*}
		[ -n "$_va_fp_d" ] || _va_fp_d=/
	done
	return 1
}

# The top-level "version" of <dir>/package.json, or "?".
_va_fp_version() {
	_va_fp_v=$(sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$1/package.json" 2>/dev/null | head -n 1) || _va_fp_v=""
	printf '%s\n' "${_va_fp_v:-?}"
}

# A checksum of the symlink targets in <dir>/node_modules (one scope level
# deep), or "-" when there are none.
_va_fp_links() {
	[ -d "$1/node_modules" ] || {
		printf '%s\n' -
		return 0
	}
	_va_fp_l=$( (cd "$1/node_modules" 2>/dev/null && ls -l . @*/ 2>/dev/null) | sed -n 's/^l.* \([^ ][^ ]* -> .*\)$/\1/p; /:$/p') || _va_fp_l=""
	case "$_va_fp_l" in
	*" -> "*) printf '%s\n' "$_va_fp_l" | cksum | sed 's/ .*//' ;;
	*) printf '%s\n' - ;;
	esac
}

# One pkg line for <name> at real directory <dir>.
_va_fp_line() {
	printf 'pkg\t%s\t%s\t%s\t%s\n' "$1" "$(_va_fp_version "$2")" "$(_va_fp_links "$2")" "$2"
}

# va_server_packages <project-dir>: a pkg line for each package above that
# resolves from the project, in a fixed order. Prints nothing when none does.
va_server_packages() {
	_va_fp_p=$1
	_va_fp_carrier=$(va_pkg_dir "$_va_fp_p" @vitest-agent/plugin) || _va_fp_carrier=""
	[ -z "$_va_fp_carrier" ] || _va_fp_line @vitest-agent/plugin "$_va_fp_carrier"
	_va_fp_mcp=$(va_pkg_dir "${_va_fp_carrier:-$_va_fp_p}" @vitest-agent/mcp) || _va_fp_mcp=""
	if [ -n "$_va_fp_mcp" ]; then
		_va_fp_line @vitest-agent/mcp "$_va_fp_mcp"
		_va_fp_engine=$(va_pkg_dir "$_va_fp_mcp" @vitest-agent/engine) || _va_fp_engine=""
		[ -z "$_va_fp_engine" ] || _va_fp_line @vitest-agent/engine "$_va_fp_engine"
	fi
	_va_fp_vitest=$(va_pkg_dir "$_va_fp_p" vitest) || _va_fp_vitest=""
	if [ -n "$_va_fp_vitest" ]; then
		_va_fp_line vitest "$_va_fp_vitest"
		_va_fp_vite=$(va_pkg_dir "$_va_fp_vitest" vite) || _va_fp_vite=""
		[ -z "$_va_fp_vite" ] || _va_fp_line vite "$_va_fp_vite"
	fi
	return 0
}

# va_server_record_dir <project-dir>: the directory holding this project's
# server records, keyed by a checksum of the project's physical path.
va_server_record_dir() {
	_va_fp_rp=$(_va_fp_real "$1") || return 1
	printf '%s/mcp-server/%s\n' "$(va_state_dir)" "$(printf '%s' "$_va_fp_rp" | cksum | sed 's/ .*//')"
}

# Remove the records in <record-dir> whose server process has exited.
_va_fp_prune() {
	for _va_fp_f in "$1"/*; do
		[ -f "$_va_fp_f" ] || continue
		_va_fp_pid=${_va_fp_f##*/}
		case "$_va_fp_pid" in '' | *[!0-9]*) continue ;; esac
		kill -0 "$_va_fp_pid" 2>/dev/null || rm -f "$_va_fp_f" "$_va_fp_f.warned" 2>/dev/null || :
	done
	return 0
}

# va_server_record <project-dir> <pid> [session-id]: record what the server
# about to run as <pid> will load. Fails (writing nothing) when the state dir
# is not writable or no package resolves.
va_server_record() {
	_va_fp_dir=$(va_server_record_dir "$1") || return 1
	_va_fp_pkgs=$(va_server_packages "$1")
	[ -n "$_va_fp_pkgs" ] || return 1
	mkdir -p "$_va_fp_dir" 2>/dev/null || return 1
	_va_fp_prune "$_va_fp_dir"
	_va_fp_tmp="$_va_fp_dir/.$2.$$"
	{
		printf 'session\t%s\n' "${3:-}"
		printf '%s\n' "$_va_fp_pkgs"
	} >"$_va_fp_tmp" 2>/dev/null || {
		rm -f "$_va_fp_tmp" 2>/dev/null
		return 1
	}
	rm -f "$_va_fp_dir/$2.warned" 2>/dev/null
	mv -f "$_va_fp_tmp" "$_va_fp_dir/$2" 2>/dev/null
}

# va_server_record_find <project-dir> [session-id]: print the record of the
# live server this session talks to: the one its launcher wrote under the same
# session id, else the newest live one for the project (after /clear the
# session id changes but the server keeps running). Fails when there is none.
va_server_record_find() {
	_va_fp_dir=$(va_server_record_dir "$1") || return 1
	[ -d "$_va_fp_dir" ] || return 1
	_va_fp_prune "$_va_fp_dir"
	_va_fp_newest=""
	for _va_fp_f in "$_va_fp_dir"/*; do
		[ -f "$_va_fp_f" ] || continue
		case "${_va_fp_f##*/}" in '' | *[!0-9]*) continue ;; esac
		if [ -n "${2:-}" ] && [ "$(sed -n "s/^session${_va_fp_tab}//p" "$_va_fp_f" 2>/dev/null | head -n 1)" = "$2" ]; then
			printf '%s\n' "$_va_fp_f"
			return 0
		fi
		if [ -z "$_va_fp_newest" ] || [ "$_va_fp_f" -nt "$_va_fp_newest" ]; then
			_va_fp_newest=$_va_fp_f
		fi
	done
	[ -n "$_va_fp_newest" ] || return 1
	printf '%s\n' "$_va_fp_newest"
}
