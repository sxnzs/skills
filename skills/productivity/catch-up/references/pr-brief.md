# PR brief

Resolve the intended base and head. Inspect the commits unique to the branch
and the merge-base diff, including per-file additions and deletions. If the
base is unclear, list the candidate bases and stop for the user's choice; if
unrelated commits are riding along, lead with that blocker and name the range
you excluded. Don't mix in working-tree edits.

Give one branch a compact Markdown brief:

1. **Verdict.** Name the user-visible change, the choice the reviewer is asked
   to make and your recommendation. Link the actual PR and a deployment or
   demo URL when one exists.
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

Drop or fold any section that carries no information for this change; a trivial
one-file fix may be Verdict plus Size.

A brief is not authorization to edit, merge or publish.
