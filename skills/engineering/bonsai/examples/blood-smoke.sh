#!/usr/bin/env bash
# Optional: exercises real binaries, not the host's permission or output limits.
set -euo pipefail

fail() {
  echo "$*" >&2
  exit 1
}

missing=()
for tool in bgrep bfd bdu bjq bawk; do
  command -v "$tool" >/dev/null || missing+=("$tool")
done
if (( ${#missing[@]} )); then
  echo "missing: ${missing[*]}" >&2
  exit 2
fi

tmp=$(mktemp -d)
tmp=$(cd -- "$tmp" && pwd -P)
trap 'rm -rf -- "$tmp"' EXIT
input=$tmp/input
events=$input/events.txt
mkdir -- "$input"
printf '1 retry retry\n2 ok\n3 retry\n' > "$events"

expect() {
  local want=$1 result
  shift
  result=$("$@") || fail "$*: command failed"
  [[ "$result" == "$want" ]] || fail "$*: expected $want, got $result"
}

# bfd matches the basename, in part or anchored, and prints the full path.
expect "$events" bfd -I -t f events "$input"
expect "$events" bfd -I -t f '^events\.txt$' "$input"
expect 2 bgrep -c -F retry "$events"
expect $'1:1 retry retry\n3:3 retry' bgrep -n -F retry "$events"
expect 2 bawk -safe '$2=="retry" {n++} END {print n+0}' "$events"

bdu --json "$input" > "$tmp/summary.json" || fail "bdu --json: command failed"
expect 1 bjq -r .file_count "$tmp/summary.json"
expect 0 bjq -r .error_count "$tmp/summary.json"
by_ext=$(bdu --top 5 --by-ext "$input") || fail "bdu --by-ext: command failed"
[[ "$by_ext" == *"By extension:"*".txt"* ]] || fail "bdu --by-ext: no .txt row in: $by_ext"

# A missing key prints null and exits 0; inspect it before treating it as a command.
printf '{}\n' > "$tmp/no-check.json"
expect null bjq -r .scripts.check "$tmp/no-check.json"

# A clean miss is different from an unreadable input.
status=0
bgrep -F absent "$events" >/dev/null || status=$?
(( status == 1 )) || fail "no match: expected 1, got $status"
status=0
bgrep -F retry "$tmp/missing" >/dev/null 2>&1 || status=$?
(( status > 1 )) || fail "missing input: expected an error, got $status"
echo "Blood CLI checks passed: discovery, matching lines, fields, disk totals, JSON and exit status"
