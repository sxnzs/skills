# simplify

Remove unnecessary code and state while preserving behavior. Use when asked to simplify, trim or clean up. For a new contract use api-design.

**Try:** "Simplify this module without changing the public API."

**Result:** Checked deletions or a reason to leave the code alone.

For “garden as you go”, [gardening](../../skills/engineering/simplify/references/gardening.md)
keeps cleanup inside the task's own changes. A similar issue in another
module becomes a follow-up, not an excuse to grow the diff.

[Read the portable instructions](../../skills/engineering/simplify/SKILL.md) · [Get Kit's original files](../../README.md#originals)

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| Repeated mistakes need a repository-wide rule | suggests [bonsai](../engineering/bonsai.md) |
| The obstacle is an unclear public contract | suggests [api-design](../design/api-design.md) |
| A deletion would change a capability | suggests [decisions](../productivity/decisions.md) |
| Independent subsystems warrant separate investigations | suggests [swarm](../engineering/swarm.md) |

Reached from [api-design](../design/api-design.md), [bonsai](../engineering/bonsai.md), [effect](../engineering/effect.md).
<!-- handoffs:end -->

## Credits

The scoped mode comes from the [local Gardening source](../../LINEAGE.md#bonsai-and-gardening).

"not just line count" — [Kit Langton, simplify](../../LINEAGE.md#simplify-61c4d63e56a2)
