# PR brief

Resolve the intended base and head. Inspect the commits unique to the branch
and the merge-base diff, including per-file additions and deletions. If the
base is unclear or unrelated commits are riding along, lead with that blocker
and settle the range before summarizing. Don't mix in working-tree edits.

Give one branch a compact Markdown brief:

1. **Verdict.** Name the user-visible change, the reviewer's decision and
   your recommendation. Link the actual PR and preview when available.
2. **Size.** Group measured changes into product code, tests, docs and
   tooling. Call out generated churn or binary files separately. Use a short
   proportional bar or compact table, never an estimated line count.
3. **Path.** Sketch the changed calls or data flow in a small Mermaid diagram
   with plain labels. For timing-sensitive changes, show the sequence that
   differs. Omit paths that don't explain the decision.
4. **Confidence.** Cite the check, demonstration or measured result you saw.
   A proposed rerun isn't evidence of a pass.
5. **Risk.** Name the affected users or systems and the remaining untested
   behavior. Keep this distinct from confidence.

A brief is not approval to merge, publish or modify the branch.
