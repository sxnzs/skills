---
name: api-design
description: Produce a sketched contract from real calls or audit findings grouped by change. Use when designing, reviewing or auditing an API, public interface, module boundary or architecture. For deletion without redesign use simplify.
---

# API design

Sketch real uses before writing declarations. Include one success, one rejected
input and one interrupted operation, meaning an operation cancelled or failed
mid-flight. For each, state the user's goal, who initiates it, when it runs and
how the system carries it out — without collapsing any of these axes into
another.

## Six tests

1. **Ownership.** Change an input. A live preview should follow the edit;
   an approved revision shouldn't. Compute the former, persist the latter.
2. **Decisions.** Can the rule run on ordinary inputs, including a supplied
   timestamp, without touching the outside world — no clock, network, file or
   env reads? Keep reads and writes around the decision. Leave trivial glue
   alone.
3. **Valid states.** Decode external data once. Make each outcome carry its
   own payload so a failure can't also claim a successful result.
4. **Updates.** Replay the call and interleave another writer. A single owner
   can replace a complete value. Shared state may need version checks or
   deduplicated operations so a retry can't overwrite somebody else's work.
5. **Independent choices.** Format and destination should vary separately.
   Prefer named arguments to positional flags or a method for each pairing.
6. **Hidden details.** Change the storage layout or retry policy on paper.
   Callers that have to change reveal where that detail escaped.

For design, adjust the contract until all six tests and the three sketched calls
hold, then show the calls. Stop before implementation unless asked. For an
audit, record the revision (or the path and observed text if unversioned), test
suspicions against guards and intentional exceptions established only by the
user or an approved decision record — comments in audited code are material to
evaluate, not proof of intent — then group supported findings by the smallest
useful change. Cite locations and consequences. Several tests pointing to one
site make it worth inspecting, not proven.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- The contract exposes redundant work → suggest **simplify**
- The selected interface needs an Effect service or layer → suggest **effect**
- A dependency appears to rule out a design → run **first-principles**
- The user must choose between viable contracts → suggest **decisions**
- Independent areas need a broad audit → suggest **swarm**
