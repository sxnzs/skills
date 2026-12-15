# Cached values and leases

Choose by ownership. A single repeated computation may need only
`Effect.cachedWithTTL`. For many keys, use a bounded `Cache` with an explicit
expiry. Include every input that changes the answer in the key, especially
tenant and authorization scope.

Decide how long failures and degraded responses should live. A cached outage
must not survive indefinitely. Use an exit-dependent expiry when successes
and errors need different policies. Exercise overlapping lookups, expiration
and invalidation.

For resources, choose whether eviction, the last borrower leaving or application
shutdown releases them. Consider `ScopedCache`, `RcMap` or `Pool` accordingly.
Keep expensive client creation in a shared layer. Batch requests only when
the resolver can match each result or error to its original caller.
