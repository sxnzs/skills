# bonsai

Choose **setup** for a recurring agent problem. Choose **transformation**
only when you want to change the structure of an entire repository.
Invoking Bonsai alone doesn't authorize a rewrite.

## Setup

"Agents keep guessing the test command." Verify the command in the current
checkout, fix the smallest gap and stop. [Agent setup](../../skills/engineering/bonsai/references/agent-setup.md)
also covers project-local instructions and verification loops.

## Transformation

"Plan a whole-repo Bonsai pass." Start with a clean tree and passing baseline.
Propose the first phase and its checks. A planning request ends at the plan.

The [five phases](../../skills/engineering/bonsai/references/transformation.md)
enforce dependency boundaries, migrate repeated mistakes, prune dead code,
prove runtime behavior and remove redundant instructions. Each phase needs
approval, a passing gate and a checkpoint. A failed check stops progression.

## Check the tool boundary

Try the [tool checks](../../skills/engineering/bonsai/references/tool-checks.md) on a disposable input. The optional Blood smoke test covers five binaries. Test your actual agent wrapper separately before relying on its output.

## When to delegate

Keep a single investigation when one search or command settles the question. For independent investigations, use a common revision, separate questions and one owner to verify disputed claims. A missing worker result is a coverage gap, not agreement. No particular harness is required.

## Boundaries

Propose changes to hooks, permissions, CI, scheduled jobs and global settings before enabling them. Confirm whether they belong to this project or every project.

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| A tool appears to contradict its documentation | runs [first-principles](../engineering/first-principles.md) |
| An implemented gate needs a completion check | runs [review](../engineering/review.md) |
| A design decision needs the user's judgment | suggests [decisions](../productivity/decisions.md) |
| A reproducible product failure blocks setup or a check | suggests [debug](../engineering/debug.md) |
| The remaining work is a narrow cleanup | suggests [simplify](../engineering/simplify.md) |

Reached from [debug](../engineering/debug.md), [review](../engineering/review.md), [simplify](../engineering/simplify.md), [swarm](../engineering/swarm.md).
<!-- handoffs:end -->

## Credits

The staged workflow comes from the [local Bonsai source](../../LINEAGE.md#bonsai-and-gardening).

Sources and revisions are recorded in [LINEAGE](../../LINEAGE.md). The instructions are rewritten.

- "return only the count" — [Bloodborne, bounded queries](../../LINEAGE.md#blood-cli-observations)

- "A generated skill that was never executed is a draft, not a deliverable." — [poteto, create-verification-skill](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/create-verification-skill/SKILL.md)
- "Encode the rule as a lint, metadata flag, runtime check, or script instead of more text." — [poteto, principle-encode-lessons-in-structure](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-encode-lessons-in-structure/SKILL.md)
- "improve a CLAUDE.md file using <important if> blocks to improve instruction adherence" — [HumanLayer, improve-claude-md](https://github.com/humanlayer/skills/blob/ca7c8088db69e315a8b2deea43820270457f8f3c/plugins/improve-claude-md/skills/improve-claude-md/SKILL.md)
- "sensor, controller, actuator under disturbances" — [HumanLayer, design-control-loop](https://github.com/humanlayer/skills/blob/ca7c8088db69e315a8b2deea43820270457f8f3c/plugins/design-control-loop/skills/design-control-loop/SKILL.md)
- "Set up Claude Code hooks to block dangerous git commands" — [Matt Pocock, git-guardrails-claude-code](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/misc/git-guardrails-claude-code/SKILL.md)
- "spot-check high-impact fast-worker claims" — [Kit Langton, swarm](../../LINEAGE.md#swarm-3ea508e55567)
