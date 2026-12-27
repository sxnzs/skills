---
name: design
description: Design and test interfaces. Use when shaping UI flows, visual style, motion, gestures or CLI output. Code contracts use api-design.
---

# Design

Identify the person, task, frequency and constraints. If the audience or
desired outcome is unsettled, run **decisions** to settle which outcome matters
before choosing a direction.
Otherwise inspect the current product and reuse its components and tokens.

Read only the branches the decision needs:

- [Terminal output](references/cli.md) for CLI results, structured data and
  partial failures. Compare the terminal and piped views on the same input.
- [Interactions](references/interactions.md) for controls, hierarchy, feedback,
  loading, failure and recovery. Try the real task with keyboard and pointer.
- [Visual direction](references/visual.md) for layout, type, color and theme.
  Render at the intended sizes and record concrete values, not adjectives.
- [Motion](references/motion.md) for animation, transitions, gestures and
  spring behavior. Verify interruption and reduced motion in playback.

For an open choice, vary one named dimension on the smallest useful surface.
Use realistic content and equally finished alternatives. A barrier to completing
the task is evidence, not a matter of taste. Fix or exclude blocked options.
Show the trade-off and keep viable options available if the user wants to pick.

For a settled direction, skip the comparison. A design or audit request ends
with the decision or findings, usable artifacts, checks and remaining gaps.
When a saved design handoff is requested, record the chosen values, states and
artifact paths in the project's existing docs before discarding disposable
exploration. Preserve user assets. For requested implementation, apply the
decision to production code, remove prototype switches and losing variants, and
check the result on the real surface. Don't claim behavior you couldn't observe.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- A user preference or audience choice blocks the design → run **decisions**
- A reproducible defect needs diagnosis → suggest **debug**
- A delivered interface needs verification → suggest **review**
