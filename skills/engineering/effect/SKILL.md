---
name: effect
description: Build and test TypeScript with Effect v4. Use when working on Effect schemas, services, layers, config, scheduling, caching, streams, clients or lint rules. General module design uses api-design.
---

# Effect

Check local project instructions and the installed Effect version first.
Inspect package exports, source and nearby working examples before picking
imports. Release candidates and stable v4 can expose different paths.
Prefer the repository's conventions. Don't upgrade dependencies on the
strength of a newer example.

## Read only the relevant branches

- [Schema](references/SCHEMA.md) for codecs, domain values and typed errors.
- [Services and layers](references/SERVICES_LAYERS.md) for dependency wiring,
  resource ownership, background work and runtime boundaries.
- [Config](references/CONFIG.md) for providers, missing settings and secrets.
- [Scheduling](references/SCHEDULING.md) for retries, repetition and deadlines.
- [Caching](references/CACHING.md) for deduplication, expiry and leases.
- [Streams](references/STREAMS.md) for subscriptions, queues and backpressure.
- [HTTP clients](references/HTTP_CLIENTS.md) for remote calls and pagination.
- [Testing](references/TESTING.md) for time, layers and concurrency.
- [Lint](references/LINT.md) for project rules and enforcement.

## Defaults

Separate pure decisions from operations that need services. Sample the clock
once per decision. Decode untrusted input at the boundary; use distinct tags
for recoverable failures. Handle only errors that have a meaningful recovery.
Don't turn an outage into an empty lookup or a missing capability into an
apparently valid default.

Keep resource ownership and cancellation visible. Retry only operations safe
to repeat; count every attempt against the same overall deadline and retry
budget. Run the affected tests and typecheck against the actual package. State
what remains unverified.

## Handoffs

**run** continues into that skill with this context unless the request stops
short of it, then it is only suggested. **suggest** names it in one closing line
once the deliverable is final and never continues unasked. A missing skill never
blocks; do the work inline.

- The module's public contract is unsettled → suggest **api-design**
- A version or runtime constraint needs investigation → run **first-principles**
- Working code has redundant wiring → suggest **simplify**
