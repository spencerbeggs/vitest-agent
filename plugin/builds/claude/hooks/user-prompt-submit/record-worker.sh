#!/bin/bash
# UserPromptSubmit worker: write the user_prompt turn. record.sh detaches it so
# a slow CLI start or a locked database never holds up the prompt. It is not a
# registered hook: it inherits record.sh's environment, session env included.
#
# Args:
#   $1 chat_id      host session id
#   $2 cwd          directory the prompt was submitted in
#   $3 cli          the CLI record.sh resolved (va_cli), word-split on purpose
#   $4 occurred_at  ISO-8601 time the hook fired
#   $5 payload      the user_prompt TurnPayload JSON
#
# It prints nothing: a failure goes to the error log.

set -euo pipefail

chat_id="$1"
cwd="$2"
cli="$3"
occurred_at="$4"
payload="$5"

# The shared pluginfinity log library (script_log / script_debug), from this
# script's own build.
_pf_log_dir="$(cd "$(dirname "$0")/../../lib/pluginfinity" && pwd)"
# shellcheck source=/dev/null
. "$_pf_log_dir/log.sh"

_turn_err=$(mktemp)
_turn_out=$(cd "$cwd" && $cli agent record turn \
	--chat-id "$chat_id" \
	--occurred-at "$occurred_at" \
	"$payload" 2>"$_turn_err") || {
	_rc=$?
	script_log "record turn user_prompt rc=$_rc cc=$chat_id: $(cat "$_turn_err")"
}
rm -f "$_turn_err"
script_debug "record turn user_prompt: $_turn_out"
