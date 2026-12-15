# design

> Settle interaction, visual and motion decisions on the real surface.

Try: "Compare these flows and tune the transition."

Start with the user's task and the smallest surface where the alternatives differ. Use realistic content and comparable execution. Keep the exploration available when the user wants to choose.

- **CLI output:** compare human and machine views on the same inputs. Distinguish empty, incomplete and failed results. See [terminal design](../../skills/design/design/references/cli.md).
- **Interactions:** try the task, including keyboard access, feedback and failure recovery.
- **Visual direction:** inspect full-size renderings, narrow widths, contrast and hierarchy. Record the actual type, spacing and color values.
- **Motion:** test reversals, gesture continuity and reduced motion in playback. Open the [browser examples](../../skills/design/design/examples/index.html) locally to try interruption and release velocity.

## Example

"Compare immediate copy feedback with a short delay." Keep the toolbar layout fixed and test the button in context. Don't create two new screens. A prototype settles a decision; production edits require an implementation request.

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| A user preference or audience choice blocks the design | suggests [decisions](../productivity/decisions.md) |
| A reproducible defect needs diagnosis | suggests [debug](../engineering/debug.md) |
| A delivered interface needs verification | suggests [review](../engineering/review.md) |

Reached from [decisions](../productivity/decisions.md).
<!-- handoffs:end -->

## Credits

Sources and revisions are recorded in [LINEAGE](../../LINEAGE.md). The instructions are rewritten.

- "return only the count" — [Bloodborne, bounded queries](../../LINEAGE.md#blood-cli-observations)

- "rendered behind a visual picker so you can flip through them live and promote the one that feels right" — [Emil Kowalski, prototype](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/prototype/SKILL.md)
- "Build 2-3 competing prototypes and compare side by side before committing." — [poteto, principle-exhaust-the-design-space](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-exhaust-the-design-space/SKILL.md)
- "Pick the smallest view that makes the key point clear." — [HumanLayer, show-me](https://github.com/humanlayer/skills/blob/ca7c8088db69e315a8b2deea43820270457f8f3c/plugins/show-me/skills/show-me/SKILL.md)
- "the invisible details that make software feel great" — [Emil Kowalski, emil-design-eng](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/emil-design-eng/SKILL.md)
- "ship fewer polished features over more rough ones" — [poteto, principle-experience-first](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-experience-first/SKILL.md)
- "should it animate at all, what purpose" — [Emil Kowalski, animate](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/animate/SKILL.md)
- "reject everything that shouldn't" — [Emil Kowalski, find-animation-opportunities](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/find-animation-opportunities/SKILL.md)
- "Default to flagging; approval is earned." — [Emil Kowalski, review-animations](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/review-animations/SKILL.md)
- "fluid, physical motion" — [Emil Kowalski, apple-design](https://github.com/emilkowalski/skills/blob/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128/skills/apple-design/SKILL.md)
