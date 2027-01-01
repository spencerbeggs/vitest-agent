#!/bin/bash
# PostToolUse and PostToolUseFailure hook (scoped to
# agent_type=vitest-agent:tdd-task). Records tdd_artifacts rows reflecting
# what the orchestrator just did:
#  - Bash test run / run_tests MCP call -> test_passed_run / test_failed_run
#  - Edit/Write to *.test.* -> test_written
#  - Edit/Write to anything else -> code_written
#  - Bash that changed a *.test.* file -> a file_edit turn and test_written
#
# Claude Code sends a Bash command that exits non-zero, which every red test
# run does, as PostToolUseFailure and not as PostToolUse, so the hook is
# registered for both.
#
# Per Decision D7, only hooks write artifacts; the agent never does.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

agent_type=$(hook_input agent_type)
if ! va_is_tdd_agent "$agent_type"; then
	hook_noop
	exit 0
fi

chat_id=$(hook_input session_id)
cwd=$(hook_input cwd)
tool_name=$(hook_input tool_name)

hook_debug "session_id=$chat_id tool=$tool_name cwd=$cwd"

if [ -z "$chat_id" ] || [ -z "$cwd" ]; then
	hook_noop
	exit 0
fi

cli=$(va_cli "$cwd") || {
	hook_noop
	exit 0
}

recorded_at=$(va_now)

# Issue #144 escape hatch: when the subagent's environment carries an explicit
# TDD task id (set for a detached session where neither the parent-session
# walk nor the conversation_id fallback resolves the right task), pass it
# through so `record tdd-artifact` bypasses chat-id -> session -> task
# resolution entirely. Ambient only: it is a deliberate per-dispatch override,
# not a session-env name.
tdd_task_id_arg=""
if [ -n "${VITEST_AGENT_TDD_TASK_ID:-}" ]; then
	tdd_task_id_arg="--tdd-task-id $VITEST_AGENT_TDD_TASK_ID"
fi

# find_test_case [call-start]: for the run that $kind describes, backfill test_cases.created_turn_id
# (BUG-2) and set test_case_args to the `--test-case-id <id>` this run's
# artifact cites (BUG-1), or to nothing.
#
# The CLI answers for the latest stored run, which need not be this call's: a
# mistyped file name, or `tsc && vitest run` stopping at tsc, stores none. So
# return 1 when the latest run is older than the call, because no test ran. A
# failed run cites only a test that failed.
#
# A shell call's exit code can hide the result (`vitest run | tail`), so for
# one that exits zero the stored run decides: a failed run sets $kind to
# test_failed_run, and an interrupted one returns 1.
#
# A CLI from before `latestRunAt` can vouch for neither. A failed shell run
# then cites nothing, and the other runs cite the latest test case.
find_test_case() {
	local since=${1:-} out err rc run_at id
	test_case_args=()
	# Capture stderr separately (not 2>&1) so pnpm's stderr notices don't
	# corrupt the JSON the jq below parses.
	err=$(mktemp)
	out=$(cd "$cwd" && $cli agent record test-case-turns \
		--chat-id "$chat_id" 2>"$err") || {
		rc=$?
		hook_log "record test-case-turns rc=$rc cc=$chat_id: $(cat "$err")"
	}
	rm -f "$err"
	hook_debug "record test-case-turns: $out"
	[ -n "$out" ] || return 0
	run_at=$(printf '%s' "$out" | jq -r '.latestRunAt // empty' 2>/dev/null || true)
	# Both are UTC ISO 8601; the first 19 characters are the whole seconds.
	if [ -n "$since" ] && [ -n "$run_at" ] && [[ "${run_at:0:19}" < "${since:0:19}" ]]; then
		return 1
	fi
	if [ -n "$since" ] && [ "$kind" = test_passed_run ]; then
		case "$(printf '%s' "$out" | jq -r '.latestRunReason // empty' 2>/dev/null || true)" in
		failed) kind="test_failed_run" ;;
		interrupted) return 1 ;;
		esac
	fi
	id=$(printf '%s' "$out" | jq -r --arg kind "$kind" --arg event "$(hook_event)" '
		if $kind != "test_failed_run" then .latestTestCaseId
		elif has("latestFailedTestCaseId") then .latestFailedTestCaseId
		elif $event == "PostToolUseFailure" then null
		else .latestTestCaseId
		end // empty' 2>/dev/null || true)
	[ -z "$id" ] || test_case_args=(--test-case-id "$id")
}

# record_artifact <kind> [extra args...]
record_artifact() {
	local kind=$1 out err rc
	shift
	err=$(mktemp)
	# shellcheck disable=SC2086
	out=$(cd "$cwd" && $cli agent record tdd-artifact \
		--chat-id "$chat_id" \
		--artifact-kind "$kind" \
		--recorded-at "$recorded_at" \
		"$@" $tdd_task_id_arg 2>"$err") || {
		rc=$?
		hook_log "record tdd-artifact kind=$kind rc=$rc cc=$chat_id: $(cat "$err")"
	}
	rm -f "$err"
	hook_debug "record tdd-artifact kind=$kind: $out"
}

# Record each test file this Bash call changed the way an edit tool's call is
# recorded. The file_edit turn is what ties a test case to this session:
# without it `record test-case-turns` finds no test case for the file, and the
# run's artifact is no evidence for red to green. post-tool-use/record.sh
# writes that turn for the edit tools; here it must be written by this hook,
# before the lookup below, because one command can write a test and run it
# and the host runs its PostToolUse hooks in parallel.
#
# At most five files, as each costs two CLI starts: a command that changes more
# is a formatter or a codemod, not an agent writing its next test.
record_shell_edits() {
	local file payload err rc n=0
	while IFS= read -r file; do
		[ -n "$file" ] || continue
		n=$((n + 1))
		if [ "$n" -gt 5 ]; then
			hook_log "more than 5 test files changed by one Bash call, the rest are not recorded cc=$chat_id"
			break
		fi
		payload=$(jq -nc --arg fp "$file" '{type: "file_edit", file_path: $fp, edit_kind: "write"}')
		err=$(mktemp)
		(cd "$cwd" && $cli agent record turn --chat-id "$chat_id" "$payload" >/dev/null 2>"$err") || {
			rc=$?
			hook_log "record turn file_edit rc=$rc cc=$chat_id file=$file: $(cat "$err")"
		}
		rm -f "$err"
		record_artifact test_written --file-path "$file"
	done <<<"$(va_shell_edited_tests "$cwd")"
}

# Print the exit code of this Bash call, or return 1 when the call says nothing
# about the tests. A failed call carries no exit code field, only an `error`
# that starts "Exit code <n>". 126 and 127 mean the runner never started, and
# 128 and up that a signal ended it.
bash_exit_code() {
	local code error
	if [ "$(hook_event)" = PostToolUseFailure ]; then
		[ "$(hook_input is_interrupt)" != true ] || return 1
		error=$(hook_input error)
		[[ "$error" =~ ^Exit\ code\ ([0-9]+) ]] || return 1
		code=${BASH_REMATCH[1]}
		[ "$code" -lt 126 ] || return 1
		printf '%s\n' "$code"
		return 0
	fi
	# A call moved to the background returns before its command has ended.
	[ -z "$(hook_input tool_response.backgroundTaskId)" ] || return 1
	# Exit code surfacing differs by Claude Code version; check both.
	code=$(hook_input tool_response.exit_code)
	[ -n "$code" ] || code=$(hook_input tool_response.code)
	printf '%s\n' "${code:-0}"
}

# Did bats print a failure line? TAP starts one with "not ok". The pretty
# formatter prints the test's name and then writes " ✗ " over it, so the mark
# follows a color or cursor code. A passing test's title may hold either mark,
# so neither counts anywhere else.
bats_reported_failure() {
	local out line='^not ok |(^|'$'\033''\[[0-9;]*[A-Za-z]) ✗ '
	out="$(hook_input error)"$'\n'"$(hook_input tool_response.stdout)"
	grep -qE "$line" <<<"$out"
}

mcp_op=$(va_mcp_op "$tool_name") || mcp_op=""

if [ "$tool_name" = "Bash" ]; then
	command=$(hook_input tool_input.command)
	call_start=$(va_call_start)
	record_shell_edits
	# Is this a test run? va_test_run_segments (common.sh) is the one
	# definition, shared with bash-tdd.sh and test-run.sh: a segment whose
	# command is vitest, jest, a `test` script or bats. A command that only
	# names vitest (`git add vitest.config.ts`) records nothing, because a
	# passed-run artifact for it would be forged phase evidence. A bats run
	# (issue #360) is told apart from a Vitest run (issue #363) so the CLI
	# knows which suite recorded the artifact.
	# A command the scanner cannot parse is not a run: a passed-run artifact
	# for a command nobody could read would be forged evidence.
	is_bats_match=0
	if va_is_bats_cmd "$command"; then
		is_bats_match=1
	fi
	if va_is_test_run_cmd "$command" && exit_code=$(bash_exit_code); then
		kind="test_passed_run"
		if [ "$exit_code" != "0" ]; then
			kind="test_failed_run"
		fi
		if [ "$is_bats_match" -eq 1 ]; then
			# A bats run stores no run and has no test case, and the gate
			# accepts its artifact without one. So a failed call counts only
			# when bats itself reported a failure: `tsc && bats x` may have
			# stopped at tsc.
			# Its output also tells a failure a pipe hid from the exit code.
			if bats_reported_failure; then
				record_artifact test_failed_run --suite bats
			elif [ "$(hook_event)" != PostToolUseFailure ]; then
				record_artifact "$kind" --suite bats
			fi
		elif find_test_case "$call_start"; then
			record_artifact "$kind" ${test_case_args[@]+"${test_case_args[@]}"}
		fi
	fi
elif [ "$mcp_op" = "run_tests" ]; then
	# The orchestrator runs tests primarily through the run_tests MCP tool, so
	# a Bash-only matcher would silently miss every real test execution and
	# break evidence-based phase transitions.
	#
	# Claude Code surfaces MCP tool results with `tool_response` as an array of
	# `{ type, text }` content blocks. Since @vitest-agent/mcp retired its
	# markdown channel (#487) the text block is the result JSON,
	# `{"kind": "ok", "report": {"reason": "passed"|"failed"|...}, ...}`; older
	# servers sent a markdown headline (`## ✅ Vitest -- ...` /
	# `## ❌ Vitest -- N failed, ...`). Classify by that header first so both
	# keep working, then by JSON `.report.reason`. If neither matches
	# (timeout / run-failed / unrecognized shape), skip the artifact write
	# rather than guess — silent misclassification breaks evidence-based phase
	# transitions far more than a missing artifact does.
	response_text=$(hook_input tool_response | jq -r '
		if type == "array"
		then [.[] | select(.type? == "text") | .text] | join("\n")
		else tostring
		end
	' 2>/dev/null || hook_input tool_response)
	kind=""
	if printf '%s\n' "$response_text" | grep -q -E '^##[[:space:]]*✅[[:space:]]+Vitest'; then
		kind="test_passed_run"
	elif printf '%s\n' "$response_text" | grep -q -E '^##[[:space:]]*❌[[:space:]]+Vitest'; then
		kind="test_failed_run"
	else
		# JSON-format fallback. `.report.reason` is the AgentReport pass/fail
		# discriminator; non-JSON input parses to nothing.
		json_reason=$(printf '%s' "$response_text" | jq -r '.report.reason // empty' 2>/dev/null || true)
		case "$json_reason" in
		passed) kind="test_passed_run" ;;
		failed) kind="test_failed_run" ;;
			# interrupted -> no artifact (run was killed; not a clean signal).
			# error responses (VITEST_TIMEOUT / RUN_FAILED) lack .report
			# entirely so jq prints nothing and we skip.
		esac
	fi
	if [ -n "$kind" ]; then
		# For MCP run_tests, post-tool-use/test-run.sh does NOT fire, so this
		# is the only opportunity to backfill test-case turns.
		find_test_case
		record_artifact "$kind" ${test_case_args[@]+"${test_case_args[@]}"}
	fi
else
	case "$tool_name" in
	Edit | Write | MultiEdit)
		file_path=$(hook_input tool_input.file_path)
		if [ -z "$file_path" ]; then
			hook_noop
			exit 0
		fi
		kind="code_written"
		if va_is_test_file "$file_path"; then
			kind="test_written"
		fi
		record_artifact "$kind" --file-path "$file_path"
		;;
	esac
fi

hook_noop
