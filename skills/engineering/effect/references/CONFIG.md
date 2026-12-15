# Configuration

Use a typed Config value for each input and combine related values before
constructing the service. Use a schema when a primitive type is too broad,
such as a positive duration. Configure the provider at the boundary and
substitute a controlled provider in tests.

Treat an optional setting, a malformed setting and a missing required setting
as separate cases. A fallback must not turn malformed configuration into a
plausible production value. Avoid defaults for credentials or required
authority. Use redacted values for secrets and never expose their contents
in configuration failures, logs or fixtures.
