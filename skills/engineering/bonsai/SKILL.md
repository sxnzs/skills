---
name: bonsai
description: Set up a repo for agents or enforce its boundaries in phases. Use when asked for agent setup, verification tooling or a Bonsai pass. Local cleanup uses simplify.
disable-model-invocation: true
---

# Bonsai

Work on the repository the user named. Identify the actual project root,
current changes, local instructions and available checks. Don't infer
permission for a rewrite from a tool failure, a dirty tree or the skill name.

## Choose the scope

- **Setup only.** For onboarding, a broken check, unreliable CLI results or
  recurring session friction, follow [agent setup](references/agent-setup.md).
  Fix the named problem, demonstrate the check and run **review** when an
  implemented gate needs a completion check, then stop. A setup request never
  graduates into a repo-wide pass.
- **Whole repository.** Only an explicit request for a phased transformation
  opens [the five phases](references/transformation.md). Start by measuring
  the baseline and proposing the first phase, not by moving files.
- **Unclear scope.** Ask whether the user wants a focused setup or the full
  transformation. A plan or audit request stops at that deliverable.

Keep user changes intact. Hooks, CI workflows, global settings, permission
changes and external writes require separate approval. When a check cannot
run, name the missing evidence. Don't mark the work complete.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- A tool appears to contradict its documentation → run **first-principles**
- An implemented gate needs a completion check → run **review**
- A design decision needs the user's judgment → suggest **decisions**
- A reproducible product failure stops setup or a check → suggest **debug**
- The remaining work is a narrow cleanup → suggest **simplify**
