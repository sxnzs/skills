# Eleven portable skills

The [personal bundle](../README.md#originals) has twelve entries because it
keeps Kit's original `pr-brief` separate. This guide describes the plugin.

| Skill | Result |
| --- | --- |
| [debug](engineering/debug.md) | A reproduction, cause and verified repair when requested. |
| [review](engineering/review.md) | Diff findings and a separate completion verdict. |
| [design](design/design.md) | Tested choices for UI, CLI output, visual direction and motion. |
| [bonsai](engineering/bonsai.md) | Focused agent setup or an explicitly approved, phased repository transformation. |
| [swarm](engineering/swarm.md) | A verified synthesis with explicit gaps. |
| [api-design](design/api-design.md) | A proposed interface or a prioritized audit. |
| [simplify](engineering/simplify.md) | Scoped gardening or a behavior-preserving simplification. |
| [first-principles](engineering/first-principles.md) | The layer responsible, alternatives and a decisive experiment. |
| [decisions](productivity/decisions.md) | One recommendation and the condition that changes it. |
| [catch-up](productivity/catch-up.md) | A short update or a single-branch briefing on scope, evidence and risk. |
| [effect](engineering/effect.md) | Version-checked implementation and focused tests. |

## Lanes

Lanes trace common workflows across both automatic continuations and closing suggestions; suggestions never start work on their own.

- **Resolve a failure**: debug → review → catch-up
- **Test an interface**: decisions → design → review
- **Verify tooling**: bonsai → review → debug
- **Understand an open choice**: catch-up → decisions → first-principles
- **Review and brief a branch**: review → catch-up → decisions
- **Redesign and prune code**: api-design → simplify
- **Investigate a constraint**: swarm → first-principles → api-design
- **Build and refine an Effect interface**: effect → api-design → simplify

## Handoffs

The diagram shows automatic continuations within the user's request. The
table also includes suggestions, which never start work on their own.
A missing skill doesn't block the current task.

<!-- handoffs:start -->
```mermaid
flowchart LR
  subgraph bucket_design[design]
    api_design[api-design]
    design[design]
  end
  subgraph bucket_engineering[engineering]
    bonsai[bonsai]
    debug[debug]
    effect[effect]
    first_principles[first-principles]
    review[review]
    simplify[simplify]
    swarm[swarm]
  end
  subgraph bucket_productivity[productivity]
    catch_up[catch-up]
    decisions[decisions]
  end
  api_design --> first_principles
  design --> decisions
  bonsai --> first_principles
  bonsai --> review
  debug --> first_principles
  debug --> review
  effect --> first_principles
  decisions --> catch_up
  decisions --> first_principles
```

| Skill | Runs | Suggests |
| --- | --- | --- |
| [api-design](design/api-design.md) | first-principles | simplify, effect, decisions, swarm |
| [design](design/design.md) | decisions | debug, review |
| [bonsai](engineering/bonsai.md) | first-principles, review | decisions, debug, simplify |
| [debug](engineering/debug.md) | first-principles, review | api-design, bonsai |
| [effect](engineering/effect.md) | first-principles | api-design, simplify |
| [first-principles](engineering/first-principles.md) | – | debug, swarm, api-design, decisions |
| [review](engineering/review.md) | – | debug, api-design, bonsai, catch-up |
| [simplify](engineering/simplify.md) | – | bonsai, api-design, decisions, swarm |
| [swarm](engineering/swarm.md) | – | bonsai, first-principles, catch-up, decisions |
| [catch-up](productivity/catch-up.md) | – | decisions, review |
| [decisions](productivity/decisions.md) | catch-up, first-principles | design |
<!-- handoffs:end -->
