# PR brief

Resolve the intended base and head. Inspect the commits unique to the branch
and the merge-base diff, including per-file additions and deletions. If the
base is unclear, list the candidates and ask. If unrelated commits are riding
along, lead with that blocker and name the range you excluded. Don't mix in
working-tree edits.

Give one branch a compact Markdown brief:

1. **Verdict.** Name the user-visible change, the choice the reviewer has to
   make and your recommendation. Link the actual PR and any preview or demo.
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

Fold sections that would say nothing; a trivial fix may need only a verdict and
size.
