#!/usr/bin/env bats
# tdd-artifact-shell-edit.bats — inside tdd-task, a test file changed by a Bash
# command is recorded as an edit, and a test run that exits non-zero (which
# Claude Code reports as PostToolUseFailure) is recorded as a failed run.
# Without either, a test written and run from the shell never counts as
# evidence for red to green.

load common

PRE=hooks/pre-tool-use/bash-tdd.sh
POST=hooks/post-tool-use/tdd-artifact.sh

setup() {
	_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":17,"latestRunAt":"2999-01-01T00:00:00.000Z"}'
	P=$(va_project)
	git -C "$P" init -q
	git -C "$P" config user.email t@example.com
	git -C "$P" config user.name t
	mkdir -p "$P/src"
	echo 'old' >"$P/src/tracked.test.ts"
	echo 'old' >"$P/src/dirty.test.ts"
	echo 'src' >"$P/src/a.ts"
	printf 'ignored/\n' >"$P/.gitignore"
	git -C "$P" add -A
	git -C "$P" commit -qm init
	echo 'changed before the command' >"$P/src/dirty.test.ts"
	touch -t 202001010000 "$P"/src/*.ts
}

# _payload <command> <call-id> [overrides-json]
_payload() {
	local o=${3:-}
	[ -n "$o" ] || o='{}'
	va_fx post-tool-use-bash-vitest.json "$(jq -nc --arg c "$1" --arg id "$2" --argjson o "$o" \
		'{agent_type: "vitest-agent:tdd-task", tool_use_id: $id, tool_input: {command: $c},
			tool_response: {stdout: "", stderr: ""}} + $o')"
}

# _call <target> <command> [overrides-json]: what the host does around one Bash
# call: the PreToolUse hook, the command, then the PostToolUse hook, or
# PostToolUseFailure when the command exits non-zero.
_call() {
	local t=$1 cmd=$2 o=${3:-'{}'} id="toolu_$RANDOM$RANDOM" rc=0 out
	va_argv_reset
	va_hook "$t" "$PRE" "$(_payload "$cmd" "$id" "$(jq -nc --argjson o "$o" '{hook_event_name: "PreToolUse"} + $o')")"
	# A test run gets the run_tests nudge here, so only the decision is checked.
	[ "$status" -eq 0 ]
	[ "$(va_decision "$t")" = none ]
	out=$(cd "$P" && PATH="$BATS_TEST_TMPDIR/bin:$PATH" bash -c "$cmd" 2>&1) || rc=$?
	if [ "$rc" -ne 0 ]; then
		o=$(jq -nc --argjson o "$o" --arg e "Exit code $rc
$out" '{hook_event_name: "PostToolUseFailure", error: $e, is_interrupt: false, tool_response: null} + $o')
	fi
	va_hook "$t" "$POST" "$(_payload "$cmd" "$id" "$o")"
	assert_hook_noop
}

_edits() { grep '^agent record turn .*"file_edit"' "$VA_CAPTURE" || true; }
_runs() { grep '^agent record tdd-artifact .*test_\(failed\|passed\)_run' "$VA_CAPTURE" || true; }

# A vitest that exits with the given code.
_fake_vitest() {
	mkdir -p "$BATS_TEST_TMPDIR/bin"
	printf '#!/bin/bash\nexit %s\n' "$1" >"$BATS_TEST_TMPDIR/bin/vitest"
	chmod +x "$BATS_TEST_TMPDIR/bin/vitest"
}

@test "a test file created by a heredoc is recorded as a file_edit and test_written" {
	for t in "${VA_TARGETS[@]}"; do
		rm -f "$P/src/new.test.ts"
		_call "$t" "$(printf 'cat > src/new.test.ts <<X\ntest\nX')"
		[ "$(_edits | wc -l | tr -d ' ')" = 1 ]
		[[ "$(_edits)" == *"--chat-id test-session-id-bats-001"* ]]
		[[ "$(_edits)" == *'/src/new.test.ts"'* ]]
		[[ "$(_edits)" == *'"edit_kind":"write"'* ]]
		[[ "$(va_argv_grep '--artifact-kind test_written')" == *"/src/new.test.ts"* ]]
	done
}

@test "a tracked test file changed in place is recorded, from a subdirectory too" {
	for t in "${VA_TARGETS[@]}"; do
		touch -t 202001010000 "$P/src/tracked.test.ts"
		_call "$t" 'echo more >> src/tracked.test.ts' "$(jq -nc --arg d "$P/src" '{cwd: $d}')"
		[[ "$(_edits)" == *'/src/tracked.test.ts"'* ]]
		[ "$(_edits | wc -l | tr -d ' ')" = 1 ]
	done
}

@test "a path with a space is recorded whole" {
	for t in "${VA_TARGETS[@]}"; do
		rm -f "$P/src/a b.test.ts"
		_call "$t" 'echo x > "src/a b.test.ts"'
		[[ "$(_edits)" == *'/src/a b.test.ts"'* ]]
	done
}

@test "nothing is recorded for a file the command did not change, a source file, or an ignored one" {
	local c
	for t in "${VA_TARGETS[@]}"; do
		for c in 'cat src/dirty.test.ts' 'echo x >> src/a.ts' 'mkdir -p ignored && echo x > ignored/i.test.ts' \
			'echo x > src/gone.test.ts && rm src/gone.test.ts'; do
			_call "$t" "$c"
			[ -z "$(_edits)" ] || {
				echo "$t recorded an edit for: $c" >&2
				return 1
			}
		done
	done
}

@test "a test file git brought back, clean, is not this session's edit" {
	for t in "${VA_TARGETS[@]}"; do
		_call "$t" 'rm src/tracked.test.ts && git checkout -q -- src/tracked.test.ts'
		[ -z "$(_edits)" ]
	done
}

@test "another agent's shell edit is not recorded" {
	for t in "${VA_TARGETS[@]}"; do
		rm -f "$P/src/new.test.ts"
		_call "$t" 'echo x > src/new.test.ts' '{"agent_type":"vitest-agent:test-engineer"}'
		[ -z "$(cat "$VA_CAPTURE")" ]
	done
}

@test "a command that changes many test files records the first five" {
	for t in "${VA_TARGETS[@]}"; do
		rm -f "$P"/src/many*.test.ts
		_call "$t" 'for i in 1 2 3 4 5 6 7; do echo x > src/many$i.test.ts; done'
		[ "$(_edits | wc -l | tr -d ' ')" = 5 ]
	done
}

@test "one command that writes a test and fails it records the edit before it looks up the test case" {
	_fake_vitest 1
	for t in "${VA_TARGETS[@]}"; do
		rm -f "$P/src/new.test.ts"
		_call "$t" 'echo x > src/new.test.ts; vitest run src/new.test.ts'
		[[ "$(_runs)" == *"--artifact-kind test_failed_run"* ]]
		[[ "$(_runs)" == *"--test-case-id 17"* ]]
		local edit lookup
		edit=$(grep -n 'file_edit' "$VA_CAPTURE" | head -n1 | cut -d: -f1)
		lookup=$(grep -n 'test-case-turns' "$VA_CAPTURE" | head -n1 | cut -d: -f1)
		[ "$edit" -lt "$lookup" ]
	done
}

# _stub_run <json>: what `record test-case-turns` answers.
_stub_run() {
	va_stub_cli "\"agent record test-case-turns\"*) printf '%s\\n' '$1' ;;"
}

@test "a command that fails before any test runs records no run, and never an older test" {
	local c
	_stub_run '{"updated":0,"latestTestCaseId":17,"latestFailedTestCaseId":16,"latestRunAt":"2020-01-01T00:00:00.000Z"}'
	_fake_vitest 1
	for t in "${VA_TARGETS[@]}"; do
		for c in 'vitest run typo.test.ts' 'false && vitest run'; do
			_call "$t" "$c"
			[ -z "$(_runs)" ] || {
				echo "$t recorded a run for: $c" >&2
				return 1
			}
		done
	done
}

@test "a shell command that exits zero without a new run is not tied to an older test" {
	_stub_run '{"updated":0,"latestTestCaseId":17,"latestFailedTestCaseId":null,"latestRunAt":"2020-01-01T00:00:00.000Z"}'
	_fake_vitest 0
	for t in "${VA_TARGETS[@]}"; do
		_call "$t" 'vitest run --passWithNoTests typo.test.ts'
		[ -z "$(_runs)" ]
	done
}

@test "a failed run is tied to the test that failed, and to none when the session's tests passed" {
	_fake_vitest 1
	for t in "${VA_TARGETS[@]}"; do
		_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":16,"latestRunAt":"2999-01-01T00:00:00.000Z"}'
		_call "$t" 'vitest run'
		[[ "$(_runs)" == *"test_failed_run"*"--test-case-id 16"* ]]
		_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":null,"latestRunAt":"2999-01-01T00:00:00.000Z"}'
		_call "$t" 'vitest run'
		[[ "$(_runs)" == *"test_failed_run"* ]]
		[[ "$(_runs)" != *"--test-case-id"* ]]
	done
}

@test "a run_tests failure is tied to the test that failed" {
	_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":16,"latestRunAt":"2020-01-01T00:00:00.000Z"}'
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(va_fx post-tool-use-run-tests-fail.json '{"agent_type":"vitest-agent:tdd-task"}')"
		[[ "$(_runs)" == *"test_failed_run"*"--test-case-id 16"* ]]
	done
}

# The exit code of `vitest run | tail` is tail's, so the stored run decides.
@test "a failed run whose exit code is hidden is recorded as failed" {
	_fake_vitest 1
	_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":16,"latestRunAt":"2999-01-01T00:00:00.000Z","latestRunReason":"failed"}'
	for t in "${VA_TARGETS[@]}"; do
		_call "$t" 'vitest run | tail -5'
		[[ "$(_runs)" == *"test_failed_run"*"--test-case-id 16"* ]]
		[[ "$(_runs)" != *"test_passed_run"* ]]
	done
}

@test "an interrupted run behind a zero exit is no evidence" {
	_fake_vitest 0
	_stub_run '{"updated":1,"latestTestCaseId":17,"latestFailedTestCaseId":null,"latestRunAt":"2999-01-01T00:00:00.000Z","latestRunReason":"interrupted"}'
	for t in "${VA_TARGETS[@]}"; do
		_call "$t" 'vitest run | tail -5'
		[ -z "$(_runs)" ]
	done
}

@test "a run moved to the background records nothing, its result is not known yet" {
	local c
	for t in "${VA_TARGETS[@]}"; do
		for c in 'vitest run' 'bats x.bats'; do
			va_argv_reset
			va_hook "$t" "$POST" "$(_payload "$c" "toolu_$RANDOM" '{"tool_response":{"stdout":"","stderr":"","backgroundTaskId":"b1"}}')"
			assert_hook_noop
			[ -z "$(_runs)" ]
		done
	done
}

@test "a bats failure behind a zero exit is recorded as failed" {
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'bats x.bats | tail' "toolu_$RANDOM" '{"tool_response":{"stdout":"1..1\nnot ok 1 a","stderr":""}}')"
		[[ "$(_runs)" == *"test_failed_run"*"--suite bats"* ]]
	done
}

# What bats prints is read from bats itself: the pretty formatter writes each
# result over the test's name with cursor codes, which is easy to misremember.
# Inside a test, a bare `bats` is its internal script, hence BATS_ROOT.
_bats_output() {
	local file="$BATS_TEST_TMPDIR/inner-$RANDOM.bats" flag=$1
	shift
	printf '%s\n' "$@" >"$file"
	env -i PATH="$PATH" HOME="$BATS_TEST_TMPDIR" TERM=xterm-256color "$BATS_ROOT/bin/bats" "$flag" "$file" 2>&1 || true
}

@test "a passing bats run is passing whatever its test titles say, in both formats" {
	local flag out
	for flag in --tap --pretty; do
		out=$(_bats_output "$flag" '@test "✗ starts with it" {' true '}' '@test "not ok starts with it" {' true '}' \
			'@test "has ✗ and not ok inside" {' true '}')
		[[ "$out" == *"starts with it"* ]]
		for t in "${VA_TARGETS[@]}"; do
			va_argv_reset
			va_hook "$t" "$POST" "$(_payload 'bats x.bats' "toolu_$RANDOM" \
				"$(jq -nc --arg o "$out" '{tool_response: {stdout: $o, stderr: ""}}')")"
			[[ "$(_runs)" == *"test_passed_run"*"--suite bats"* ]]
		done
	done
}

@test "a failing bats run is failed in both formats, with its exit code or behind a pipe" {
	local flag out o
	for flag in --tap --pretty; do
		out=$(_bats_output "$flag" '@test "a thing" {' false '}')
		[[ "$out" == *"a thing"* ]]
		for t in "${VA_TARGETS[@]}"; do
			for o in "$(jq -nc --arg o "$out" '{hook_event_name: "PostToolUseFailure", error: ("Exit code 1\n" + $o)}')" \
				"$(jq -nc --arg o "$out" '{tool_response: {stdout: $o, stderr: ""}}')"; do
				va_argv_reset
				va_hook "$t" "$POST" "$(_payload 'bats x.bats' "toolu_$RANDOM" "$o")"
				[[ "$(_runs)" == *"test_failed_run"*"--suite bats"* ]] || {
					echo "$t $flag: $(_runs)" >&2
					return 1
				}
			done
		done
	done
}

# With a terminal width, bats moves the cursor back and writes the result on the
# line that held the test's name. Captured from bats -p.
@test "a pretty result written over the test's name is read, and a title beside it is not" {
	local red=$'\033[1G   a thing\033[K\033[77G1/2\033[2G\033[31;1m\033[1G ✗ a thing\033[K'
	local green=$'\033[1G   a ✗ thing\033[K\033[77G1/2\033[2G\033[1G ✓ a ✗ thing\033[K'
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'bats -p x.bats | tail' "toolu_$RANDOM" \
			"$(jq -nc --arg o "$red" '{tool_response: {stdout: $o, stderr: ""}}')")"
		[[ "$(_runs)" == *"test_failed_run"* ]]
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'bats -p x.bats | tail' "toolu_$RANDOM" \
			"$(jq -nc --arg o "$green" '{tool_response: {stdout: $o, stderr: ""}}')")"
		[[ "$(_runs)" == *"test_passed_run"* ]]
	done
}

# A CLI from before these fields cannot say whether the run is new or the test
# failed, so a failed shell run is recorded with no test.
@test "with an older CLI a failed shell run names no test" {
	_stub_run '{"updated":1,"latestTestCaseId":17}'
	_fake_vitest 1
	for t in "${VA_TARGETS[@]}"; do
		_call "$t" 'vitest run'
		[[ "$(_runs)" == *"test_failed_run"* ]]
		[[ "$(_runs)" != *"--test-case-id"* ]]
	done
}

# A bats artifact is accepted without a test case, so bats itself must have
# reported the failure.
@test "a command that stops before bats runs records nothing" {
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'tsc --noEmit && bats x.bats' "toolu_$RANDOM" \
			'{"hook_event_name":"PostToolUseFailure","error":"Exit code 2\na.ts(1,1): error TS2322"}')"
		assert_hook_noop
		[ -z "$(_runs)" ]
	done
}

@test "a bats run is never tied to a Vitest test case" {
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'bats x.bats' "toolu_$RANDOM")"
		[[ "$(_runs)" == *"--suite bats"* ]]
		[[ "$(_runs)" != *"--test-case-id"* ]]
	done
}

@test "a failed bats run is recorded with --suite bats" {
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$POST" "$(_payload 'bats x.bats' "toolu_$RANDOM" \
			'{"hook_event_name":"PostToolUseFailure","error":"Exit code 1\nnot ok 1"}')"
		assert_hook_noop
		[[ "$(_runs)" == *"test_failed_run"*"--suite bats"* ]]
	done
}

# A command that never ran the tests, or was stopped, says nothing about them.
@test "a failure that is not a test result records no run" {
	local o
	for t in "${VA_TARGETS[@]}"; do
		for o in '{"error":"Exit code 127\nvitest: command not found"}' '{"error":"Exit code 126"}' \
			'{"error":"Exit code 137"}' '{"error":"Exit code 1","is_interrupt":true}' \
			'{"error":"Command timed out"}' '{"error":""}'; do
			va_argv_reset
			va_hook "$t" "$POST" "$(_payload 'vitest run' "toolu_$RANDOM" \
				"$(jq -nc --argjson o "$o" '{hook_event_name: "PostToolUseFailure"} + $o')")"
			assert_hook_noop
			[ -z "$(_runs)" ] || {
				echo "$t recorded a run for: $o" >&2
				return 1
			}
		done
	done
}

@test "the recorder is registered for failed Bash calls" {
	jq -e '[.hooks.PostToolUseFailure[] | select(.matcher == "Bash") | .hooks[].args[] | select(endswith("/tdd-artifact.sh"))] | length == 1' \
		"$BATS_TEST_DIRNAME/../builds/claude/hooks/hooks.json"
}
