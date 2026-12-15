# debug

> Prove the cause of a failure and verify the repair.

Try: "This test flakes under load. Find out why."

Build a fast loop that fails on the reported symptom. Increase an intermittent failure's frequency, minimize the input and rank explanations by the observation that would rule each out. Two failed fixes resting on one premise call for testing the premise.

For CLI failures, replay the same input against the program and its wrapper. Compare arguments, status and whether output was cut short. An empty list can hide a failed read.

## Example

A search result occasionally reverts to an earlier query. Make responses complete out of order and trace which result wins. A diagnosis request ends with the evidence. A fix request also needs a regression check and another run of the original scenario. If the symptom can't be reproduced, the suspected cause remains a hypothesis.

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| A suspected platform limit needs checking | runs [first-principles](../engineering/first-principles.md) |
| A repaired defect needs a completion check | runs [review](../engineering/review.md) |
| A missing test boundary makes the failure hard to reach | suggests [api-design](../design/api-design.md) |
| Reproducing the bug exposed a recurring setup gap | suggests [bonsai](../engineering/bonsai.md) |

Reached from [design](../design/design.md), [bonsai](../engineering/bonsai.md), [first-principles](../engineering/first-principles.md), [review](../engineering/review.md).
<!-- handoffs:end -->

## Credits

Sources and revisions are recorded in [LINEAGE](../../LINEAGE.md). The instructions are rewritten.

- "return only the count" — [Bloodborne, bounded queries](../../LINEAGE.md#blood-cli-observations)

- "Diagnosis loop for hard bugs and performance regressions." — [Matt Pocock, diagnosing-bugs](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/diagnosing-bugs/SKILL.md)
- "When two or more fixes that share one premise have failed the same gate, suspect the premise, not the fixes." — [poteto, principle-attack-the-premise](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-attack-the-premise/SKILL.md)
- "Trace each symptom to its root cause and fix it there; reproduce first, ask why until you reach it, resist nil-check guards that silence crashes." — [poteto, principle-fix-root-causes](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-fix-root-causes/SKILL.md)
