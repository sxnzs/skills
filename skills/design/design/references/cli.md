# Terminal and tool output

Start with the next decision for each reader. A developer scanning a terminal
may need ranked paths and relative sizes. A program needs stable keys, raw
numbers with defined units and a way to detect incomplete scans. Keep the
same underlying facts in both views.

- Put the scope and answer first. Label counts precisely: two matching
  lines can contain three occurrences. Label adjacent values and separate
  records so concatenation can't silently change a result.
- Keep structured output on the machine-readable stream (stdout) with no
  progress, ANSI color or diagnostics mixed in; preserve progress and color in
  the human view. Preserve existing exit codes. Send diagnostics separately
  (stderr); don't quietly turn an unreadable input into an empty result.
- Distinguish no results, partial results and failure. If showing only the
  largest entries, state the limit and what a total includes. Provide a way
  to drill down. Never use color as the only sign of an error.
- Try a narrow terminal, long paths, redirected output, an empty input and
  a failed read. Parse the machine output with a real consumer and compare
  its numbers to the human view. Test the actual wrapper as well if it
  truncates or combines streams.

For example, on a tiny directory compare `bdu --top 3 DIR` with
`bdu --json DIR` if available. A rounded disk figure shouldn't be compared
to an exact content length. Use the project's own command for final evidence.
