# Choose the smallest test that can fail for the right reason

Use ordinary examples or property tests for pure transformations. For an
operation needing a scope, clock or service, use the project's Effect test
integration and a controlled layer. Isolate mutable test state unless sharing
is the behavior under test.

For a timeout, signal that the operation has started, advance the test clock,
then inspect its result. Use a Deferred to deliver one result to waiting
fibers; use a `Latch` or `Deferred` gate for coordinated release. Sleeping
does not prove a worker reached a particular line.

Check cancellation separately from typed failure. Verify finalizers ran
and that an interrupted operation cannot publish a late result. Use live
time or network access only when those are the subject of the test.
