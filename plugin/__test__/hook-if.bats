#!/usr/bin/env bats
# hook-if.bats — the Claude Code `if` rules on the Bash hooks.
#
# Four Bash hooks act on few commands. Each carries one or more `if` rules
# (pluginfinity.config.ts, BASH_IF) so Claude Code spawns no process for a
# command that matches none. A rule set must be a SUPERSET of what the script
# itself accepts: a command the script would act on that no rule matches is
# silently never seen.
#
# For each script this suite takes commands the script's own filter accepts
# and asserts that at least one built rule matches. The match here is a bash
# glob over the whole command. That approximates Claude Code's matcher, which
# splits a compound command and checks each subcommand, and strips a leading
# VAR=value. Every rule is a bare substring between wildcards, and each
# substring is one word of the command the script keys on, so it lies inside
# one subcommand and survives both differences. What a live session must
# still confirm is listed in plugin/CLAUDE.md.

load common

HOOKS="$BATS_TEST_DIRNAME/../builds/claude/hooks/hooks.json"

# _rules <script-suffix> <event>: the script's `if` rules, one per line, as
# globs (the text inside `Bash(...)`).
_rules() {
	jq -r --arg s "$1" --arg e "$2" '.hooks[$e][].hooks[0] | select(any(.args[]; endswith($s))) | .if // empty' "$HOOKS" |
		sed -e 's/^Bash(//' -e 's/)$//'
}

# _covered <command> <rules>: does any rule match the command?
_covered() {
	local cmd="$1" rule
	while IFS= read -r rule; do
		[ -n "$rule" ] || continue
		# shellcheck disable=SC2053
		[[ "$cmd" == $rule ]] && return 0
	done <<<"$2"
	return 1
}

# The plugin's own filters, loaded from the build the hooks run from.
_load_filters() {
	hook_session_dir() { pwd; }
	hook_input() { :; }
	# shellcheck source=/dev/null
	. "$BATS_TEST_DIRNAME/../builds/claude/hooks/lib/vitest-agent/common.sh"
	eval "$(grep '^SIDECAR_PREFILTER_RE=' "$BATS_TEST_DIRNAME/../builds/claude/hooks/pre-tool-use/bash.sh")"
}

# _assert_superset <script-suffix> <event> <accepts-fn> <commands...>: every
# command the script accepts is matched by a rule; a command the script does
# not accept in this table is a mistake in the table.
_assert_superset() {
	local script=$1 event=$2 accepts=$3 rules cmd
	shift 3
	rules=$(_rules "$script" "$event")
	[ -n "$rules" ]
	for cmd in "$@"; do
		"$accepts" "$cmd" || {
			echo "table error: $script does not accept: $cmd" >&2
			return 1
		}
		_covered "$cmd" "$rules" || {
			echo "no if rule of $script matches a command it accepts: $cmd" >&2
			return 1
		}
	done
}

_sidecar_accepts() { [[ "$1" =~ $SIDECAR_PREFILTER_RE ]]; }
_git_commit_accepts() { case "$1" in *"git commit"* | *"git push"*) return 0 ;; esac; return 1; }

@test "pre-tool-use/bash.sh: every command its prefilter accepts matches its if rule" {
	_load_filters
	_assert_superset pre-tool-use/bash.sh PreToolUse _sidecar_accepts \
		'vitest' \
		'vitest run' \
		'./node_modules/.bin/vitest run' \
		'packages/a/node_modules/.bin/vitest run --coverage' \
		'npx vitest run' \
		'pnpm exec vitest run src/a.test.ts' \
		'pnpm dlx vitest run' \
		'bunx vitest' \
		'yarn vitest --run' \
		'CI=1 vitest run' \
		'cd packages/a && pnpm vitest run' \
		'node node_modules/vitest/vitest.mjs run' \
		'node ./node_modules/.bin/vitest run' \
		'node --inspect node_modules/vitest/vitest.mjs' \
		'pnpm test' \
		'npm test' \
		'npm run test' \
		'yarn test' \
		'bun test' \
		'bun x test' \
		'npx test' \
		'pnpm run test:unit' \
		'pnpm tests' \
		'pnpm run test_e2e' \
		'pnpm run test-watch' \
		'pnpm exec test' \
		'time pnpm test 2>&1 | tail -20' \
		'git status; npm test' \
		"$(printf 'pnpm\ttest')" \
		"$(printf 'cd a\npnpm test')"
}

@test "post-tool-use/test-run.sh: every command va_is_vitest_cmd accepts matches its if rule" {
	_load_filters
	_assert_superset post-tool-use/test-run.sh PostToolUse va_is_vitest_cmd \
		'vitest' \
		'vitest run' \
		'jest' \
		'jest --watch' \
		'./node_modules/.bin/vitest run' \
		'/abs/path/node_modules/.bin/jest' \
		'npx vitest run' \
		'npx jest' \
		'pnpx vitest' \
		'pnpm exec vitest run' \
		'pnpm dlx vitest' \
		'pnpm x vitest' \
		'npm run-script test' \
		'bunx vitest' \
		'bun x jest' \
		'yarn vitest' \
		'yarn jest --ci' \
		'pnpm vitest run src/a.test.ts' \
		'pnpm --filter ./packages/a test' \
		'pnpm -C packages/a exec vitest run' \
		'pnpm -r test' \
		'pnpm test' \
		'npm test' \
		'npm run test:unit' \
		'yarn test' \
		'bun test' \
		'pnpm exec ./node_modules/.bin/vitest' \
		'/opt/homebrew/bin/pnpm test' \
		'CI=1 FORCE_COLOR=0 vitest run' \
		'env CI=1 vitest run' \
		'time vitest run' \
		'nohup vitest run' \
		'exec vitest' \
		'command vitest run' \
		'(vitest run)' \
		'pnpm -w test' \
		'pnpm -w vitest run -u' \
		'pnpm --workspace-root exec vitest run' \
		'npm -w pkg test' \
		'npx -w pkg vitest run' \
		'npx -p vitest vitest run' \
		"npx -c 'vitest run'" \
		'yarn workspace pkg test' \
		'yarn workspaces foreach -A run test' \
		'bun --cwd packages/a test' \
		'env -u CI vitest run' \
		'sudo -u ci vitest run' \
		'nice -n 10 jest' \
		'timeout 120 pnpm test' \
		'corepack pnpm test' \
		"sh -c 'vitest run'" \
		'bash -lc "pnpm test"' \
		'out=$(vitest run)' \
		'echo `jest`' \
		'if vitest run; then echo ok; fi' \
		'echo "$(pnpm test)"' \
		'echo "result: `vitest run`"' \
		'diff <(vitest run) expected.txt' \
		"eval 'vitest run'" \
		"sh -c 'cd packages/a; jest'" \
		"$(printf 'cat <<EOF\nresult: $(pnpm test)\nEOF')" \
		'cd packages/a && pnpm vitest run' \
		'git status; vitest run | tail -5' \
		'vitest run 2>&1 | tee out.log' \
		"$(printf 'cd a\nvitest run')" \
		"$(printf 'pnpm\ttest')"
}

@test "post-tool-use/git-commit.sh: every command its filter accepts matches its if rule" {
	_assert_superset post-tool-use/git-commit.sh PostToolUse _git_commit_accepts \
		'git commit -m x' \
		'git commit' \
		'git push' \
		'git push -u origin feat/x' \
		'/usr/bin/git commit --amend --no-edit' \
		'git add -A && git commit -m "fix: x"' \
		'cd packages/a; git push --force-with-lease' \
		'GIT_AUTHOR_NAME=x git commit -m y' \
		'echo "run git commit next"' \
		"$(printf 'git commit -m "$(cat <<EOF\nfeat: a\n\nbody\nEOF\n)"')" \
		'git -C x status && git commit -m y'
}

@test "lockfile/check.sh: every command va_is_install_cmd accepts matches an if rule" {
	_load_filters
	_assert_superset lockfile/check.sh PostToolUse va_is_install_cmd \
		'pnpm install' \
		'pnpm i' \
		'pnpm --filter x add y' \
		'pnpm -C packages/a remove z' \
		'pnpm up -r' \
		'pnpm dedupe' \
		'npm install' \
		'npm ci' \
		'npm uninstall x' \
		'npm rm x' \
		'npm un x' \
		'npm update' \
		'yarn install' \
		'yarn add x' \
		'yarn upgrade' \
		'bun install' \
		'bun add x' \
		'bun remove x' \
		'bunx install' \
		'npx add x' \
		'corepack install' \
		'corepack up' \
		'git checkout main' \
		'git switch -c x' \
		'git pull' \
		'git pull --rebase origin main' \
		'git merge main' \
		'git rebase main' \
		'git reset --hard HEAD~1' \
		'git stash pop' \
		'git cherry-pick abc' \
		'git revert abc' \
		'git worktree add ../x' \
		'git -C packages/a checkout main' \
		'cd x && pnpm install' \
		'CI=1 pnpm install --frozen-lockfile' \
		'(pnpm install --frozen-lockfile; echo done)' \
		'echo hi; npm ci' \
		"$(printf 'pnpm\tinstall')" \
		"$(printf 'git\tpull')" \
		"$(printf 'cd a\nyarn install')"
}

@test "a plain command matches no if rule of any filtered hook" {
	local script event cmd
	for cmd in 'ls' 'ls -la src' 'cat package.json' 'rg -n foo src' 'mkdir -p out' 'echo done' 'sed -n 1,5p a.ts'; do
		while read -r script event; do
			! _covered "$cmd" "$(_rules "$script" "$event")" || {
				echo "an if rule of $script matches: $cmd" >&2
				return 1
			}
		done <<-EOF
			pre-tool-use/bash.sh PreToolUse
			post-tool-use/test-run.sh PostToolUse
			post-tool-use/git-commit.sh PostToolUse
			lockfile/check.sh PostToolUse
		EOF
	done
}

@test "the hooks that must see every call carry no if rule" {
	local script
	for script in pre-tool-use/bash-tdd.sh pre-tool-use/record.sh post-tool-use/record.sh post-tool-use/tdd-artifact.sh post-tool-use/test-quality.sh pre-tool-use/test-location.sh; do
		[ -z "$(_rules "$script" PreToolUse)$(_rules "$script" PostToolUse)" ] || {
			echo "$script has an if rule" >&2
			return 1
		}
	done
	# lockfile/check.sh also runs on UserPromptSubmit, where a hook with `if` never runs.
	[ "$(jq -r '[.hooks.UserPromptSubmit[].hooks[0] | select(has("if"))] | length' "$HOOKS")" = 0 ]
}

# --- one run per tool call ----------------------------------------------------
# lockfile/check.sh has one entry per rule, so `pnpm install && git pull` can
# start it twice for one call. The second run must not warn again.

@test "lockfile/check.sh acts once per tool call: a second run with the same tool_use_id is silent" {
	local project fx
	project=$(va_project)
	va_stub_cli
	printf 'lockfileVersion: 9\n' >"$project/pnpm-lock.yaml"
	va_hook claude hooks/session/start.sh "$(va_fx session-start.json)"
	printf 'lockfileVersion: 9\n# changed\n' >"$project/pnpm-lock.yaml"
	# Two runs of one call: remove the recorded fingerprint's update between them
	# would hide the guard, so run the same payload twice and restore the old
	# fingerprint in between, as two parallel runs would both have read it.
	local state="$BATS_TEST_TMPDIR/data/lockfile/test-session-id-bats-001" before
	before=$(cat "$state")
	fx=$(va_fx post-tool-use-bash-pnpm-install.json '{"tool_use_id":"toolu_same_call"}')
	va_hook claude hooks/lockfile/check.sh "$fx"
	[[ "$output" == *"pnpm-lock.yaml changed"* ]]
	printf '%s\n' "$before" >"$state"
	va_hook claude hooks/lockfile/check.sh "$fx"
	assert_hook_noop
	# A different call still warns.
	va_hook claude hooks/lockfile/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json '{"tool_use_id":"toolu_next_call"}')"
	[[ "$output" == *"pnpm-lock.yaml changed"* ]]
}

@test "lockfile/check.sh still acts when the payload has no tool_use_id" {
	local project
	project=$(va_project)
	va_stub_cli
	printf 'lockfileVersion: 9\n' >"$project/pnpm-lock.yaml"
	va_hook claude hooks/session/start.sh "$(va_fx session-start.json)"
	printf 'lockfileVersion: 9\n# changed\n' >"$project/pnpm-lock.yaml"
	va_hook claude hooks/lockfile/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json '{"tool_use_id":""}')"
	[[ "$output" == *"pnpm-lock.yaml changed"* ]]
}

@test "session end removes the tool-call claims" {
	local project
	project=$(va_project)
	va_stub_cli
	printf 'lockfileVersion: 9\n' >"$project/pnpm-lock.yaml"
	va_hook claude hooks/session/start.sh "$(va_fx session-start.json)"
	va_hook claude hooks/lockfile/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json '{"tool_use_id":"toolu_claimed"}')"
	[ -d "$BATS_TEST_TMPDIR/data/calls/test-session-id-bats-001/lockfile-check-toolu_claimed" ]
	va_hook claude hooks/session/end-record.sh "$(va_fx session-end.json '{"reason":"clear"}')"
	[ ! -e "$BATS_TEST_TMPDIR/data/calls/test-session-id-bats-001" ]
}
