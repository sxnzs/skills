# Streams under pressure

Pick the source by its lifetime. A pull-based paginated source needs a cursor
and a terminal condition. A callback source needs registration plus a scoped
finalizer that unregisters it on completion, failure or interruption.

A queue distributes items among consumers. PubSub broadcasts to subscribers.
Use `SubscriptionRef` when new readers also need the current value.
Set a bound for slow consumers and choose whether producers wait or which
items can be dropped. For events that must be delivered, apply producer
backpressure rather than a dropping or sliding bound.

Limit parallel work and preserve ordering where the contract requires it.
Decide whether one failed item ends the stream or becomes an explicit
per-item outcome. Test a stalled consumer, early exit and resource release.
