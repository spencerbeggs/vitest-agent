#!/usr/bin/env bats
# hooks/user-prompt-submit/record.sh must answer well inside its 5 s timeout
# on a loaded machine, where one CLI start alone can take three seconds: the
# prompt is recorded by a detached worker, and the CLI computes the nudge only
# for a prompt that looks failure-related.

load common

setup() { va_stub_cli; }

HOOK=hooks/user-prompt-submit/record.sh

# Wait for the detached worker's CLI call to reach the capture file.
wait_for_argv() {
	local i
	for i in $(seq 1 100); do
		[ -n "$(va_argv_grep "$1")" ] && return 0
		sleep 0.05
	done
	echo "no CLI call matched: $1" >&2
	return 1
}

@test "a slow CLI does not hold up the prompt, and the turn is still recorded" {
	local t start
	for t in "${VA_TARGETS[@]}"; do
		va_stub_cli '*"record turn"*) sleep 4; echo recorded >> "$0.done" ;;'
		rm -f "$VA_STUB.done"
		start=$SECONDS
		va_hook "$t" "$HOOK" "$(va_fx user-prompt-submit.json '{"prompt":"add a feature"}')"
		assert_hook_noop
		[ $((SECONDS - start)) -lt 3 ]
		wait_for_argv "agent record turn"
		for _ in $(seq 1 120); do [ -f "$VA_STUB.done" ] && break; sleep 0.05; done
		[ -f "$VA_STUB.done" ]
	done
}

@test "the recorded turn carries the prompt, the chat id and the time the hook fired" {
	local t line
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$HOOK" "$(va_fx user-prompt-submit.json '{"prompt":"say \"hi\" to $HOME"}')"
		wait_for_argv "agent record turn"
		line=$(va_argv_grep "agent record turn")
		[[ "$line" == *"--chat-id test-session-id-bats-001"* ]]
		[[ "$line" =~ --occurred-at\ [0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{8}Z ]]
		[[ "$line" == *'{"type":"user_prompt","prompt":"say \"hi\" to $HOME"}'* ]]
	done
}

@test "a failed record is written to the error log" {
	va_stub_cli '*"record turn"*) echo "database is locked" >&2; exit 1 ;;'
	va_hook claude "$HOOK" "$(va_fx user-prompt-submit.json)"
	assert_hook_noop
	for _ in $(seq 1 100); do
		grep -rq "database is locked" "$BATS_TEST_TMPDIR/state" 2>/dev/null && return 0
		sleep 0.05
	done
	return 1
}

@test "the nudge CLI runs exactly for the prompts in nudge-prompts.json that expect it" {
	va_stub_cli '*wrapup*) echo "NUDGE" ;;'
	local row prompt expected got
	while IFS= read -r row; do
		va_argv_reset
		prompt=$(jq -c '{prompt}' <<<"$row")
		expected=$(jq -r 'if .nudge then "NUDGE" else "" end' <<<"$row")
		va_hook claude "$HOOK" "$(va_fx user-prompt-submit.json "$prompt")"
		got=$(va_context claude)
		if [ "$got" != "$expected" ]; then
			echo "prompt $prompt: expected '$expected', got '$got'" >&2
			return 1
		fi
		if [ -z "$expected" ] && [ -n "$(va_argv_grep "agent wrapup")" ]; then
			echo "prompt $prompt: started the CLI for no nudge" >&2
			return 1
		fi
	done < <(jq -c '.[]' "$BATS_TEST_DIRNAME/fixtures/nudge-prompts.json")
}

@test "Copilot never computes the nudge" {
	va_hook copilot "$HOOK" "$(va_fx user-prompt-submit.json '{"prompt":"fix the broken test"}')"
	assert_hook_noop
	wait_for_argv "agent record turn"
	[ -z "$(va_argv_grep "agent wrapup")" ]
}
