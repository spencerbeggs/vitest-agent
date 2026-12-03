#!/bin/bash
# PreToolUse hook: test-location advice.
#
# The recommended layout puts tests under <workspace>/src/** or
# <workspace>/__test__/**, outside the helper directories under __test__/.
# A project's own `include` globs decide what Vitest collects, and this hook
# never loads them, so it cannot know whether a path is collected. It only
# tells the agent that a NEW test file sits outside the recommended layout and
# how to check that a project collects it (issue #184 is the failure it guards
# against: a test that sat unrun and nothing said so).
#
# This hook never implements the layout rule. It applies one purely lexical
# prefilter (is the basename shaped like a test file?) and delegates the
# judgement to `vitest-agent agent check-test-path`. Re-deriving the rule here
# in bash would recreate the two-sources-of-truth defect of issue #227.
#
# It never denies (issue #801) and every error path fails open.

set -euo pipefail

# Opt-out. Checked before anything else so a project whose layout differs
# from the recommended one can silence the note without touching the plugin.
# The library still loads first so it consumes stdin and owns the response.
. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
case "${VITEST_AGENT_TEST_LOCATION_HOOK:-}" in
off | 0 | false)
	hook_noop
	exit 0
	;;
esac

. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

tool_name=$(hook_input tool_name)
if [ "$tool_name" != "Write" ]; then
	hook_noop
	exit 0
fi

file_path=$(hook_input tool_input.file_path)
if [ -z "$file_path" ]; then
	hook_noop
	exit 0
fi

# Prefilter: purely lexical, no layout knowledge, no process spawn. The
# overwhelming majority of tool calls leave here at zero cost. Scoping to these
# extensions also keeps the hook off non-Vitest suites — the .bats files under
# plugin/__test__/ are correct where they are.
case "$(basename "$file_path")" in
*.test.ts | *.test.tsx | *.test.js | *.test.jsx | *.spec.ts | *.spec.tsx | *.spec.js | *.spec.jsx) ;;
*)
	hook_noop
	exit 0
	;;
esac

# Only the creation of a new test file is worth a note: that is the moment the
# agent can still choose the path, and an existing file would repeat the note
# on every edit in a project with its own layout. On a host that shows no
# PreToolUse context the note cannot be delivered, so skip the CLI call there.
if [ -e "$file_path" ] || ! hook_supports context; then
	hook_noop
	exit 0
fi

# Resolve the CLI through the shared helper: VITEST_AGENT_CLI_CMD overrides
# (tests, or anyone with the bin on PATH directly), then the project's own
# node_modules/.bin/vitest-agent, then `vitest-agent` on PATH.
cwd=$(hook_input cwd)
[ -n "$cwd" ] || cwd=$(hook_session_dir)
cli_cmd=$(va_cli "$cwd") || {
	hook_noop
	exit 0
}

# Unquoted on purpose — cli_cmd may carry a subcommand and must word-split.
# The `cd "$cwd"` is load-bearing: va_cli returns a RELATIVE node_modules/.bin
# path so a space in the project path cannot break the unquoted expansion.
# shellcheck disable=SC2086
if ! verdict_json=$(cd "$cwd" && $cli_cmd agent check-test-path "$file_path" 2>/dev/null); then
	hook_debug "check-test-path failed for $file_path"
	hook_noop
	exit 0
fi

verdict=$(printf '%s' "$verdict_json" | jq -r '.verdict // ""' 2>/dev/null || echo "")
if [ "$verdict" != "invalid" ]; then
	hook_noop
	exit 0
fi

suggested=$(printf '%s' "$verdict_json" | jq -r '.suggestedPath // ""' 2>/dev/null || echo "")

hook_context "$(printf '<test_location_note>\n%s is outside the recommended test layout (a workspace src/ or __test__/ directory). You may continue: Vitest collects it if a project include glob in the Vitest config matches it.\n\nAfter you write it, run `vitest list %s` to confirm a project collects it. If none does, move it to %s or add the path to a project include.\n</test_location_note>' "$file_path" "$file_path" "$suggested")"
