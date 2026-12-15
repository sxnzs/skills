# Lineage

## Kit Langton

Seven portable entry points adapt eight methods from
[Kit Langton's site](https://skills.kitlangton.com/). The source links are
live. Each heading gives the first twelve characters of the SHA-256 digest
of the source studied. Full digests below match the [upstream index](https://skills.kitlangton.com/.well-known/skills.json)
and [download lock](kit.lock.json), which also pins the nine Effect references.
The personal installer downloads those files directly, outside the plugin.

#### api-design f49476638fb2

"if the inputs change later, should this value change too?" — [Kit Langton, api-design](https://skills.kitlangton.com/skills/api-design/SKILL.md)

SHA-256: `f49476638fb28083d0293f3629ad5fab0f9dfeb6c437a9dcca705f17914d95f2`

[api-design](docs/design/api-design.md): Test ownership, legal states and concurrent updates at the call site.

#### simplify 61c4d63e56a2

"not just line count" — [Kit Langton, simplify](https://skills.kitlangton.com/skills/simplify/SKILL.md)

SHA-256: `61c4d63e56a2b0c8436596e5e19e8d3df29209325e77cde5166c9e038ac7e6da`

[simplify](docs/engineering/simplify.md): Reject a smaller module that hands its bookkeeping to callers.

#### swarm 3ea508e55567

"spot-check high-impact fast-worker claims" — [Kit Langton, swarm](https://skills.kitlangton.com/skills/swarm/SKILL.md)

SHA-256: `3ea508e555674a988757d1b740bb6169f5a541770c1cf861200fe1661cefbd8b`

[swarm](docs/engineering/swarm.md): Resolve disagreements against the actual revision, not a vote.

#### effect 555dc33c927e

"let exhausted failures remain visible" — [Kit Langton, effect](https://skills.kitlangton.com/skills/effect/SKILL.md)

SHA-256: `555dc33c927ebb461cc59014ab7e520c1df955e779db4a84a10cc810f0ee200b`

[effect](docs/engineering/effect.md): Distinguish outages from missing data and test writes whose replies get lost.

#### first-principles 70e93d1b0ed7

"only in the wrapper or API surface we use?" — [Kit Langton, first-principles](https://skills.kitlangton.com/skills/first-principles/SKILL.md)

SHA-256: `70e93d1b0ed75ee3d1b00701b311cb272b551ce2b069582540f5407ad55d1d2e`

[first-principles](docs/engineering/first-principles.md): Locate the layer that enforces a claimed restriction before accepting it.

#### decisions 9779ad8a1452

"the single tipping point that flips the choice" — [Kit Langton, decisions](https://skills.kitlangton.com/skills/decisions/SKILL.md)

SHA-256: `9779ad8a145275c96c6e826969bddae3c02979d7e4b17160571884174d6cdce4`

[decisions](docs/productivity/decisions.md): State what would change a recommendation. In a walkthrough, use each answer to revise the next question.

#### pr-brief 866eb70743a1

"Suggested reruns are not proof the tests passed." — [Kit Langton, pr-brief](https://skills.kitlangton.com/skills/pr-brief/SKILL.md)

SHA-256: `866eb70743a1b072ee07a809f07c847aaf4c25ede77f7f5d98ab59fd3739fdc8`

[catch-up, PR mode](docs/productivity/catch-up.md): Check the comparison range and separate observed evidence from residual merge risk.

#### catch-up 00c31990e6a7

"Report what changed since the last check-in" — [Kit Langton, catch-up](https://skills.kitlangton.com/skills/catch-up/SKILL.md)

SHA-256: `00c31990e6a7cb0c394dee8318a58fee6b51291517415cde4275cb21c8c79dc9`

[catch-up](docs/productivity/catch-up.md): Group status by outcome and distinguish a catch-up from a request for action.

## Local skills

| Author / pack | Pinned source |
| --- | --- |
| @poteto / pstack | [cursor/plugins at fae2c6e](https://github.com/cursor/plugins/tree/fae2c6ed95821bd85f614a73e4842e13229fa5e5/pstack) |
| @dexhorthy / HumanLayer | [humanlayer/skills at ca7c808](https://github.com/humanlayer/skills/tree/ca7c8088db69e315a8b2deea43820270457f8f3c) |
| @emilkowalski | [emilkowalski/skills at d16ebe6](https://github.com/emilkowalski/skills/tree/d16ebe60d09a5ba2afcb7054ede9d0a10c9f6128) |
| @mattpocock | [mattpocock/skills at d81f3a1](https://github.com/mattpocock/skills/tree/d81f3a183412e71a5b1e84ca21bc1a35eea03a60) |

- [debug](docs/engineering/debug.md) combines Matt Pocock's fast reproduction
  loop with pstack's check for a shared false assumption across failed repairs.
- [review](docs/engineering/review.md) combines Matt's intent and standards
  checks, pstack's safety evidence and a separate completion verdict.
- [design](docs/design/design.md) combines prototype comparisons from Matt,
  HumanLayer and Emil Kowalski with Emil's motion and gesture checks.
- [bonsai, setup mode](docs/engineering/bonsai.md) draws on HumanLayer's control
  loops, pstack's verification scripts and Matt's guardrails. Kit's swarm
  handles delegation rather than a second local orchestration protocol.

## Bonsai and Gardening

- The owner's Agent Kit Bonsai at `ac6af1f98fa466d447f225de392b65de8a1a412d`
  informed [bonsai](docs/engineering/bonsai.md). Keep the clean baseline,
  explicit scope, five phases and resumable gates; separate routine setup
  from full transformation. Source SHA-256:
  `1557fcf5184d55ae46ec28f89be7642efe7a6e2852cb75d55cbedd8767e26cd1`.
- The owner's synced Gardening skill informed [simplify](docs/engineering/simplify.md).
  Preserve the active diff boundary and report larger work separately.
  Source SHA-256: `90c49a1979e1ffc257659cd9c9666534273d37ce7a822150d93f4c0a8812633f`.

## Blood CLI observations

The [Bloodborne guide at 25f5d69](https://github.com/sxnzs/bloodborne/blob/25f5d692f7ab2706dbbe4b471f3b811a529c1645/BLOOD.md)
illustrates bounded queries: "return only the count". The local checkout also
had unpublished wrapper and Scout changes, so the observations below are from
direct probes, not claims about that revision. Local guide SHA-256:
`4a6d31b7fd92cce80c9824af12769c4304083deded8ec5c3b885e828be13b6c0`.

Tested bgrep 0.1.7, bfd 0.1.2, bdu, bjq and bawk 0.1.1. A repeated term
showed why counts need units. An empty match and a missing file had different
exit statuses. Two adjacent counts printed as one number without separators.
Scout supplied candidate sites, not exhaustive coverage. These observations
inform debug, review, design, bonsai and the plugin's swarm. The
[smoke test](skills/engineering/bonsai/examples/blood-smoke.sh) checks
the standalone commands, not the host's output limits or permission policy.
