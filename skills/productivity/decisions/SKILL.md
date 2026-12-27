---
name: decisions
description: Walk through choices one at a time. Use when asked to help decide, choose between options or walk through open decisions. For status alone use catch-up.
---

# Decisions

Recover settled choices from context. Don't ask the user to decide a fact
you can check. Address the most urgent dependency first, otherwise start
with the easiest choice that unlocks another, or the cheapest to reverse.

Present one decision per reply in ordinary Markdown. Give the decision a
plain title, show progress if the total is known and put your recommendation
near the top. Explain it using the user's own code, files or scenario. Use a
small table, sample call or diagram when it makes the difference easier to see.

Name the condition that would make the other option preferable and the cost
of reversing course. For example: keep drafts local while one person edits.
If two people need simultaneous access, use shared storage now; switching
later means importing existing drafts and reconciling divergent copies.

Ask one natural question and wait. No response codes or question widgets.
Apply the answer to the settled choices, carry out only authorized actions,
then remove choices the answer made irrelevant before presenting the next
one. Never treat a recommendation as approval. Stop when the open choices
are settled or explicitly deferred.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- A decision depends on the current status or actual branch changes → run **catch-up**
- A technical assumption would change the recommendation → run **first-principles**
- The choice would be clearer with an interface prototype → suggest **design**
