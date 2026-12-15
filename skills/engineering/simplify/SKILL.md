---
name: simplify
description: Remove complexity without losing behavior. Use when asked to simplify code, garden as you go or clean up a diff. New API contracts use api-design.
disable-model-invocation: true
---

# Simplify

For "garden as you go", follow [scoped gardening](references/gardening.md)
and stop at the active change. For a broader pass, stay within the named
scope. A request for findings never authorizes edits.

Start from the current code and callers, even on a second pass. Establish
what must survive: features, public entry points, error semantics, cleanup,
cancellation and timing guarantees. Losing a feature needs a product decision.

- Look for pass-through functions, unused registrations, mutually dependent
  flags, values already determined by other inputs, and local versions of
  existing library operations. Check external and dynamic callers before
  declaring anything dead. Don't recompute a historical record from live data.
- For a large scope, separate investigations by kind of waste. Ask what
  could disappear altogether if the visible behavior had to stay identical.
  One owner checks candidate deletions against callers and tests.
- Trace the result through an actual use. Reject changes that shorten one
  file by exporting bookkeeping to callers or moving complexity elsewhere.
- For requested edits, make one coherent deletion at a time and run affected
  tests and type checks. Reinspect the remaining path before continuing.

Report which obligation disappeared and what evidence covers the contract.
If no deletion pays off, leave the code alone. An audit ends with findings.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- Repeated mistakes need a repository-wide rule → suggest **bonsai**
- The obstacle is an unclear public contract → suggest **api-design**
- A deletion would change a capability → suggest **decisions**
- Independent subsystems warrant separate investigations → suggest **swarm**
