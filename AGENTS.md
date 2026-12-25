# skills

Public agent skills, shipped as a Claude Code plugin, a Codex plugin and via
skills.sh. Each skill is `skills/<bucket>/<name>/SKILL.md`; buckets are
`engineering`, `design` and `productivity`, and every bucket ships. Names are the
work a person says they are starting, not the technique inside it. `LINEAGE.md`
records what each skill learned from upstream sources. Credit lives there and
on the docs pages (short attributed quotes, links pinned to the recorded
revision); skill bodies are rewrites and never copy source text.

Keep only prose that changes a decision. Descriptions say what the skill
produces, then "Use when" with the phrases people actually say, then which
sibling skill to use instead. Keep them plain YAML: no `: ` or ` #`. Skill bodies
stay model-portable; model IDs, effort and workarounds go in `evals/MODELS.md`.
Every skill ends with a `## Handoffs` block: `- <when> → run|suggest **skill**`,
siblings by name only, never blocking if absent. Edit it in the `SKILL.md`, then
run `node scripts/graph.ts --write` to regenerate the graph and handoff tables
in `docs/`; a new skill also needs an inbound handoff. Only upstream skills belong
in `kit.lock.json`. Personal installs keep Kit's eight originals (including
`pr-brief`, a reference under `catch-up` in the plugin) plus four local skills.
Keep specialist methods in the skill's own `references/` tree, reachable by
conditional Markdown links from `SKILL.md` so a single-skill install works.
Lanes in `docs/README.md` may only use real handoffs.
How to write for agents is in `docs/agent-facing.md`.

Adding, renaming or moving a skill touches five places: its folder, its page at
`docs/<bucket>/<name>.md`, the `skills` array in `.claude-plugin/plugin.json`,
and the tables in `README.md` and `docs/README.md`. `site/atlas.js` has an
11-coordinate map cap (`sites`); adding a 12th skill switches the Atlas to list
view automatically. Releasing bumps `version` in
`package.json`, `.claude-plugin/plugin.json` and `.codex-plugin/plugin.json`
together, with a `CHANGELOG.md` entry.

Verify: `npm run check`
