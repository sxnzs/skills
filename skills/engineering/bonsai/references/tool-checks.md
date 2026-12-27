# Prove a tool is useful before adding it to the workflow

Read when deciding whether to add a tool or wrapper, or when auditing search or
CLI output that passed through one. Start with one real question from a failed
session. Record the working directory, allowed input, expected result and the
project's existing way to answer it. Compare the proposed tool on the same
input. Prefer a direct query to a new helper or a second agent when either
settles the question.

## Pick the operation

If the Blood CLIs are present, these are examples, not installation requirements.
Adapt paths to the project. Otherwise use its existing search and parsing tools.

| Question | Example | Check before relying on it |
| --- | --- | --- |
| Where are the tests? | `bfd -t f 'test' src` | Root, ignored files, hidden paths and symlinks |
| Which files name this operation? | `bgrep -n -F 'saveDraft' src` | Verify the actual declaration, callers and tests |
| What check does the project define? | `bjq -r '.scripts.check' package.json` | A missing key is not a command; inspect it before running |
| How many rows retried? | `bawk -safe '$2=="retry" {n++} END {print n+0}' events.txt` | Confirm one record per row and the column layout |
| Which artifacts dominate disk use? | `bdu --top 5 --by-ext artifacts` | Disk allocation differs from content bytes; check scan errors |

## Test the boundary

[Run the optional Bash smoke test](../examples/blood-smoke.sh) with
`./examples/blood-smoke.sh` (or `bash examples/blood-smoke.sh` if the exec bit
is unavailable) from this skill's folder. It uses synthetic files in a
disposable directory. It tests the binaries, not an agent host.

For a host integration, repeat through the actual wrapper. Pass literal
arguments and a scoped input, not an interpolated shell pipeline. Check
permissions on the underlying tools, not just on the shell. Test a match,
a clean miss, an unavailable input and an oversized response. Keep status,
truncation and diagnostics separate from returned data. A partial result can
locate a file but can't prove absence. Narrow the scope or partition it into
known disjoint parts before making a total claim.

Where the host supports allow-listed tool composition, filter at the source.
Give each result a label and unit. Two consecutive prints of 8 can look like 88.
For example, run from the root of a Claude-plugin-style repository checkout
(adapt `skills` and `.claude-plugin/plugin.json` to your own project), with only
`bgrep` and `bjq` allowed:

```text
fn main() needs { Tools, Output } {
  print("handoff headings: ")
  print(line_count(search("^## Handoffs$", "skills")))
  print("\nplugin entries: ")
  print(json_file(".claude-plugin/plugin.json", ".skills | length"))
  print("\n")
}
```

The anchors matter: a literal search for the heading also counts its mention
inside this example. Only count returned lines when the result fits the host's
output limit. Equal counts do not establish identical membership. Compare
paths when membership matters. Keep only the proven command, trigger,
fallback and failure signal in the project's agent instructions.
