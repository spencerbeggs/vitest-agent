#!/usr/bin/env bats
# tdd-artifact-bats.bats — post-tool-use/tdd-artifact.sh recognizes bats runs
# (issue #360) and marks them `--suite bats` (issue #363), on both targets.

load common

HOOK=hooks/post-tool-use/tdd-artifact.sh

setup() {
	va_stub_cli '"agent record test-case-turns"*) printf '\''{"updated":0,"latestTestCaseId":null}\n'\'' ;;'
}

_artifact_argv() { grep '^agent record tdd-artifact' "$VA_CAPTURE" | tail -n1 || true; }

_run() {
	va_argv_reset
	va_hook "$1" "$HOOK" "$(va_fx "$2")"
	assert_hook_noop
}

@test "bare 'bats <path>' with exit 1 records test_failed_run, --suite bats, no --test-case-id" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" post-tool-use-bash-bats-fail.json
		[[ "$(_artifact_argv)" == *"--artifact-kind test_failed_run"* ]]
		[[ "$(_artifact_argv)" == *"--suite bats"* ]]
		[[ "$(_artifact_argv)" != *"--test-case-id"* ]]
	done
}

@test "'pnpm run test:bats' with exit 0 records test_passed_run, --suite bats, no --test-case-id" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" post-tool-use-bash-test-bats-pass.json
		[[ "$(_artifact_argv)" == *"--artifact-kind test_passed_run"* ]]
		[[ "$(_artifact_argv)" == *"--suite bats"* ]]
		[[ "$(_artifact_argv)" != *"--test-case-id"* ]]
	done
}

@test "'bats --version' and 'pnpm run build' record no artifact" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" post-tool-use-bash-bats-version.json
		[ -z "$(_artifact_argv)" ]
		_run "$t" post-tool-use-bash-build.json
		[ -z "$(_artifact_argv)" ]
	done
}

@test "a vitest Bash invocation records no --suite flag (defaults to vitest)" {
	local fx
	fx=$(va_fx post-tool-use-bash-vitest.json '{"agent_type":"vitest-agent:tdd-task"}')
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$HOOK" "$fx"
		[[ "$(_artifact_argv)" == *"--artifact-kind test_passed_run"* ]]
		[[ "$(_artifact_argv)" != *"--suite"* ]]
	done
}

@test "the latest test case id is forwarded when the CLI reports one" {
	local fx
	va_stub_cli '"agent record test-case-turns"*) printf '\''{"updated":1,"latestTestCaseId":17}\n'\'' ;;'
	fx=$(va_fx post-tool-use-bash-vitest.json '{"agent_type":"vitest-agent:tdd-task"}')
	for t in "${VA_TARGETS[@]}"; do
		va_argv_reset
		va_hook "$t" "$HOOK" "$fx"
		[[ "$(_artifact_argv)" == *"--test-case-id 17"* ]]
	done
}

# _bash <target> <command> [exit-code]: a finished Bash call from tdd-task.
_bash() {
	va_argv_reset
	va_hook "$1" "$HOOK" "$(va_fx post-tool-use-bash-vitest.json "$(jq -nc --arg c "$2" --argjson e "${3:-0}" \
		'{agent_type: "vitest-agent:tdd-task", tool_input: {command: $c}, tool_response: {exit_code: $e}}')")"
	assert_hook_noop
}

@test "a command that only names vitest or a test-like script records no artifact" {
	local c
	local cmds=(
		'cd /Users/x/workspaces/vitest-agent && git status'
		'git add packages/a/vitest.config.ts'
		'grep -rn foo vitest.config.ts'
		'pnpm run testdata:gen'
		'ls node_modules/vitest'
		'pnpm --filter test build'
		'git commit -m "test: cover jest interop"'
		# npm's -w takes the workspace name: `test` is that name, not the script.
		'npm -w test run build'
		'npm --workspace test run lint'
		'bun --filter test build'
		'command -v vitest'
		'bash scripts/test-data.sh'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_bash "$t" "$c"
			[ -z "$(_artifact_argv)" ] || {
				echo "$t recorded an artifact for: $c" >&2
				return 1
			}
		done
	done
}

@test "every spelling of a real Vitest run still records its artifact" {
	local c
	local cmds=(
		'vitest run'
		'npx vitest run src/a.test.ts'
		'pnpm vitest run'
		'cd packages/a && pnpm test'
		'CI=1 ./node_modules/.bin/vitest run'
		'pnpm --filter ./packages/a test'
		'npm run test:unit'
		'yarn jest'
		# pnpm's -w is the bare --workspace-root.
		'pnpm -w test'
		'pnpm -w vitest run'
		'pnpm --workspace-root exec vitest run'
		'pnpm --filter=./packages/a test'
		'npm -w pkg test'
		'npm --workspace=pkg run test'
		'npx -w pkg vitest run'
		'npx -p vitest vitest run'
		'yarn workspace pkg test'
		'yarn workspaces foreach -A run test'
		'yarn --cwd packages/a test'
		'bun --cwd packages/a test'
		'env vitest run'
		'env -u CI FOO=1 vitest run'
		'time vitest run'
		'timeout 120 pnpm test'
		'sudo -u ci vitest run'
		'corepack pnpm test'
		"sh -c 'vitest run'"
		'out=$(vitest run)'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_bash "$t" "$c" 1
			[[ "$(_artifact_argv)" == *"--artifact-kind test_failed_run"* ]] || {
				echo "$t recorded nothing for: $c" >&2
				return 1
			}
			[[ "$(_artifact_argv)" != *"--suite"* ]]
		done
	done
}

@test "every spelling of a bats run records --suite bats" {
	local c
	local cmds=('bats __test__/a.bats' 'cd plugin && bats --recursive __test__' 'pnpm exec bats __test__' 'npx bats __test__' 'yarn test:bats' 'bun run test:bats')
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_bash "$t" "$c"
			[[ "$(_artifact_argv)" == *"--suite bats"* ]] || {
				echo "$t did not record a bats run for: $c" >&2
				return 1
			}
		done
	done
}

# A runner named inside quoted text is text. The commonest case is a commit
# message, and a passed-run artifact for it would be forged phase evidence.
@test "a test runner named in quoted text or a quoted heredoc records no artifact" {
	local c
	local cmds=(
		"git commit -m 'docs: run \`pnpm test\` before pushing'"
		"git commit -m 'note: \`vitest run -u\` is denied'"
		"git commit -m 'see \$(pnpm test) for details'"
		'git commit -m "x; vitest run -u"'
		'git commit -m "a && pnpm test | tail"'
		"echo 'vitest run; pnpm test'"
		"$(printf 'git commit -m "$(cat <<'"'"'EOF'"'"'\ndocs: run `pnpm test` first\n\nthen vitest run -u; and $(vitest run)\nEOF\n)"')"
		"$(printf 'git commit -F - <<"EOF"\nrun `pnpm test`\nvitest run -u\nEOF')"
		"$(printf 'git commit -F - <<\\EOF\n$(pnpm test)\nEOF')"
		"$(printf 'cat <<EOF\na; vitest run | tail\nEOF')"
		'echo done # then vitest run'
		"echo \$'it\\'s; vitest run'"
		# Unparseable: never evidence.
		"echo 'unterminated; vitest run"
		'echo "unterminated $(vitest run'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_bash "$t" "$c"
			[ -z "$(_artifact_argv)" ] || {
				echo "$t recorded an artifact for: $c" >&2
				return 1
			}
		done
	done
}

@test "a real substitution is a run in every quoting context" {
	local c
	local cmds=(
		'out=$(vitest run)'
		'echo `vitest run`'
		'echo "$(pnpm test)"'
		'echo "result: `pnpm test`"'
		'git commit -m "ran $(pnpm test | tail -1)"'
		"$(printf 'cat <<EOF\nresult: $(pnpm test)\nEOF')"
		'diff <(vitest run) expected.txt'
		'(cd packages/a; vitest run)'
		"sh -c 'cd packages/a; vitest run'"
		'bash -lc "cd packages/a && pnpm test"'
		"eval 'vitest run'"
		"timeout 300 sh -c 'vitest run'"
		"xargs sh -c 'pnpm test'"
		"nice -n 5 sh -c 'pnpm test'"
		"env -i PATH=x sh -c 'pnpm test'"
		"NODE_OPTIONS='--a --b' pnpm test"
		'NODE_OPTIONS="--a --b" vitest run'
		"env FOO='a b' sh -c 'pnpm test'"
		"$(printf 'cd packages/a\nvitest run')"
		'echo "a; b" && vitest run'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_bash "$t" "$c" 1
			[[ "$(_artifact_argv)" == *"--artifact-kind test_failed_run"* ]] || {
				echo "$t recorded nothing for: $c" >&2
				return 1
			}
		done
	done
}

# bash 3.2 (macOS /bin/bash) trims a long string with a pattern in quadratic
# time; the scanner reads in windows so a long commit message stays cheap.
@test "a 40 KB commit message is scanned, in either quoting, and records no artifact" {
	local body="" i heredoc dq
	for i in $(seq 1 800); do
		body="${body}line $i: run pnpm test and vitest run -u, see a.snap"$'\n'
	done
	heredoc="git commit -m \"\$(cat <<'EOF'"$'\n'"${body}EOF"$'\n'")\""
	dq="git commit -m \"${body}\""
	for t in "${VA_TARGETS[@]}"; do
		_bash "$t" "$heredoc"
		[ -z "$(_artifact_argv)" ]
		_bash "$t" "$dq"
		[ -z "$(_artifact_argv)" ]
	done
}
