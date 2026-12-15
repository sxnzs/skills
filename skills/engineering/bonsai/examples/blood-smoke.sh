#!/usr/bin/env bash
# Optional: exercises real binaries, not the host's permission or output limits.
set -euo pipefail
for tool in bgrep bfd bdu bjq bawk; do
  command -v "$tool" >/dev/null || { echo "missing: $tool" >&2; exit 2; }
done

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/input"
printf '1 retry retry\n2 ok\n3 retry\n' > "$tmp/input/events.txt"

expect() {
  local want=$1 result
  shift
  result=$("$@") || { echo "$1: command failed" >&2; exit 1; }
  [[ "$result" == "$want" ]] || {
    printf '%s: expected %s, got %s\n' "$1" "$want" "$result" >&2
    exit 1
  }
}

expect "$tmp/input/events.txt" bfd -t f '^events\.txt$' "$tmp/input"
expect 2 bgrep -c -F retry "$tmp/input/events.txt"
expect 2 bawk -safe '$2=="retry" {n++} END {print n+0}' "$tmp/input/events.txt"
bdu --json "$tmp/input" > "$tmp/summary.json"
expect 1 bjq -r .file_count "$tmp/summary.json"
expect 0 bjq -r .error_count "$tmp/summary.json"

# A clean miss is different from an unreadable input.
status=0
bgrep -F absent "$tmp/input/events.txt" >/dev/null || status=$?
[[ $status == 1 ]] || { echo "no match: expected 1, got $status" >&2; exit 1; }
status=0
bgrep -F retry "$tmp/missing" >/dev/null 2>&1 || status=$?
(( status > 1 )) || { echo "missing input: expected an error, got $status" >&2; exit 1; }
echo "Blood CLI checks passed: discovery, matching lines, fields, disk totals, JSON and exit status"
