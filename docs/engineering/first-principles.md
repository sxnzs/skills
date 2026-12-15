# first-principles

Locate and test an apparent limitation. Use when a tool, API or library seems unable to do something. Interface design uses api-design.

**Try:** "Does the service really require a full upload?"

**Result:** The layer responsible, alternatives and a decisive experiment.

[Read the portable instructions](../../skills/engineering/first-principles/SKILL.md) · [Get Kit's original files](../../README.md#originals)

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| The claimed limit turns out to be a reproducible defect | suggests [debug](../engineering/debug.md) |
| Primary sources and runtime observations need independent investigation | suggests [swarm](../engineering/swarm.md) |
| A supported route needs a caller-facing contract | suggests [api-design](../design/api-design.md) |
| Competing solutions require a product trade-off | suggests [decisions](../productivity/decisions.md) |

Reached from [api-design](../design/api-design.md), [bonsai](../engineering/bonsai.md), [debug](../engineering/debug.md), [effect](../engineering/effect.md), [swarm](../engineering/swarm.md), [decisions](../productivity/decisions.md).
<!-- handoffs:end -->

## Credits

"only in the wrapper or API surface we use?" — [Kit Langton, first-principles](../../LINEAGE.md#first-principles-70e93d1b0ed7)
