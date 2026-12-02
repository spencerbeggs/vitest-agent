# shellcheck shell=bash
# Shared setup for the vitest-agent plugin's bats suites.
#
# Every suite runs the BUILT scripts under builds/<target>/ through
# pluginfinity's bats helper, once per target, so run `pluginfinity build`
# first. `run_hook` runs a hook the way its host runs it: under `env -i`, with
# the built entry's environment, HOME and XDG_STATE_HOME inside
# $BATS_TEST_TMPDIR, and Copilot hooks started from the plugin root.

load "$BATS_TEST_DIRNAME/../node_modules/pluginfinity/bats/pluginfinity.bash"

# Both hosts this plugin builds for.
VA_TARGETS=(claude copilot)

# The test's project directory (pluginfinity's shared one).
va_project() { _pf_project_dir; }

# va_fx <fixture> [overrides-json]: render __test__/fixtures/<fixture> with its
# __PROJECT__ placeholder set to the test project, merge the overrides, and
# print the path of the rendered copy. A fixture's tool_use_id gets a unique
# suffix per rendering, as every real tool call has its own id (a hook that
# claims a call with va_claim_call acts once per id); an override sets it
# exactly.
va_fx() {
	local name=$1 overrides=${2:-} out
	[ -n "$overrides" ] || overrides='{}'
	out="$BATS_TEST_TMPDIR/fx-${name%.json}-$RANDOM.json"
	sed "s|__PROJECT__|$(va_project)|g" "$BATS_TEST_DIRNAME/fixtures/$name" |
		jq --argjson o "$overrides" --arg n "$RANDOM$RANDOM" \
			'(if has("tool_use_id") then .tool_use_id += "-" + $n else . end) + $o' >"$out"
	printf '%s\n' "$out"
}

# va_stub_cli [case-body]: write a fake `vitest-agent` that appends its argv to
# $VA_CAPTURE and then runs the optional case body (a bash `case "$*" in ...`
# arm list), and print its path. Hooks reach it through the
# VITEST_AGENT_CLI_CMD override, the first rung of their CLI resolution.
va_stub_cli() {
	local body=${1:-}
	mkdir -p "$BATS_TEST_TMPDIR/stubs"
	VA_CAPTURE="$BATS_TEST_TMPDIR/argv"
	: >"$VA_CAPTURE"
	VA_STUB="$BATS_TEST_TMPDIR/stubs/vitest-agent"
	{
		printf '#!/bin/bash\n'
		printf 'echo "$*" >> %q\n' "$VA_CAPTURE"
		if [ -n "$body" ]; then
			printf 'case "$*" in\n%s\nesac\n' "$body"
		fi
		printf 'exit 0\n'
	} >"$VA_STUB"
	chmod +x "$VA_STUB"
}

# va_hook <target> <script> <fixture-path> [run_hook options / VAR=value...]:
# run_hook with the CLI stub wired in and the plugin's data dir pinned under
# the test's temp dir on both hosts.
va_hook() {
	local target=$1 script=$2 fixture=$3
	shift 3
	run_hook "$target" "$script" "$fixture" \
		VITEST_AGENT_CLI_CMD="$VA_STUB" \
		CLAUDE_PLUGIN_DATA="$BATS_TEST_TMPDIR/data" \
		COPILOT_PLUGIN_DATA="$BATS_TEST_TMPDIR/data" \
		"$@"
}

# Captured CLI calls.
va_argv_count() { wc -l <"$VA_CAPTURE" | tr -d ' '; }
va_argv_nth() { sed -n "${1}p" "$VA_CAPTURE"; }
va_argv_grep() { grep -- "$1" "$VA_CAPTURE" | head -n1 || true; }
va_argv_reset() { : >"$VA_CAPTURE"; }

# va_decision <target>: the permission decision in $output, or "none".
va_decision() {
	case "$1" in
	claude) printf '%s' "$output" | jq -r '.hookSpecificOutput.permissionDecision // "none"' ;;
	copilot) printf '%s' "$output" | jq -r '.permissionDecision // "none"' ;;
	esac
}

# va_reason <target>: the permission decision reason in $output.
va_reason() {
	case "$1" in
	claude) printf '%s' "$output" | jq -r '.hookSpecificOutput.permissionDecisionReason // ""' ;;
	copilot) printf '%s' "$output" | jq -r '.permissionDecisionReason // ""' ;;
	esac
}

# va_context <target>: the additional context in $output, or "".
va_context() {
	case "$1" in
	claude) printf '%s' "$output" | jq -r '.hookSpecificOutput.additionalContext // ""' ;;
	copilot) printf '%s' "$output" | jq -r '.additionalContext // ""' ;;
	esac
}

# va_updated_input <target>: the replacement tool input in $output, or "null".
va_updated_input() {
	case "$1" in
	claude) printf '%s' "$output" | jq -c '.hookSpecificOutput.updatedInput // null' ;;
	copilot) printf '%s' "$output" | jq -c '.modifiedArgs // null' ;;
	esac
}

# va_session_env <NAME=value...>: write a --session-env seed file and print it.
va_session_env() {
	local file="$BATS_TEST_TMPDIR/session-$RANDOM.env" pair
	: >"$file"
	for pair in "$@"; do
		printf '%s\n' "$pair" >>"$file"
	done
	printf '%s\n' "$file"
}

# --- a fake install under a running MCP server (issue #461) -----------------
# The install-drift hook compares the project's install against the record the
# MCP launcher wrote before it exec'd the server. These helpers build a
# pnpm-shaped install in the test project and start the BUILT launcher in the
# background with a bin that stays alive, so the record names a live pid.

# va_fp_project: the test project's physical path.
va_fp_project() { (cd "$(va_project)" && pwd -P); }

# va_fp_pkg <real-dir> <name> <version>: a package directory with a manifest.
va_fp_pkg() {
	mkdir -p "$1"
	printf '{\n  "name": "%s",\n  "version": "%s"\n}\n' "$2" "$3" >"$1/package.json"
}

# va_fp_link <node_modules-dir> <name> <target>: link <name> to <target>.
va_fp_link() {
	mkdir -p "$(dirname "$1/$2")"
	ln -sfn "$3" "$1/$2"
}

# va_fp_install [vitest-store-key] [vitest-version]: a pnpm layout holding the
# carrier, mcp and engine as store siblings, and vitest with vite as its
# sibling. A different store key is a peer-set rename of vitest's directory.
va_fp_install() {
	local key=${1:-vitest@5.1.2_peers1} ver=${2:-5.1.2} p nm store
	p=$(va_fp_project)
	nm="$p/node_modules"
	store="$nm/.pnpm"
	rm -rf "$store"/vitest@* "$nm/vitest"
	va_fp_pkg "$store/@vitest-agent+plugin@6.3.2/node_modules/@vitest-agent/plugin" @vitest-agent/plugin 6.3.2
	va_fp_pkg "$store/@vitest-agent+mcp@6.4.3/node_modules/@vitest-agent/mcp" @vitest-agent/mcp 6.4.3
	va_fp_pkg "$store/@vitest-agent+engine@4.0.1/node_modules/@vitest-agent/engine" @vitest-agent/engine 4.0.1
	va_fp_link "$store/@vitest-agent+plugin@6.3.2/node_modules" @vitest-agent/mcp "../../../@vitest-agent+mcp@6.4.3/node_modules/@vitest-agent/mcp"
	va_fp_link "$store/@vitest-agent+mcp@6.4.3/node_modules" @vitest-agent/engine "../../../@vitest-agent+engine@4.0.1/node_modules/@vitest-agent/engine"
	va_fp_link "$nm" @vitest-agent/plugin "../.pnpm/@vitest-agent+plugin@6.3.2/node_modules/@vitest-agent/plugin"
	va_fp_pkg "$store/vite@8.4.1/node_modules/vite" vite 8.4.1
	va_fp_pkg "$store/$key/node_modules/vitest" vitest "$ver"
	va_fp_link "$store/$key/node_modules" vite "../../vite@8.4.1/node_modules/vite"
	va_fp_link "$nm" vitest ".pnpm/$key/node_modules/vitest"
	mkdir -p "$nm/.bin"
	printf '#!/bin/sh\nexec sleep 120\n' >"$nm/.bin/vitest-agent-mcp"
	chmod +x "$nm/.bin/vitest-agent-mcp"
}

# va_fp_serve <target> [session-id]: start the built launcher the way the host
# does (Claude Code: from the project, CLAUDE_PROJECT_DIR and
# CLAUDE_CODE_SESSION_ID set; Copilot: from the plugin root, nothing naming
# the project), leave the server running, and set VA_FP_PID to its pid. On
# Claude Code, wait until its record is written.
va_fp_serve() {
	local t=$1 session=${2:-test-session-id-bats-001} p i extra=()
	p=$(va_fp_project)
	[ "$t" = claude ] && extra=(CLAUDE_PROJECT_DIR="$p" CLAUDE_CODE_SESSION_ID="$session")
	(
		if [ "$t" = claude ]; then cd "$p"; else cd "$PLUGIN_DIR/builds/copilot"; fi
		exec env -i PATH="/usr/bin:/bin" HOME="$BATS_TEST_TMPDIR/home" \
			XDG_STATE_HOME="$BATS_TEST_TMPDIR/state" PLUGINFINITY_HOST="$t" PLUGINFINITY_PLUGIN=vitest-agent \
			PLUGINFINITY_LIB="$PLUGIN_DIR/builds/$t/lib/pluginfinity" \
			CLAUDE_PLUGIN_DATA="$BATS_TEST_TMPDIR/data" COPILOT_PLUGIN_DATA="$BATS_TEST_TMPDIR/data" \
			${extra[@]+"${extra[@]}"} sh "$PLUGIN_DIR/builds/$t/bin/start-mcp.sh" --noop=1
	) </dev/null >/dev/null 2>&1 3>&- &
	VA_FP_PID=$!
	printf '%s\n' "$VA_FP_PID" >>"$BATS_TEST_TMPDIR/servers"
	[ "$t" = claude ] || return 0
	for i in $(seq 1 100); do
		[ -n "$(va_fp_record "$VA_FP_PID")" ] && return 0
		sleep 0.05
	done
	echo "the launcher wrote no record for pid $VA_FP_PID" >&2
	return 1
}

# va_fp_record <pid>: the record file of server <pid>, if there is one.
va_fp_record() {
	local f
	for f in "$BATS_TEST_TMPDIR"/data/mcp-server/*/"$1"; do
		[ -f "$f" ] && printf '%s\n' "$f"
	done
	return 0
}

# va_fp_stop [pid]: stop one server, or every server this test started.
va_fp_stop() {
	local pid
	if [ -n "${1:-}" ]; then
		kill "$1" 2>/dev/null || true
		wait "$1" 2>/dev/null || true
		return 0
	fi
	[ -f "$BATS_TEST_TMPDIR/servers" ] || return 0
	while read -r pid; do
		kill "$pid" 2>/dev/null || true
		wait "$pid" 2>/dev/null || true
	done <"$BATS_TEST_TMPDIR/servers"
	rm -f "$BATS_TEST_TMPDIR/servers"
}
