---
name: review
description: Review changes or verify completion. Use when asked to review a diff, branch or PR, check an agent's work or prove it's done. Summaries use catch-up.
---

# Review

Identify what the user wants judged. Inspect the actual work and its
requirements. Treat descriptions and producer reports as claims, not proof.
Review is read-only unless repair is separately requested.

- **Is the change right?** Follow [diff review](references/diff-review.md).
  Pin the comparison, then check intent and repository standards separately.
  Report only reachable defects and supported violations, with location,
  trigger, consequence and evidence. Keep uncertain concerns distinct.
- **Is the work done?** Follow [completion verification](references/verification.md).
  Derive the completion criteria from the request, inspect the promised
  artifact and run the checks that settle those criteria. Report PASS, FAIL
  or UNVERIFIED. Missing access is not proof of a defect.
- **Both:** collect evidence once. Report the findings and the completion
  verdict separately. A clean diff doesn't prove the promised feature exists;
  a passing demo doesn't clear unrelated regressions.

When a claim says "all", "none" or "only", establish the full set first.
Compare actual paths or keys, not just counts. A short search sample can
find a counterexample but can't prove absence. If a command fails or clips
its output, narrow or partition the search before relying on a negative.

Use a common revision when comparing reviewers' claims. Resolve disagreement
against the code or observed behavior. Report skipped checks and the smallest
remaining check that could change the conclusion. Never manufacture findings
or call self-review independent.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- A reported failure needs root-cause investigation → suggest **debug**
- A confusing contract needs redesign → suggest **api-design**
- Missing evidence is a recurring tooling problem → suggest **bonsai**
- The reader needs a status or branch summary → suggest **catch-up**
