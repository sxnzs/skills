#!/usr/bin/env bash
# Optional: exercises real binaries, not the host's permission or output limits.
set -euo pipefail
missing=()
for tool in bgrep bfd bdu bjq bawk; do
  command -v "$tool" >/dev/null || missing+=("$tool")
done
if (( ${#missing[@]} )); then
  echo "missing: ${missing[*]}" >&2
  exit 2
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/input"
printf '1 retry retry\n2 ok\n3 retry\n' > "$tmp/input/events.txt"

expect() {
  local want=$1 result
  shift
  result=$("$@") || { echo "$*: command failed" >&2; exit 1; }
  [[ "$result" == "$want" ]] || {
    printf '%s: expected %s, got %s\n' "$*" "$want" "$result" >&2
    exit 1
  }
}

# bfd anchors on the basename and prints full paths.
expect "$tmp/input/events.txt" bfd -t f events "$tmp/input"
expect "$tmp/input/events.txt" bfd -t f '^events\.txt$' "$tmp/input"
expect 2 bgrep -c -F retry "$tmp/input/events.txt"
expect $'1:1 retry retry\n3:3 retry' bgrep -n -F retry "$tmp/input/events.txt"
expect 2 bawk -safe '$2=="retry" {n++} END {print n+0}' "$tmp/input/events.txt"
bdu --json "$tmp/input" > "$tmp/summary.json" || { echo "bdu --json $tmp/input: failed" >&2; exit 1; }
expect 1 bjq -r .file_count "$tmp/summary.json"
expect 0 bjq -r .error_count "$tmp/summary.json"
bdu_out=$(bdu --top 5 --by-ext "$tmp/input") || { echo "bdu --top 5 --by-ext $tmp/input: failed" >&2; exit 1; }
[[ "$bdu_out" == *"By extension:"* && "$bdu_out" == *".txt"* ]] || {
  echo "bdu --top 5 --by-ext $tmp/input: missing extension section" >&2
  exit 1
}
# A missing key prints null and exits 0; inspect it before treating it as a command.
printf '{}\n' > "$tmp/no-check.json"
expect null bjq -r .scripts.check "$tmp/no-check.json"

# A clean miss is different from an unreadable input.
status=0
bgrep -F absent "$tmp/input/events.txt" >/dev/null || status=$?
[[ $status == 1 ]] || { echo "no match: expected 1, got $status" >&2; exit 1; }
status=0
bgrep -F retry "$tmp/missing" >/dev/null 2>&1 || status=$?
(( status > 1 )) || { echo "missing input: expected an error, got $status" >&2; exit 1; }
echo "Blood CLI checks passed: discovery, matching lines, fields, disk totals, JSON and exit status"
