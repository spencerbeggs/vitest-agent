#!/bin/bash
# shell-scan.sh — split a shell command into its simple commands, honouring
# quotes. Sourced by common.sh; runs on bash 3.2.
#
# Two guards and two recorders ask "which commands does this Bash call run?":
# the test-run detector (va_test_run_segments) and the snapshot guard
# (pre-tool-use/bash-tdd.sh). Splitting on every `;`, `|`, `&`, backtick and
# `$(` regardless of quoting gets both wrong in the commonest case there is, a
# commit message:
#
#   git commit -m 'docs: run `pnpm test` before pushing'
#
# names a test run and runs none, and a quote-blind split records a passed
# run for it. So one scan, used by both, follows the shell's own rules:
#
#   - Inside single quotes nothing is special. `$'…'` ends at an unescaped
#     quote.
#   - Inside double quotes `;`, `&`, `|` and newlines are literal, and `$(…)`
#     and backticks still substitute.
#   - Outside single quotes a backslash escapes the next character.
#   - A heredoc with a quoted delimiter (`<<'EOF'`, `<<"EOF"`, `<<\EOF`) has a
#     literal body. With an unquoted delimiter the body substitutes, and its
#     `;`, `|` and `&` are literal.
#   - `$(…)`, backticks and `<(…)` / `>(…)` hold commands of their own.
#   - A `#` at the start of a word begins a comment.
#
# va_scan_command <command> prints one line per simple command:
#
#   <pipeline><TAB><text>
#
# and a last line that is `ok`, or `unparsed` when a quote, a substitution or
# a backtick never closed. <pipeline> is a number shared by the stages of one
# top-level pipeline; the commands inside a substitution carry the number of
# the pipeline that holds it, because `find … | xargs rm` and `rm $(find …)`
# are one act. <text> is the command as written, on one line, with a
# substitution's own text and every heredoc body left out.
#
# What it does not parse: a backtick substitution nested inside another with
# `\``, which is read as literal text of the outer one; `${…}` is not followed,
# so a substitution inside it is found but a `}` or quote inside it is read as
# plain text; `case` patterns and arithmetic `$((…))` produce stray stages of
# no known command. Each consumer chooses its own direction for `unparsed` and
# for a stage it does not recognise; see va_test_run_segments and
# _writes_snapshot.

# The scan's state, shared with its helpers through dynamic scope.
#   _vs_s, _vs_n, _vs_i   the command, its length and the read position
#   _vs_buf               the text of the simple command being read
#   _vs_ctx               stack: sub, bt, paren, dq, or hd<0|1><delimiter>
#   _vs_bufs              the outer commands' texts, one per open sub or bt
#   _vs_pend              heredocs declared on this line: <q|u><0|1><delimiter>
#   _vs_depth             how many sub, bt and hd are open
#   _vs_pipeline, _vs_ok

# Set _vs_chunk to the run of characters from position $2 (default: the read
# position) that are not in the bracket class $1. It reads the command in
# windows: bash 3.2 takes quadratic time to trim a long string with a
# pattern, and a commit message is tens of kilobytes.
_vs_span() {
	local j=${2:-$_vs_i} win part
	_vs_chunk=""
	while [ "$j" -lt "$_vs_n" ]; do
		win=${_vs_s:$j:200}
		part=${win%%[$1]*}
		_vs_chunk="$_vs_chunk$part"
		j=$((j + ${#part}))
		[ "${#part}" -eq "${#win}" ] || break
	done
}

_vs_top() {
	local n=${#_vs_ctx[@]}
	if [ "$n" -gt 0 ]; then
		_vs_topv=${_vs_ctx[$((n - 1))]}
	else
		_vs_topv=""
	fi
}

_vs_pop() {
	local n=${#_vs_ctx[@]}
	[ "$n" -gt 0 ] && unset "_vs_ctx[$((n - 1))]"
	return 0
}

# Print the command being read, if it holds anything, and start the next.
_vs_emit() {
	local text=$_vs_buf
	_vs_buf=""
	case "$text" in *$'\n'*) text=$(printf '%s' "$text" | tr '\n' ' ') ;; esac
	case "$text" in *[![:space:]]*) printf '%s\t%s\n' "$_vs_pipeline" "$text" ;; esac
}

# Open a substitution: its commands are read into a buffer of their own.
_vs_open() { # sub | bt
	_vs_bufs[${#_vs_bufs[@]}]=$_vs_buf
	_vs_buf=""
	_vs_ctx[${#_vs_ctx[@]}]=$1
	_vs_depth=$((_vs_depth + 1))
}

# Close it: print its last command and go back to the outer one.
_vs_close() {
	local n=${#_vs_bufs[@]}
	_vs_emit
	_vs_pop
	_vs_depth=$((_vs_depth - 1))
	if [ "$n" -gt 0 ]; then
		_vs_buf="${_vs_bufs[$((n - 1))]} "
		unset "_vs_bufs[$((n - 1))]"
	fi
}

# A separator between commands. Only one at the top level ends a pipeline.
_vs_separate() { # 1 when the separator is a pipe
	_vs_emit
	if [ "${1:-0}" != 1 ] && [ "$_vs_depth" -eq 0 ]; then
		_vs_pipeline=$((_vs_pipeline + 1))
	fi
}

# Read the delimiter of a heredoc whose `<<` was just passed.
_vs_heredoc_declare() {
	local dash=0 quoted=u word="" c
	if [ "${_vs_s:$_vs_i:1}" = "-" ]; then
		dash=1
		_vs_i=$((_vs_i + 1))
	fi
	while [ "$_vs_i" -lt "$_vs_n" ]; do
		c=${_vs_s:$_vs_i:1}
		case "$c" in " " | "	") _vs_i=$((_vs_i + 1)) ;; *) break ;; esac
	done
	while [ "$_vs_i" -lt "$_vs_n" ]; do
		c=${_vs_s:$_vs_i:1}
		case "$c" in
		"'" | '"')
			quoted=q
			_vs_span "$c" "$((_vs_i + 1))"
			if [ "$((_vs_i + 1 + ${#_vs_chunk}))" -ge "$_vs_n" ]; then
				_vs_ok=0
				_vs_i=$_vs_n
				return 0
			fi
			word="$word$_vs_chunk"
			_vs_i=$((_vs_i + ${#_vs_chunk} + 2))
			;;
		"\\")
			quoted=q
			word="$word${_vs_s:$((_vs_i + 1)):1}"
			_vs_i=$((_vs_i + 2))
			;;
		" " | "	" | $'\n' | ";" | "&" | "|" | "(" | ")" | "<" | ">") break ;;
		*)
			word="$word$c"
			_vs_i=$((_vs_i + 1))
			;;
		esac
	done
	if [ -z "$word" ]; then
		_vs_ok=0
		return 0
	fi
	_vs_pend[${#_vs_pend[@]}]="$quoted$dash$word"
}

# Does the line at the read position end a heredoc with this delimiter? When
# it does, step past the line (not its newline).
_vs_heredoc_ends() { # dash delimiter
	local line cmp
	_vs_span $'\n'
	line=$_vs_chunk
	cmp=$line
	if [ "$1" = 1 ]; then
		while [ "${cmp#"	"}" != "$cmp" ]; do cmp=${cmp#"	"}; done
	fi
	[ "$cmp" = "$2" ] || return 1
	_vs_i=$((_vs_i + ${#line}))
	return 0
}

# At the start of the line after one that declared heredocs: skip each body
# with a quoted delimiter, and open the first with an unquoted one. An input
# that ends inside a body ends the body, as it does in the shell.
_vs_heredoc_begin() {
	local entry dash delim
	while [ "${#_vs_pend[@]}" -gt 0 ]; do
		entry=${_vs_pend[0]}
		if [ "${#_vs_pend[@]}" -gt 1 ]; then
			_vs_pend=("${_vs_pend[@]:1}")
		else
			_vs_pend=()
		fi
		dash=${entry:1:1}
		delim=${entry:2}
		if [ "${entry:0:1}" = u ]; then
			_vs_ctx[${#_vs_ctx[@]}]="hd$dash$delim"
			_vs_depth=$((_vs_depth + 1))
			_vs_heredoc_line
			return 0
		fi
		while [ "$_vs_i" -lt "$_vs_n" ]; do
			if _vs_heredoc_ends "$dash" "$delim"; then
				break
			fi
			_vs_span $'\n'
			_vs_i=$((_vs_i + ${#_vs_chunk} + 1))
		done
		# More bodies follow this one's delimiter line.
		if [ "${#_vs_pend[@]}" -gt 0 ] && [ "$_vs_i" -lt "$_vs_n" ]; then
			_vs_i=$((_vs_i + 1))
		fi
	done
}

# At the start of a line inside an unquoted heredoc body: close the body when
# the line is its delimiter.
_vs_heredoc_line() {
	local dash delim
	_vs_top
	dash=${_vs_topv:2:1}
	delim=${_vs_topv:3}
	if _vs_heredoc_ends "$dash" "$delim"; then
		_vs_pop
		_vs_depth=$((_vs_depth - 1))
		if [ "${#_vs_pend[@]}" -gt 0 ] && [ "$_vs_i" -lt "$_vs_n" ]; then
			_vs_i=$((_vs_i + 1))
			_vs_heredoc_begin
		fi
	fi
}

va_scan_command() {
	local LC_ALL=C
	local _vs_s="$1" _vs_i=0 _vs_buf="" _vs_depth=0 _vs_pipeline=0 _vs_ok=1 _vs_topv=""
	local _vs_n=${#_vs_s}
	local -a _vs_ctx=() _vs_bufs=() _vs_pend=()
	local c two last _vs_chunk=""
	# The characters that end a run of plain text, per mode, as bracket-class
	# bodies for _vs_span.
	local _vs_dq='"\\$`'
	local _vs_hd='\\$`'$'\n'
	local _vs_plain="'"'"\\$`;&|()<#'$'\n'
	local _vs_ansi="\\\\'"

	while [ "$_vs_i" -lt "$_vs_n" ]; do
		_vs_top
		case "$_vs_topv" in
		dq)
			_vs_span "$_vs_dq"
			_vs_buf="$_vs_buf$_vs_chunk"
			_vs_i=$((_vs_i + ${#_vs_chunk}))
			[ "$_vs_i" -lt "$_vs_n" ] || break
			c=${_vs_s:$_vs_i:1}
			case "$c" in
			'"')
				_vs_pop
				_vs_buf="$_vs_buf\""
				_vs_i=$((_vs_i + 1))
				;;
			"\\")
				_vs_buf="$_vs_buf${_vs_s:$_vs_i:2}"
				_vs_i=$((_vs_i + 2))
				;;
			'`')
				_vs_open bt
				_vs_i=$((_vs_i + 1))
				;;
			*)
				if [ "${_vs_s:$_vs_i:2}" = '$(' ]; then
					_vs_open sub
					_vs_i=$((_vs_i + 2))
				else
					_vs_buf="$_vs_buf\$"
					_vs_i=$((_vs_i + 1))
				fi
				;;
			esac
			;;
		hd*)
			# A heredoc body: text, apart from substitutions.
			_vs_span "$_vs_hd"
			_vs_i=$((_vs_i + ${#_vs_chunk}))
			[ "$_vs_i" -lt "$_vs_n" ] || break
			c=${_vs_s:$_vs_i:1}
			case "$c" in
			$'\n')
				_vs_i=$((_vs_i + 1))
				_vs_heredoc_line
				;;
			"\\") _vs_i=$((_vs_i + 2)) ;;
			'`')
				_vs_open bt
				_vs_i=$((_vs_i + 1))
				;;
			*)
				if [ "${_vs_s:$_vs_i:2}" = '$(' ]; then
					_vs_open sub
					_vs_i=$((_vs_i + 2))
				else
					_vs_i=$((_vs_i + 1))
				fi
				;;
			esac
			;;
		*)
			# Command text: the top level, a substitution or a subshell.
			_vs_span "$_vs_plain"
			_vs_buf="$_vs_buf$_vs_chunk"
			_vs_i=$((_vs_i + ${#_vs_chunk}))
			[ "$_vs_i" -lt "$_vs_n" ] || break
			c=${_vs_s:$_vs_i:1}
			two=${_vs_s:$_vs_i:2}
			case "$c" in
			"'")
				_vs_span "'" "$((_vs_i + 1))"
				if [ "$((_vs_i + 1 + ${#_vs_chunk}))" -lt "$_vs_n" ]; then
					_vs_buf="$_vs_buf'$_vs_chunk'"
					_vs_i=$((_vs_i + ${#_vs_chunk} + 2))
				else
					_vs_ok=0
					_vs_buf="$_vs_buf'$_vs_chunk"
					_vs_i=$_vs_n
				fi
				;;
			'"')
				_vs_ctx[${#_vs_ctx[@]}]=dq
				_vs_buf="$_vs_buf\""
				_vs_i=$((_vs_i + 1))
				;;
			"\\")
				_vs_buf="$_vs_buf$two"
				_vs_i=$((_vs_i + 2))
				;;
			'`')
				if [ "$_vs_topv" = bt ]; then
					_vs_close
				else
					_vs_open bt
				fi
				_vs_i=$((_vs_i + 1))
				;;
			'$')
				if [ "$two" = '$(' ]; then
					_vs_open sub
					_vs_i=$((_vs_i + 2))
				elif [ "$two" = "\$'" ]; then
					# $'…': a backslash escapes, an unescaped quote ends it.
					_vs_i=$((_vs_i + 2))
					_vs_buf="$_vs_buf''"
					while :; do
						_vs_span "$_vs_ansi"
						_vs_i=$((_vs_i + ${#_vs_chunk}))
						if [ "$_vs_i" -ge "$_vs_n" ]; then
							_vs_ok=0
							break
						fi
						if [ "${_vs_s:$_vs_i:1}" = "\\" ]; then
							_vs_i=$((_vs_i + 2))
						else
							_vs_i=$((_vs_i + 1))
							break
						fi
					done
				else
					_vs_buf="$_vs_buf\$"
					_vs_i=$((_vs_i + 1))
				fi
				;;
			";" | "&" | "|")
				last=${_vs_buf:$((${#_vs_buf} > 0 ? ${#_vs_buf} - 1 : 0)):1}
				if [ "$c" = "&" ] && { [ "$last" = ">" ] || [ "$last" = "<" ] || [ "$two" = "&>" ]; }; then
					# A redirect (`2>&1`, `&>file`), not a separator.
					_vs_buf="$_vs_buf&"
					_vs_i=$((_vs_i + 1))
				elif [ "$two" = "|&" ]; then
					_vs_separate 1
					_vs_i=$((_vs_i + 2))
				elif [ "$two" = "||" ] || [ "$two" = "&&" ] || [ "$two" = ";;" ]; then
					_vs_separate
					_vs_i=$((_vs_i + 2))
				elif [ "$c" = "|" ]; then
					_vs_separate 1
					_vs_i=$((_vs_i + 1))
				else
					_vs_separate
					_vs_i=$((_vs_i + 1))
				fi
				;;
			$'\n')
				_vs_separate
				_vs_i=$((_vs_i + 1))
				if [ "${#_vs_pend[@]}" -gt 0 ]; then
					_vs_heredoc_begin
				fi
				;;
			"(")
				last=${_vs_buf:$((${#_vs_buf} > 0 ? ${#_vs_buf} - 1 : 0)):1}
				if [ "$last" = "<" ] || [ "$last" = ">" ]; then
					# Process substitution.
					_vs_buf=${_vs_buf%?}
					_vs_open sub
				else
					_vs_ctx[${#_vs_ctx[@]}]=paren
					_vs_buf="$_vs_buf "
				fi
				_vs_i=$((_vs_i + 1))
				;;
			")")
				case "$_vs_topv" in
				sub) _vs_close ;;
				paren)
					_vs_pop
					_vs_buf="$_vs_buf "
					;;
				*) _vs_buf="$_vs_buf " ;;
				esac
				_vs_i=$((_vs_i + 1))
				;;
			"<")
				if [ "${_vs_s:$_vs_i:3}" = "<<<" ]; then
					_vs_buf="$_vs_buf<<<"
					_vs_i=$((_vs_i + 3))
				elif [ "$two" = "<<" ]; then
					_vs_i=$((_vs_i + 2))
					_vs_heredoc_declare
				else
					_vs_buf="$_vs_buf<"
					_vs_i=$((_vs_i + 1))
				fi
				;;
			"#")
				case "$_vs_buf" in
				"" | *[[:space:]])
					# A comment, to the end of the line.
					_vs_span $'\n'
					_vs_i=$((_vs_i + ${#_vs_chunk}))
					;;
				*)
					_vs_buf="$_vs_buf#"
					_vs_i=$((_vs_i + 1))
					;;
				esac
				;;
			esac
			;;
		esac
	done

	# Whatever is still open never closed. An open heredoc body is closed by
	# the end of the input, as in the shell; anything else is unparsed. Print
	# what was read so a cautious consumer still sees it.
	while [ "${#_vs_ctx[@]}" -gt 0 ]; do
		_vs_top
		case "$_vs_topv" in
		hd*)
			_vs_pop
			_vs_depth=$((_vs_depth - 1))
			;;
		sub | bt)
			_vs_ok=0
			_vs_close
			;;
		*)
			[ "$_vs_topv" = dq ] && _vs_ok=0
			_vs_pop
			;;
		esac
	done
	_vs_emit
	if [ "$_vs_ok" -eq 1 ]; then
		printf 'ok\n'
	else
		printf 'unparsed\n'
	fi
}

# The text a `<shell> -c '<text>'`, `eval '<text>'` or `npx -c '<text>'`
# command runs, or return 1 for any other command. The text is the command's
# last argument with its one layer of quotes removed.
#
# _va_command_words (common.sh) finds the command word, so the assignments
# and wrappers that may stand in front (`timeout 300`, `nice -n 5`, `env -i`,
# `xargs`, `cross-env CI=1`) are the ones every other caller skips. Never
# give this function a wrapper list of its own.
_va_inner_command() {
	local text="$1" payload q words w0 tail
	case "$text" in
	*sh* | *eval* | *npx* | *pnpx*) ;;
	*) return 1 ;;
	esac
	words=$(_va_command_words "$text") || return 1
	w0=${words%% *}
	case "${w0##*/}" in
	sh | bash | zsh | dash | ksh | eval | npx | pnpx) ;;
	*) return 1 ;;
	esac
	local shell='^([^[:space:]]*/)?(sh|bash|zsh|dash|ksh)[[:space:]]+(-[A-Za-z-]+[[:space:]]+)*-[A-Za-z]*c[A-Za-z]*[[:space:]]+(.*)$'
	local evalre='^eval[[:space:]]+(.*)$'
	local npx='^([^[:space:]]*/)?(npx|pnpx)[[:space:]]+(-[^[:space:]]+[[:space:]]+)*(-c|--call)[[:space:]]+(.*)$'
	# The command word as it stands in the raw text. A wrapper argument may
	# hold the same word (`env SHELL=sh sh -c …`), so try each occurrence.
	tail=" $text"
	while :; do
		case "$tail" in
		*[[:space:]]"$w0"[[:space:]]*) ;;
		*) return 1 ;;
		esac
		tail=${tail#*[[:space:]]"$w0"}
		if [[ "$w0$tail" =~ $shell ]]; then
			payload=${BASH_REMATCH[4]}
		elif [[ "$w0$tail" =~ $evalre ]]; then
			payload=${BASH_REMATCH[1]}
		elif [[ "$w0$tail" =~ $npx ]]; then
			payload=${BASH_REMATCH[5]}
		else
			continue
		fi
		break
	done
	q=${payload:0:1}
	case "$q" in
	"'")
		payload=${payload#\'}
		payload=${payload%\'*}
		;;
	'"')
		payload=${payload#\"}
		payload=${payload%\"*}
		payload=${payload//\\\"/\"}
		payload=${payload//\\\$/\$}
		payload=${payload//\\\`/\`}
		;;
	esac
	printf '%s\n' "$payload"
}

# va_command_stages <command>: va_scan_command, with the text of a
# `sh -c '…'`, `eval '…'` or `npx -c '…'` scanned in its place, so a quoted
# script cannot hide a command. Same output, and `unparsed` when any level is.
va_command_stages() {
	local cmd="$1" depth="${2:-0}" parent="${3:-}" pipeline text inner ok=1 line
	while IFS= read -r line || [ -n "$line" ]; do
		case "$line" in
		ok) continue ;;
		unparsed)
			ok=0
			continue
			;;
		esac
		pipeline=${line%%"	"*}
		text=${line#*"	"}
		[ -z "$parent" ] || pipeline=$parent
		if [ "$depth" -lt 3 ] && inner=$(_va_inner_command "$text"); then
			while IFS= read -r line || [ -n "$line" ]; do
				case "$line" in
				ok) ;;
				unparsed) ok=0 ;;
				*) printf '%s\n' "$line" ;;
				esac
			done <<<"$(va_command_stages "$inner" "$((depth + 1))" "$pipeline")"
		else
			printf '%s\t%s\n' "$pipeline" "$text"
		fi
	done <<<"$(va_scan_command "$cmd")"
	if [ "$ok" -eq 1 ]; then
		printf 'ok\n'
	else
		printf 'unparsed\n'
	fi
}
