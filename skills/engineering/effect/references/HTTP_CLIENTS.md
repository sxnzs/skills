# HTTP boundaries

Build the client once with common configuration. Keep authentication scoped
to the expected origin. Within the operation, construct the request, execute
it, classify the status and decode the expected body. Preserve distinct
errors for transport failure, rejection and malformed success data.

Only a response that means absence in the service contract should become a
missing value. Bound rate-limit retries explicitly, including any retry
behavior the client adds. For writes, test a lost reply after success and
reuse the same idempotency key if the provider supports one.

For pagination, resolve continuation links against the response URL, check
the destination before forwarding credentials and stop on a repeated cursor.
Release response resources if the consumer exits early.
