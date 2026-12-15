# Decode at the boundary

Start with one schema for the wire contract. Derive its TypeScript type and
reuse field definitions instead of maintaining a handwritten twin. Use
`Schema.Struct` for plain records unless the project needs class behavior.

Distinguish an omitted key from a present null or undefined. Test each
representation the protocol permits. Apply defaults only when absence really
means the default. Represent exclusive outcomes as tagged variants. Brand
validated identifiers when mixing two valid IDs would be a domain error.

Use `Schema.decodeUnknownEffect` for raw data. For construction inside the
program prefer `makeEffect` when validation belongs in the error channel;
reserve throwing construction for contexts where a thrown error is intended.
Use the actual runtime tag when handling a namespaced error.
