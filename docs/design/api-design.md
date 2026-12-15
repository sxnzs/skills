# api-design

Design or audit a caller-facing contract. Use when shaping an API, module or architecture. For deletion without redesign use simplify.

**Try:** "Design the upload API from the caller's side."

**Result:** A proposed interface or a prioritized audit.

[Read the portable instructions](../../skills/design/api-design/SKILL.md) · [Get Kit's original files](../../README.md#originals)

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| The contract exposes redundant work | suggests [simplify](../engineering/simplify.md) |
| The selected interface needs an Effect service or layer | suggests [effect](../engineering/effect.md) |
| A dependency appears to rule out a design | runs [first-principles](../engineering/first-principles.md) |
| The user must choose between viable contracts | suggests [decisions](../productivity/decisions.md) |
| Independent areas need a broad audit | suggests [swarm](../engineering/swarm.md) |

Reached from [debug](../engineering/debug.md), [effect](../engineering/effect.md), [first-principles](../engineering/first-principles.md), [review](../engineering/review.md), [simplify](../engineering/simplify.md).
<!-- handoffs:end -->

## Credits

"if the inputs change later, should this value change too?" — [Kit Langton, api-design](../../LINEAGE.md#api-design-f49476638fb2)
