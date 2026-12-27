---
name: catch-up
description: Summarize status or brief a reviewer. Use when asked to catch me up, list open threads or walk through a PR or branch. For defect checks use review.
---

# Catch-up

For a single PR or branch, use the [reviewer brief](references/pr-brief.md)
instead of the status format below. Read the range from evidence rather than
the PR description. Neither mode authorizes edits, a merge or a publish.
A request to find defects or prove delivery belongs to **review**.

## Status across workstreams

Read enough current evidence to identify the biggest change, blocker or
decision. Compare with the last update when available. Without a baseline,
describe current state rather than inventing a timeline.

Lead with the result in plain English. Give the time window or count if
known. Aim for about 60–120 words, shorter when nothing needs attention.
Group related branches and workers under two or three user goals. Separate
completed work from ongoing work, preserve unresolved blockers and compress
unchanged items. Keep internal identifiers, logs and machine details for
follow-up questions.

Use a short table for measured comparisons and a small diagram when the
order of dependencies matters. Reserve checkboxes for things the user is
tracking. Link existing evidence for a deeper read rather than pasting a log.

For example: **Import is ready. Export is waiting on sample data.** Three
formats now pass the round-trip check. The large-file test hasn't run.
Nothing else changed.

State what needs the reader, if anything. A status request ends with the
update; it doesn't authorize the next step.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- The reader wants to settle the open choices → suggest **decisions**
- The finished update surfaces a defect concern or completion question → suggest **review**
