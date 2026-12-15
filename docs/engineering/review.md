# review

> Find defects in a change or check whether the promised work is done.

Try: "Review this branch and tell me if it's actually done."

These are separate questions, even on the same branch.

| Request | Evidence | Result |
| --- | --- | --- |
| Review the diff | Merge-base comparison or scoped working changes, requirements, callers, tests and repo rules | Findings by intent and standards, with location, trigger and consequence |
| Verify completion | Original request, actual artifacts, observed behavior and required checks | PASS, FAIL or UNVERIFIED |

To verify "all files shipped", compare the expected and actual paths. Equal counts can hide a missing file and an unrelated extra. Treat sampled or truncated output as incomplete.

When reviewers disagree, trace the disputed path against the same revision. A guard in the UI might not protect an importer. No findings is a valid review result, not a substitute for verifying completion.

## Example

A command passes its unit tests but the requested download isn't present. Verify the artifact itself. A demonstrably missing deliverable fails; lack of access to the environment leaves the claim unverified. Neither request authorizes fixes.

<!-- handoffs:start -->
## Handoffs

| When | Then |
| --- | --- |
| A reported failure needs root-cause investigation | suggests [debug](../engineering/debug.md) |
| A confusing contract needs redesign | suggests [api-design](../design/api-design.md) |
| Missing evidence is a recurring tooling problem | suggests [bonsai](../engineering/bonsai.md) |
| The reader needs a status or branch summary | suggests [catch-up](../productivity/catch-up.md) |

Reached from [design](../design/design.md), [bonsai](../engineering/bonsai.md), [debug](../engineering/debug.md), [catch-up](../productivity/catch-up.md).
<!-- handoffs:end -->

## Credits

Sources and revisions are recorded in [LINEAGE](../../LINEAGE.md). The instructions are rewritten.

- "return only the count" — [Bloodborne, bounded queries](../../LINEAGE.md#blood-cli-observations)

- "spot-check high-impact fast-worker claims" — [Kit Langton, swarm](../../LINEAGE.md#swarm-3ea508e55567)
- "Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes" — [Matt Pocock, code-review](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/code-review/SKILL.md)
- "prove the one fact it's safe because of by running real code instead of writing it up" — [poteto, blast-radius](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/blast-radius/SKILL.md)
- "Verify against the real artifact (run the feature, read the actual value, inspect the diff), not a proxy, self-report, or 'it compiles.'" — [poteto, principle-prove-it-works](https://github.com/cursor/plugins/blob/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack/skills/principle-prove-it-works/SKILL.md)
