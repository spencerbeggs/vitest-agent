#!/usr/bin/env bats
# bash-tdd.bats — the tdd-task PreToolUse restriction hook
# (hooks/pre-tool-use/bash-tdd.sh), on both targets.
#
# The flag rules apply only inside a test-run segment (va_test_run_segments in
# hooks/lib/vitest-agent/common.sh), so `git push -u`, `sort -u` and a commit
# message naming a flag pass. The `.snap` rule denies a write and allows a
# read, and `.snap` is a whole extension: ordinary git/grep commands naming a
# file like `cells.snapshot.test.ts` were once denied (issue #247).

load common

HOOK=hooks/pre-tool-use/bash-tdd.sh

setup() {
	va_stub_cli
}

# _run <target> <command> [agent_type]: a Bash call from the tdd-task agent.
_run() {
	local fx
	fx=$(hook_fixture PreToolUse "$(jq -nc --arg c "$2" --arg a "${3-vitest-agent:tdd-task}" \
		'{agent_type: $a, tool_name: "Bash", tool_input: {command: $c}}')")
	va_hook "$1" "$HOOK" "$fx"
}

@test "denies a command that edits a real snapshot file" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'rm packages/ui/__test__/__snapshots__/cells.snap'
		assert_hook_exit 0
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies a snapshot path followed by more command text" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'git add foo.snap && git commit -m x'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies a quoted snapshot path" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'git add "packages/ui/__test__/__snapshots__/a.snap"'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "allows a filename that merely starts with .snap" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'grep -n dispatcher packages/ui/__test__/dispatcher/cells.snapshot.test.ts'
		assert_hook_exit 0
		[ "$(va_decision "$t")" = none ]
	done
}

@test "allows committing a message that names a .snapshot test file" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'git commit -m "test(ui): add cells.snapshot.test.ts"'
		[ "$(va_decision "$t")" = none ]
	done
}

@test "allows a directory named __snapshots__ with no .snap operand" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'ls packages/ui/__test__/__snapshots__'
		[ "$(va_decision "$t")" = none ]
	done
}

@test "still denies the other restricted flags" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run --update'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies a bare trailing --bail" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run --bail'
		[ "$(va_decision "$t")" = deny ]
		_run "$t" 'vitest run --bail=1'
		[ "$(va_decision "$t")" = deny ]
		_run "$t" 'vitest run --bail 1 src/a.test.ts'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies --last-failed and --lastFailed" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run --last-failed'
		[ "$(va_decision "$t")" = deny ]
		_run "$t" 'vitest run --lastFailed src/a.test.ts'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies --since-last-run and --sinceLastRun" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run --since-last-run'
		[ "$(va_decision "$t")" = deny ]
		_run "$t" 'vitest run --sinceLastRun src/a.test.ts'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "allows a flag that only starts with --bail" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'echo --bailout'
		[ "$(va_decision "$t")" = none ]
	done
}

@test "the run_tests nudge reaches Claude Code as context and is dropped on Copilot" {
	_run claude 'pnpm vitest run src/a.test.ts'
	[[ "$(va_context claude)" == *"<run_tests_nudge>"* ]]
	_run copilot 'pnpm vitest run src/a.test.ts'
	assert_hook_noop
}

@test "does nothing outside the tdd-task agent" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run --update' ''
		assert_hook_noop
		# Issue #812: a shell run outside TDD gets no corrective context.
		_run "$t" 'pnpm vitest run src/a.test.ts' ''
		assert_hook_noop
	done
}

@test "denies a snapshot edit, in either host's tool_input keys" {
	local fx
	for t in "${VA_TARGETS[@]}"; do
		fx=$(hook_fixture PreToolUse '{"agent_type":"vitest-agent:tdd-task","tool_name":"Edit","tool_input":{"file_path":"a/__snapshots__/x.snap","old_string":"a","new_string":"b"}}')
		va_hook "$t" "$HOOK" "$fx" --matcher "Bash|Edit|Write|MultiEdit"
		[ "$(va_decision "$t")" = deny ]
		fx=$(hook_fixture PreToolUse '{"agent_type":"vitest-agent:tdd-task","tool_name":"Edit","tool_input":{"path":"a/__snapshots__/x.snap","old_str":"a","new_str":"b"}}')
		va_hook "$t" "$HOOK" "$fx"
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "denies a vitest config edit that adds setupFiles" {
	local fx
	fx=$(hook_fixture PreToolUse '{"agent_type":"vitest-agent:tdd-task","tool_name":"Edit","tool_input":{"file_path":"vitest.config.ts","old_string":"a","new_string":"setupFiles: [\"x\"]"}}')
	for t in "${VA_TARGETS[@]}"; do
		va_hook "$t" "$HOOK" "$fx"
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "allows a non-test command that carries a flag Vitest forbids" {
	local c
	local cmds=(
		'git push -u origin x'
		'sort -u f'
		'ls -t | head'
		'cat __test__/snapshots/a.snap'
		'brew upgrade --update-all'
		'git commit -m "tdd(7:green): add -t flag parsing"'
		'grep -rn -- --bail docs'
		'git diff -- a/__snapshots__/x.snap'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			assert_hook_exit 0
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}

@test "denies each forbidden flag on a Vitest run, in every runner spelling" {
	local c
	local cmds=(
		'vitest run -u'
		'pnpm vitest run --update'
		'npx vitest -t "adds"'
		'pnpm exec vitest run --testNamePattern=adds'
		'cd packages/a && pnpm test -- -u'
		'CI=1 ./node_modules/.bin/vitest run --reporter=silent'
		'yarn vitest --reporter silent'
		'pnpm --filter x test --bail'
		'vitest run -u 2>&1 | tail -20'
		# pnpm's -w is the bare --workspace-root, not a flag with a value.
		'pnpm -w vitest run -u'
		'pnpm -w test -- -u'
		'pnpm --workspace-root exec vitest run --bail'
		'npm -w pkg test -- -u'
		'npm --workspace pkg run test -- -t adds'
		'npx -w pkg vitest run -u'
		'yarn workspace pkg test -u'
		'bun --cwd packages/a test -u'
		# An assignment or a wrapper in front of the runner.
		'FOO=1 vitest run -u'
		'FOO=a/b BAR=2 pnpm vitest run -u'
		'env vitest run -u'
		'env -u CI FOO=1 vitest run -u'
		'time vitest run -u'
		'sudo vitest run -u'
		'nice -n 10 vitest run -u'
		'timeout 60 vitest run -u'
		'command vitest run -u'
		'corepack pnpm vitest run -u'
		'npx vitest -u'
		"sh -c 'vitest run -u'"
		'bash -lc "pnpm vitest run -u"'
		"npx -c 'vitest run -u'"
		'out=$(vitest run -u)'
		'echo `vitest run -u`'
		'if vitest run -u; then echo ok; fi'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = deny ] || {
				echo "$t allowed: $c" >&2
				return 1
			}
		done
	done
}

@test "a flag after the test run, in another segment, is not the run's flag" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'pnpm vitest run src/a.test.ts && git push -u origin x'
		[ "$(va_decision "$t")" = none ]
	done
}

@test "a bats run may pass -t: it is TAP output there, not a name filter" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'bats -t __test__/a.bats'
		assert_hook_noop
		_run "$t" 'pnpm exec bats __test__ -t'
		assert_hook_noop
	done
}

@test "each deny gives its own reason and the next step, never the raw pattern" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'vitest run -u'
		[[ "$(va_reason "$t")" == *'rewrites snapshots'* ]]
		[[ "$(va_reason "$t")" == *'run_tests'* ]]
		_run "$t" 'vitest run --bail'
		[[ "$(va_reason "$t")" == *'stops at the first failure'* ]]
		_run "$t" 'vitest run -t x'
		[[ "$(va_reason "$t")" == *'part of a file'* ]]
		_run "$t" 'vitest run --last-failed'
		[[ "$(va_reason "$t")" == *'skip tests'* ]]
		_run "$t" 'vitest run --reporter=silent'
		[[ "$(va_reason "$t")" == *'failure output'* ]]
		_run "$t" 'rm a/__snapshots__/x.snap'
		[[ "$(va_reason "$t")" == *'Reading a snapshot is allowed'* ]]
		[[ "$(va_reason "$t")" != *'[^A-Za-z0-9]'* ]]
		[[ "$(va_reason "$t")" != *'( |$)'* ]]
	done
}

@test "denies a redirect into a snapshot and an in-place edit of one" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" 'echo x > a/__snapshots__/x.snap'
		[ "$(va_decision "$t")" = deny ]
		_run "$t" "sed -i '' s/a/b/ a/__snapshots__/x.snap"
		[ "$(va_decision "$t")" = deny ]
		_run "$t" "sed -n 1,5p a/__snapshots__/x.snap"
		[ "$(va_decision "$t")" = none ]
	done
}

@test "a bats run and a non-run that names vitest get no run_tests nudge" {
	_run claude 'pnpm run test:bats'
	assert_hook_noop
	_run claude 'grep -rn foo vitest.config.ts'
	assert_hook_noop
}

@test "denies a MultiEdit whose edits add setupFiles to a vitest config" {
	local fx
	fx=$(hook_fixture PreToolUse '{"agent_type":"vitest-agent:tdd-task","tool_name":"MultiEdit","tool_input":{"file_path":"vitest.config.ts","edits":[{"old_string":"a","new_string":"b"},{"old_string":"c","new_string":"globalSetup: \"x\""}]}}')
	for t in "${VA_TARGETS[@]}"; do
		va_hook "$t" "$HOOK" "$fx" --matcher "Bash|Edit|Write|MultiEdit"
		[ "$(va_decision "$t")" = deny ]
		[[ "$(va_reason "$t")" == *globalSetup* ]]
	done
}

@test "allows a MultiEdit of a vitest config that adds none of the guarded keys" {
	local fx
	fx=$(hook_fixture PreToolUse '{"agent_type":"vitest-agent:tdd-task","tool_name":"MultiEdit","tool_input":{"file_path":"vitest.config.ts","edits":[{"old_string":"a","new_string":"b"}]}}')
	for t in "${VA_TARGETS[@]}"; do
		va_hook "$t" "$HOOK" "$fx" --matcher "Bash|Edit|Write|MultiEdit"
		assert_hook_noop
	done
}

@test "a flag that belongs to the package manager is not the test run's flag" {
	local c
	local cmds=(
		# npm's -w takes the workspace name; `test` here is that name, not a script.
		'npm -w test run build -u'
		'npm --workspace test run lint -t x'
		'pnpm --filter test build -u'
		'bun --filter test build -u'
		'command -v vitest'
		'bash scripts/gen.sh -u'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}

@test "denies every way of writing or removing a snapshot from the shell" {
	local c
	local cmds=(
		"find __test__ -name '*.snap' -delete"
		"find . -name '*.snap' -exec rm {} \;"
		"find . -name '*.snap' -execdir rm {} +"
		"find . -name '*.snap' -ok rm {} \;"
		"find . -name '*.snap' | xargs rm"
		'ls a/__snapshots__/*.snap | xargs -n 1 rm -f'
		'FOO=1 rm a.snap'
		'env rm a.snap'
		'env -i FOO=1 rm a.snap'
		'sudo rm a.snap'
		'command rm a.snap'
		'nice rm a.snap'
		'time rm a.snap'
		"sh -c 'rm a.snap'"
		'bash -c "rm -f a/__snapshots__/x.snap"'
		'rm $(find . -name "*.snap")'
		'rm -rf packages/ui/__test__/__snapshots__'
		'mv a.snap /tmp/a.snap.bak'
		'cp /tmp/good.snap a/__snapshots__/x.snap'
		'git checkout -- a/__snapshots__/x.snap'
		'git rm a.snap'
		'truncate -s 0 a.snap'
		"node -e \"require('fs').rmSync('a.snap')\""
		"python3 -c \"import os; os.remove('a.snap')\""
		'cat new.txt > a.snap'
		'echo x >> "a/__snapshots__/x.snap"'
		'cat a.snap | tee b.snap'
		"perl -pi -e s/a/b/ a.snap"
		'cd a && rm x.snap'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = deny ] || {
				echo "$t allowed: $c" >&2
				return 1
			}
		done
	done
}

@test "allows every plain read of a snapshot, and commands that only resemble one" {
	local c
	local cmds=(
		'cat __test__/snapshots/a.snap'
		'grep -n foo a.snap'
		'rg foo a/__snapshots__/x.snap'
		'head -5 a.snap | wc -l'
		'tail -n 20 a.snap'
		'less a.snap'
		'wc -l a.snap'
		'cat a.snap 2>&1 | head'
		'diff a.snap b.snap'
		'ls packages/ui/__test__/__snapshots__'
		'ls -la a/__snapshots__/x.snap'
		'stat a.snap'
		'file a.snap'
		"find . -name '*.snap'"
		"find . -name '*.snap' | xargs cat"
		"find . -name '*.snap' -print | sort | head"
		'git diff -- a/__snapshots__/x.snap'
		'git show HEAD:a.snap'
		'git -C pkg log -p a.snap'
		'git status && cat a.snap'
		'git blame a.snap'
		'sed -n 1,5p a.snap'
		'FOO=1 cat a.snap'
		'env LC_ALL=C grep foo a.snap'
		'git commit -m "test: drop the stale a.snap reference"'
		# Not a snapshot at all (issue #247).
		'grep -n dispatcher packages/ui/__test__/dispatcher/cells.snapshot.test.ts'
		'git add packages/ui/__test__/dispatcher/cells.snapshot.test.ts'
		'rm packages/ui/cells.snapshot.test.ts'
		'git commit -m "test(ui): add cells.snapshot.test.ts"'
		# A test run reads its snapshots; only its flags are checked.
		'bats __test__/a.snap.bats'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}

@test "a Vitest run that names a snapshot directory is judged by its flags, not as a write" {
	_run claude "pnpm vitest run --exclude '**/__snapshots__/**'"
	[ "$(va_decision claude)" = none ]
	_run claude "pnpm vitest run -u --exclude '**/__snapshots__/**'"
	[ "$(va_decision claude)" = deny ]
	[[ "$(va_reason claude)" == *'rewrites snapshots'* ]]
}

# --- quoting ------------------------------------------------------------------
# The command is split by a quote-aware scan (hooks/lib/vitest-agent/shell-scan.sh).

@test "a forbidden flag named in quoted text or a quoted heredoc is not a run's flag" {
	local c
	local cmds=(
		"git commit -m 'note: \`vitest run -u\` is denied'"
		"git commit -m 'docs: run \`pnpm test -- -t x\` to filter'"
		"git commit -m 'see \$(vitest run -u)'"
		'git commit -m "x; vitest run -u"'
		'git commit -m "a && vitest run --bail | tail"'
		"echo 'vitest run -u; vitest run -t x'"
		"$(printf 'git commit -m "$(cat <<'"'"'EOF'"'"'\nfix: stop `vitest run -u`\n\nvitest run -u; $(vitest run -u)\nEOF\n)"')"
		"$(printf 'git commit -F - <<"EOF"\nvitest run -u\nEOF')"
		"$(printf 'cat <<EOF\na; vitest run -u\nEOF')"
		'echo done # vitest run -u'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}

@test "a forbidden flag on a real substitution is denied in every quoting context" {
	local c
	local cmds=(
		'out=$(vitest run -u)'
		'echo `vitest run -u`'
		'echo "$(pnpm vitest run -u)"'
		'echo "result: `vitest run -u`"'
		'git commit -m "ran $(vitest run -u | tail -1)"'
		"$(printf 'cat <<EOF\nresult: $(vitest run -u)\nEOF')"
		'diff <(vitest run -u) expected.txt'
		'(cd packages/a; vitest run -u)'
		"sh -c 'cd packages/a; vitest run -u'"
		'bash -lc "cd packages/a && pnpm vitest run -u"'
		"eval 'vitest run -u'"
		# A wrapper that takes arguments, in front of the shell.
		"timeout 300 sh -c 'vitest run -u'"
		"xargs sh -c 'vitest run -u'"
		"nice -n 5 sh -c 'vitest run -u'"
		"env -i PATH=x sh -c 'vitest run -u'"
		"cross-env CI=1 sh -c 'vitest run -u'"
		"stdbuf -oL /bin/sh -c 'vitest run -u'"
		"env SHELL=sh sh -c 'vitest run -u'"
		# A quoted assignment value with a space in it is one word.
		"NODE_OPTIONS='--a --b' vitest run -u"
		'NODE_OPTIONS="--a --b" pnpm vitest run -u'
		"A='x y' B=\"p q\" vitest run -u"
		"env FOO='a b' sh -c 'vitest run -u'"
		'echo "a; b" && vitest run -u'
		# Unparseable: the guard reads it without regard for quoting.
		"echo 'unterminated; vitest run -u"
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = deny ] || {
				echo "$t allowed: $c" >&2
				return 1
			}
			[[ "$(va_reason "$t")" == *'rewrites snapshots'* ]]
		done
	done
}

@test "a snapshot named in quoted text beside a separator is not a write" {
	local c
	local cmds=(
		'echo "a.snap; rm x"'
		'git commit -m "fix: refresh a.snap; rm the stale one"'
		"git commit -m 'drop \`rm a.snap\` from the docs'"
		"$(printf 'git commit -m "$(cat <<'"'"'EOF'"'"'\nfix: stop deleting a.snap\n\nrm a.snap was wrong\nEOF\n)"')"
		'grep -n "x | rm" a.snap'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}

@test "denies a snapshot write hidden in a quoted script or behind a broken quote" {
	local c
	local cmds=(
		"sh -c 'cd a; rm x.snap'"
		'bash -c "cd a && rm x.snap"'
		"eval 'rm a.snap'"
		'echo "$(rm a.snap)"'
		"xargs -I{} sh -c 'rm {}' < a.snap"
		"rm 'unterminated a.snap"
		"$(printf 'cat > a.snap <<'"'"'EOF'"'"'\nnew content\nEOF')"
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = deny ] || {
				echo "$t allowed: $c" >&2
				return 1
			}
		done
	done
}

# --- the reader allowlist: each reader's own way of writing a file ------------

@test "denies an allowlisted reader used in a mode that writes" {
	local c
	local cmds=(
		# sed: in place, in any spelling, and the script's w command.
		"sed -Ei 's/old/new/' __snapshots__/a.snap"
		"sed -ni '1p' a.snap"
		'sed -i s/a/b/ a.snap'
		'sed -i.bak s/a/b/ a.snap'
		"sed -i '' s/a/b/ a.snap"
		'sed --in-place s/a/b/ a.snap'
		'sed --in-place=.bak s/a/b/ a.snap'
		"sed -n 'w a.snap' other.txt"
		# awk, perl and xxd are not readers at all.
		"awk -i inplace '{print}' a.snap"
		"awk '{print > FILENAME}' a.snap"
		'perl -pe s/a/b/ a.snap'
		'xxd -r in.hex a.snap'
		'xxd a.snap b.snap'
		# An output flag or an output operand.
		'sort -o a.snap a.snap'
		'sort -uo a.snap a.snap'
		'sort --output=a.snap b.txt'
		'sort --output a.snap b.txt'
		'uniq in.txt a.snap'
		'less -o a.snap b.txt'
		'less -O a.snap b.txt'
		'less --log-file=a.snap b.txt'
		'tree -o a.snap .'
		'file -C -m a.snap'
		'git diff --output=a.snap'
		'git diff --output a.snap HEAD'
		'git log --output=a.snap'
		"git -c core.pager='rm a.snap' log"
		'git grep -Orm foo -- a.snap'
		"find . -name '*.snap' -fprint a.snap"
		"find . -name '*.snap' -fprintf /tmp/x %p"
		"find . -name '*.snap' -fls /tmp/x"
		"find . -name '*.snap' -okdir rm {} +"
		'fd . a/__snapshots__ -x rm'
		'fd . a/__snapshots__ --exec-batch rm'
		'rg --pre rm foo a.snap'
		'bat --pager "rm a.snap" a.snap'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = deny ] || {
				echo "$t allowed: $c" >&2
				return 1
			}
		done
	done
}

@test "allows each allowlisted reader in its plain reading form" {
	local c
	local cmds=(
		'sed -n 1,5p a.snap'
		"sed -E 's/a/b/' a.snap"
		"sed -n -e '/x/p' a.snap"
		'sort a.snap'
		'sort -u a.snap'
		'sort -rn a.snap | head'
		'uniq a.snap'
		'sort a.snap | uniq -c'
		'less a.snap'
		'less -N a.snap'
		'tree a/__snapshots__'
		'file a.snap'
		'git diff HEAD -- a.snap'
		'git log --oneline -- a.snap'
		'git -C pkg show HEAD:a.snap'
		'git grep -n foo -- a.snap'
		"find . -name '*.snap' -type f"
		"find . -name '*.snap' -print0 | xargs -0 wc -l"
		'fd . a/__snapshots__'
		'rg -n foo a.snap'
		'bat a.snap'
		'cut -c1-80 a.snap'
		'jq . a/__snapshots__/x.snap'
		'hexdump -C a.snap | head'
	)
	for t in "${VA_TARGETS[@]}"; do
		for c in "${cmds[@]}"; do
			_run "$t" "$c"
			[ "$(va_decision "$t")" = none ] || {
				echo "$t denied: $c" >&2
				return 1
			}
		done
	done
}
