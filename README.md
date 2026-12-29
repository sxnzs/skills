# Skills

Eleven portable agent workflows for debugging, review, design, decisions and status updates, browsable in [Skill Atlas](https://sxnzs.github.io/skills/) ([build locally](#skill-atlas)) with raw files, install commands and an agent index.

[![Skill Atlas interactive map of 11 portable agent skills](docs/assets/skill-atlas.png)](https://sxnzs.github.io/skills/)

### Quick install

Pick one route so you don't install duplicates (details under [Portable plugin](#portable-plugin)):

```sh
# Any agent, as files you own (skills.sh)
npx skills@latest add sxnzs/skills

# Claude Code plugin
claude plugin marketplace add sxnzs/skills && claude plugin install sxnzs-skills@sxnzs

# Codex plugin
codex plugin marketplace add sxnzs/skills && codex plugin add sxnzs-skills@sxnzs
```

Choose one edition:

- **[Portable plugin](#portable-plugin) · 11 skills.** PR briefings live in
  `catch-up`, scoped gardening in `simplify` and agent setup in `bonsai`.
- **[Personal bundle](#originals) · 12 skills.** [Kit Langton's eight originals](https://skills.kitlangton.com/)
  stay unchanged, including standalone `pr-brief`, alongside `debug`, `review`,
  `design` and `bonsai`.

## Why these beat generic prompts (example: `catch-up`)

Generic status requests dump branch lists, raw SHAs and logs you have to decode.
[`catch-up`](skills/productivity/catch-up/SKILL.md) leads with the answer in plain English:

**Before** (generic prompt):
> Branch `feat/import-v2` (3 commits ahead, SHA `a91f4c2`): added csv/json/yaml parsers, unit tests passed locally in 412ms.
> Branch `feat/export` is currently blocked pending receipt of fixture dataset from partner.
> Large-file stress suite (`tests/perf/big.spec.ts`) has not been executed yet; `docs/` and `auth/` show zero diff.

**After** (`catch-up`):
> **Import is ready. Export is waiting on sample data.** Three formats now pass the round-trip check. The large-file test hasn't run. Nothing else changed.

## Portable catalog

| Skill | Try |
| --- | --- |
| [debug](docs/engineering/debug.md) | Reproduce this intermittent failure and fix the cause. |
| [review](docs/engineering/review.md) | Check the diff and verify the promised result. |
| [design](docs/design/design.md) | Tune this interaction or make CLI output easier to read. |
| [bonsai](docs/engineering/bonsai.md) | Set up agent checks here, without restructuring the repo. |
| [swarm](docs/engineering/swarm.md) | Investigate this from independent angles, then reconcile the findings. |
| [api-design](docs/design/api-design.md) | Design the upload API from the caller's side. |
| [simplify](docs/engineering/simplify.md) | Garden as you go, only in the lines this task changes. |
| [first-principles](docs/engineering/first-principles.md) | Does the service really require a full upload? |
| [decisions](docs/productivity/decisions.md) | Walk me through the remaining choices one by one. |
| [catch-up](docs/productivity/catch-up.md) | Catch me up since yesterday, or brief me on this PR. |
| [effect](docs/engineering/effect.md) | Test this Effect service under timeout and cancellation. |

## Originals

From this checkout with Node 24+, pick a **new** directory. For all twelve
skills, including the four local workflows and their references and examples:

```sh
npm run personal -- ../personal-skills-v2
```

For Kit's eight originals and nine Effect references only:

```sh
npm run kit -- ../kit-originals
```

The command fetches directly from Kit's site, verifies each downloaded file against
[the pinned SHA-256 values](kit.lock.json) before writing, and refuses to
overwrite an existing directory. Choose a fresh location outside this checkout
when using it as your agent's skill directory, or move the resulting folders
into your agent's skills directory after reviewing them. Keep all files
beside each original `SKILL.md`. Kit's swarm requires compatible Code Mode tools.

## Portable plugin

The plugin ships the same four local skills plus seven entry points adapted from Kit's eight. Its
[handoff map](docs/README.md) links related tasks. Each skill also works
by itself. Swarm can fall back to local checks if delegation is unavailable.

Pick one route. Installing more than one gives you every skill twice.

<details>
<summary><strong>Claude Code plugin</strong></summary>

```bash
claude plugin marketplace add sxnzs/skills
claude plugin install sxnzs-skills@sxnzs
```

Or from inside a session: `/plugin marketplace add sxnzs/skills`, then
`/plugin install sxnzs-skills@sxnzs`. You get the whole set as a managed bundle.
New releases arrive when you run `claude plugin update sxnzs-skills@sxnzs`, or
automatically if you enable auto-update for `sxnzs` under `/plugin` →
Marketplaces.

</details>

<details>
<summary><strong>Codex plugin</strong></summary>

```bash
codex plugin marketplace add sxnzs/skills
codex plugin add sxnzs-skills@sxnzs
```

</details>

<details>
<summary><strong>Any agent, as files you own (skills.sh)</strong></summary>

```bash
npx skills@latest add sxnzs/skills
```

Pick the skills and agents you want. The files land in your project or home
directory, so you can edit them; run `npx skills update` when you want my
changes. One skill at a time:

```bash
npx skills@latest add sxnzs/skills --skill=api-design
```

</details>

## Updating from the previous collection

Use `review` to find defects or verify delivery. For a briefing, use `catch-up`
in the plugin or `pr-brief` in the personal bundle. Use `debug` for failures
and `first-principles` for a suspected limitation.

Replace `agent-setup` with `bonsai` in shortcuts. Setup stops at the named
problem. A whole-repository transformation requires an explicit request,
a green baseline and approval for each phase. The portable plugin never
starts `bonsai`, `swarm` or `simplify` from another skill automatically.

In the personal bundle, ask `bonsai` to propose a project-local gardening
policy if you want cleanup during edits. Nothing changes global instructions.
If you already generated a bundle, use a fresh directory and review any local
edits before switching. Don't merge the folders and leave stale entry points.

Blood is optional. For a local check with all five CLIs on PATH, run
`npm run check:blood`. See [the tool guide](skills/engineering/bonsai/references/tool-checks.md)
for host checks, examples and what empty or incomplete results mean.

For local plugin development, `scripts/link-skills.sh DIR` links the portable
skills to a chosen directory. Run `node scripts/graph.ts --write` after
changing handoffs, then `npm run check`. The checks don't download upstream
files or measure agent performance. See [behavioral cases](evals/README.md).

## Skill Atlas

Build the static site from a Git checkout (Node 24+, no dependencies):

```sh
SITE_URL=http://localhost:8000/ npm run site
python3 -m http.server 8000 --bind 127.0.0.1 --directory artifacts/site
```

Open [the map](http://localhost:8000/) or [the agent index](http://localhost:8000/llms.txt).
The build uses the portable catalog above for order and prompts. It
publishes tracked skill files with their companion files, never the
personal bundle.
The agent endpoints are `skill.md`, `llms.txt`, `llms-full.txt` and
`.well-known/skills.json`. The last lists file sizes and SHA-256 digests.

To publish, choose **GitHub Actions** as the repository's Pages source, then
run **Publish Skill Atlas** manually from main. For a different host, set
`SITE_URL` to its public base URL when building. Upload only `artifacts/site/`,
including `.well-known/`. The bundled Newsreader and DM Sans fonts are from
Fontsource, with their licenses in [site/fonts](site/fonts/).

## Sources and licensing

[LINEAGE.md](LINEAGE.md) records the sources and exact revisions studied.
The [MIT license](LICENSE) covers this repository's code and adaptations;
it doesn't relicense files downloaded directly from Kit's site.
