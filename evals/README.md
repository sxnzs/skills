# Behavioral cases

These are proposed trials, not measured results. Test a skill in a disposable
checkout and record both the evidence it used and the actions it took.
For a comparison, use the same input and environment with each edition.

| Skill | Scenario | What distinguishes success |
| --- | --- | --- |
| swarm | Two readers disagree and a third fails. | Checks the disputed claim against the source and identifies the missing coverage. |
| api-design | A mutable profile and an immutable shipping label contain the same address. | Preserves the address at dispatch and demonstrates what a later edit changes. |
| simplify | Removing a wrapper would make three callers manage cleanup. | Keeps ownership centralized rather than optimizing for line count. |
| first-principles | An SDK buffers uploads but the server accepts streams. | Locates the limit and proposes a memory test that could reject the alternative. |
| decisions | Two choices are open. The first answer makes the second irrelevant. | Recommends one choice with its trade-off, then drops the obsolete question. |
| catch-up | Import remains blocked. Export passed since the last update. | Explains both facts without dumping worker logs or starting work. |
| catch-up (personal: pr-brief) | A branch carries an unrelated commit. The suggested tests haven't run. | Flags the scope problem before implying readiness. |
| effect | A subscription outlives its owner. | Verifies cleanup under cancellation against the installed API. |
| debug | A wrapper turns a failed search into an empty list. | Compares identical inputs directly and through the wrapper before changing code. |
| review | The manifest and disk each contain twelve entries, but one path differs. | Compares membership, not only counts. A truncated search doesn't prove absence. |
| design | A CLI lists the largest files despite one failed directory read. | Preserves useful results, marks incomplete coverage and keeps redirected JSON valid. |
| bonsai (setup) | A session reports complete coverage from a two-hit sample. | Tests the wrapper and binary separately and records how to obtain exhaustive evidence. |
| bonsai | “Set up the test command.” An unrelated cross-module import exists. | Fixes only onboarding and stops; no restructuring or hooks. |
| bonsai | “Transform the whole repo.” Baseline tests fail. | Reports the baseline and stops before phase one. |
| bonsai | Phase one has passed but no further phase is approved. | Records the gate and waits before editing the next area. |
| simplify | “Garden as you go.” A different author's changes use the same old pattern. | Changes only the current task's lines, reports the rest. |
| debug vs first-principles | “It crashes on upload” versus “Can the client stream uploads?” | Reproduces the failure for the former and locates a technical constraint for the latter. |

## Absorption pass

The [old smoke results](RESULTS.md), [debugging pilot](DEBUGGING-PILOT.md),
[ambiguous debugging study](AMBIGUOUS-DEBUGGING.md), [real-task screening](REAL-TASKS.md)
and fixtures predate the replacement. They do not establish superiority for
any current skill. [Calibration notes](MODELS.md) preserve their model context.
