# Time and retries

Choose the event that drives the loop. `Effect.retry` retries failures
admitted by its schedule; `Effect.repeat` runs again after success. Count
the initial call separately: a schedule with two recurrences can produce
three calls.

Classify which failures are temporary. Bound attempts and elapsed time;
distinguish a deadline for one call from a deadline for the whole operation.
Allow interruption to cancel waiting. Add jitter when callers could synchronize.
Respect server retry delays and count every retry against the same attempt
and elapsed-time budgets.

In a polling loop, decide which item failures should be reported and skipped
and which should stop the worker. Never silently turn exhaustion into success.
Test the final attempt, cancellation during the wait and permanent rejection.
