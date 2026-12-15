# Services, layers and ownership

Describe a capability as the operations its callers need. Give the service
a unique name, such as a package-qualified tag. Keep the live implementation
and test implementation interchangeable at the service boundary. Avoid
making the same capability available through multiple competing imports.

Assemble dependencies with layers near the application entry point.
`Layer.provide` satisfies an internal dependency; use `provideMerge` only
when callers should also see that dependency. Don't construct a new runtime
or client on each operation. Use `Effect.fn` for named effectful operations
where a trace helps, not to wrap ordinary calculations.

Bind acquisition and release to a scope. A background task should terminate
when its owner leaves. For keyed resources, choose a shared lifetime or one
per key explicitly. Verify concurrent access, failure during acquisition
and shutdown with work in progress.
