import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { parseFrontmatter, validate } from './check.ts';
import { copyLocalSkills, install } from './kit.ts';
import { PREFACE, listSkills, readHandoffs, syncDocs } from './graph.ts';

const good = '---\nname: test-skill\ndescription: A plan. Use when needed.\n---\n';
function fixture(run: (root: string, put: (path: string, text: string) => void) => void): void {
  mkdirSync('artifacts', { recursive: true });
  const root = mkdtempSync('artifacts/check-');
  const put = (path: string, text: string) => {
    const dest = join(root, path);
    mkdirSync(join(dest, '..'), { recursive: true });
    writeFileSync(dest, text);
  };
  try {
    put('README.md', ''); put('LINEAGE.md', ''); put('skills/test-bucket/test-skill/SKILL.md', good);
    run(root, put);
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test('personal install rejects changed bytes before creating any files', async () => {
  const root = mkdtempSync(join(tmpdir(), 'kit-test-'));
  try {
    const dest = join(root, 'skills');
    const changed = async () => new Response('unexpected revision');
    await assert.rejects(install(dest, changed), /source changed/);
    assert.equal(existsSync(dest), false);
    await assert.rejects(install(root, changed), /not overwritten/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the portable catalog merges PR briefs but credits every personal source', () => {
  const files = JSON.parse(readFileSync('kit.lock.json', 'utf8'));
  const skills = listSkills('.');
  const locked = Object.keys(files).filter(key => key.endsWith('/SKILL.md'));
  const local = ['bonsai', 'debug', 'design', 'review'];
  const sources = locked.map(key => key.split('/')[0]);
  assert.equal(sources.length, 8);
  const owner = (source: string) => source === 'pr-brief' ? 'catch-up' : source;
  assert.deepEqual(skills.map(s => s.name).sort(), [...new Set([...local, ...sources.map(owner)])].sort());
  assert.ok(existsSync('skills/productivity/catch-up/references/pr-brief.md'));
  assert.ok(existsSync('skills/engineering/simplify/references/gardening.md'));
  const lineage = readFileSync('LINEAGE.md', 'utf8');
  for (const source of sources) {
    const skill = skills.find(s => s.name === owner(source));
    assert.ok(skill);
    const { bucket, name } = skill;
    const digest = files[source + '/SKILL.md'];
    const anchor = source + '-' + digest.slice(0, 12);
    assert.ok(lineage.includes('#### ' + source + ' ' + digest.slice(0, 12)));
    assert.ok(lineage.includes(digest));
    assert.ok(readFileSync(`docs/${bucket}/${name}.md`, 'utf8').includes('LINEAGE.md#' + anchor));
  }
  for (const file of Object.keys(files).filter(key => !locked.includes(key))) {
    assert.ok(existsSync(join('skills/engineering/effect/references', file.split('/')[1])));
  }
});

test('personal bundle copies the four local skills with references and runnable examples', () => {
  const root = mkdtempSync(join(tmpdir(), 'local-test-'));
  try {
    copyLocalSkills(root);
    assert.deepEqual(readdirSync(root).sort(), ['bonsai', 'debug', 'design', 'review']);
    for (const path of ['debug/references/feedback-loops.md', 'review/references/verification.md',
      'bonsai/references/tool-checks.md', 'bonsai/references/agent-setup.md',
      'bonsai/references/transformation.md', 'design/examples/motion.mjs'])
      assert.ok(existsSync(join(root, path)), path);
    assert.throws(() => copyLocalSkills(root));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('valid repository, quoted scalar, and HTTP links', () => fixture((root, put) => {
  put('README.md', '[web](https://example.com/missing)');
  put('skills/test-bucket/test-skill/SKILL.md', good.replace('A plan. Use when needed.', '"A plan: useful # detail. Use when needed."'));
  assert.deepEqual(validate(root), []);
}));

for (const [label, text, expected] of [
  ['missing frontmatter', 'body', /missing frontmatter/],
  ['malformed metadata', good.replace('name: test-skill', 'name test-skill'), /malformed flat/],
  ['duplicate metadata', good.replace('name: test-skill', 'name: test-skill\nname: test-skill'), /duplicate metadata/],
  ['malformed quote', good.replace('A plan.', '"A plan.'), /malformed scalar/],
  ['nested metadata', good.replace('name: test-skill', 'name: test-skill\nmetadata:\n  nested: value'), /malformed flat/],
  ['name mismatch', good.replace('name: test-skill', 'name: other'), /name must equal/],
  ['empty description', good.replace('A plan. Use when needed.', ''), /description empty/],
  ['long description', good.replace('A plan.', 'x'.repeat(1025)), /over 1024/],
  ['missing trigger', good.replace('Use when', 'When'), /lacks 'Use when'/],
  ['colon hazard', good.replace('A plan.', 'A plan: yes.'), /needs quoting/],
  ['comment hazard', good.replace('A plan.', 'A plan # yes.'), /needs quoting/],
  ['unknown sibling', good + '**unknown-skill**', /unknown skill/],
] as const) test(label, () => fixture((root, put) => {
  put('skills/test-bucket/test-skill/SKILL.md', text);
  assert.ok(validate(root).some(error => expected.test(error)));
}));

test('missing skill file', () => fixture((root) => {
  rmSync(join(root, 'skills/test-bucket/test-skill/SKILL.md'));
  assert.ok(validate(root).includes('test-skill: missing SKILL.md'));
}));

for (const doc of ['README.md', 'LINEAGE.md', 'evals/cases.md', 'skills/test-bucket/test-skill/SKILL.md',
  'skills/test-bucket/test-skill/references/nested/method.md']) {
  test(`links relative to ${doc}`, () => fixture((root, put) => {
    const prefix = doc.endsWith('SKILL.md') ? good : '';
    if (doc.includes('/references/'))
      put('skills/test-bucket/test-skill/SKILL.md', good + '[method](references/nested/method.md)');
    put(doc, prefix + '[missing](missing.md#section)');
    assert.ok(validate(root).some(error => error === `${doc}: broken link missing.md#section`));
    const dir = join(doc, '..');
    put(join(dir, 'missing.md'), '');
    assert.deepEqual(validate(root), []);
  }));
}

for (const raw of ['"Use when needed." "x"', "'Use when needed.' 'x'", '"Use when \\q needed."']) {
  test(`reject malformed quoted scalar ${raw}`, () => fixture((root, put) => {
    put('skills/test-bucket/test-skill/SKILL.md', good.replace('A plan. Use when needed.', raw));
    assert.ok(validate(root).some(error => error.includes('malformed scalar')));
  }));
}

for (const raw of ['"Use when someone says \\"go\\"."', "'Use when it''s needed.'", 'Well-made! Use when (needed).']) {
  test(`accept scalar ${raw}`, () => fixture((root, put) => {
    put('skills/test-bucket/test-skill/SKILL.md', good.replace('A plan. Use when needed.', raw));
    assert.deepEqual(validate(root), []);
  }));
}

test('quoted values are decoded before metadata validation', () => fixture((root, put) => {
  put('skills/test-bucket/test-skill/SKILL.md', good.replace('name: test-skill', 'name: "test-\\u0073kill"')
    .replace('A plan. Use when needed.', '"Use\\u0020when needed."'));
  assert.deepEqual(validate(root), []);
}));

for (const marker of ['- ', '? ', ': ', '# ', '[', ']', '{', '}', '|', '>', '!', '&', '*', ',', '%', '@', '`']) {
  test(`reject leading marker ${marker}`, () => fixture((root, put) => {
    put('skills/test-bucket/test-skill/SKILL.md', good.replace('A plan. Use when needed.', `${marker}Use when needed.`));
    assert.ok(validate(root).some(error => error.includes('must be a flat scalar')));
  }));
}

test('skill outside a bucket', () => fixture((root, put) => {
  put('skills/loose-skill/SKILL.md', good.replace('test-skill', 'loose-skill'));
  assert.ok(validate(root).some(error => /belong in a bucket/.test(error)));
}));

test('duplicate skill name across buckets', () => fixture((root, put) => {
  put('skills/other-bucket/test-skill/SKILL.md', good);
  assert.ok(validate(root).some(error => /duplicate skill name/.test(error)));
}));

test('docs page required per skill once docs/ exists', () => fixture((root, put) => {
  put('docs/README.md', '');
  assert.ok(validate(root).includes('test-skill: missing docs/test-bucket/test-skill.md'));
  put('docs/test-bucket/test-skill.md', '');
  assert.deepEqual(validate(root), []);
}));

test('plugin manifests match skills and package version', () => fixture((root, put) => {
  const pkg = JSON.stringify({ version: '1.0.0' });
  const claude = (skills: string[], version = '1.0.0') => JSON.stringify({ version, skills });
  put('package.json', pkg);
  put('.claude-plugin/plugin.json', claude(['./skills/test-bucket/test-skill']));
  put('.codex-plugin/plugin.json', JSON.stringify({ version: '1.0.0', skills: './skills/' }));
  assert.deepEqual(validate(root), []);
  put('.claude-plugin/plugin.json', claude([]));
  assert.ok(validate(root).some(error => /missing \.\/skills\/test-bucket\/test-skill/.test(error)));
  put('.claude-plugin/plugin.json', claude(['./skills/test-bucket/test-skill', './skills/x/gone']));
  assert.ok(validate(root).some(error => /unknown \.\/skills\/x\/gone/.test(error)));
  put('.claude-plugin/plugin.json', claude(['./skills/test-bucket/test-skill'], '0.9.0'));
  assert.ok(validate(root).some(error => /claude-plugin.*version 0\.9\.0/.test(error)));
  put('.claude-plugin/plugin.json', claude(['./skills/test-bucket/test-skill']));
  put('.codex-plugin/plugin.json', JSON.stringify({ version: '1.0.0', skills: './skills/engineering' }));
  assert.ok(validate(root).some(error => /codex-plugin.*must be/.test(error)));
  put('.codex-plugin/plugin.json', JSON.stringify({ version: '1.1.0', skills: './skills/' }));
  assert.ok(validate(root).some(error => /codex-plugin.*version 1\.1\.0/.test(error)));
}));

test('plugin manifests require a package version', () => fixture((root, put) => {
  put('package.json', '{}');
  put('.claude-plugin/plugin.json', JSON.stringify({ skills: ['./skills/test-bucket/test-skill'] }));
  put('.codex-plugin/plugin.json', JSON.stringify({ skills: './skills/' }));
  assert.ok(validate(root).includes('package.json: version required when plugin manifests exist'));
}));

// Handoff graph: two skills, each with a Handoffs block.
const skill = (name: string, entries: string[], preface = PREFACE) =>
  `---\nname: ${name}\ndescription: A plan. Use when needed.\n---\n\n## Handoffs\n\n${preface}\n\n${entries.join('\n')}\n`;
function pair(run: (root: string, put: (path: string, text: string) => void) => void): void {
  fixture((root, put) => {
    put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- Work shifts → run **other-skill**']));
    put('skills/test-bucket/other-skill/SKILL.md', skill('other-skill', ['- Work shifts back → suggest **test-skill**']));
    run(root, put);
  });
}

test('a reference must ship with its skill and be reachable from its entry point', () => fixture((root, put) => {
  const dir = 'skills/test-bucket/test-skill';
  put(`${dir}/references/a.md`, '[b](b.md)');
  put(`${dir}/references/b.md`, '[a](a.md)');
  assert.ok(validate(root).some(error => /unreachable reference/.test(error)));
  put(`${dir}/SKILL.md`, good + '[a](references/a.md)');
  assert.deepEqual(validate(root), []);
  put(`${dir}/references/b.md`, '[outside](../../../../README.md)');
  assert.ok(validate(root).some(error => /outside skill/.test(error)));
}));

test('valid handoff pair', () => pair((root) => assert.deepEqual(validate(root), [])));

for (const [label, text, expected] of [
  ['missing Handoffs block', '---\nname: test-skill\ndescription: A plan. Use when needed.\n---\n', /missing ## Handoffs/],
  ['no entries', skill('test-skill', []), /no entries/],
  ['altered preface', skill('test-skill', ['- Work shifts → run **other-skill**'], 'run does things.'), /preface differs/],
  ['unknown target', skill('test-skill', ['- Work shifts → run **ghost-skill**']), /unknown skill ghost-skill/],
  ['self handoff', skill('test-skill', ['- Work shifts → run **test-skill**']), /to itself/],
  ['duplicate target', skill('test-skill', ['- A → run **other-skill**', '- B → suggest **other-skill**']), /duplicate handoff to other-skill/],
  ['malformed entry', skill('test-skill', ['- Work shifts to other-skill']), /handoff must read/],
] as const) test(`handoff lint: ${label}`, () => pair((root, put) => {
  put('skills/test-bucket/test-skill/SKILL.md', text);
  assert.ok(validate(root).some(error => expected.test(error)), validate(root).join('\n'));
}));

test('briefings may not run editing skills', () => pair((root, put) => {
  put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- A → run **other-skill**', '- B → run **catch-up**']));
  put('skills/test-bucket/catch-up/SKILL.md', skill('catch-up', ['- Fails → run **debug**']));
  put('skills/test-bucket/debug/SKILL.md', skill('debug', ['- Built → run **catch-up**']));
  assert.ok(validate(root).some(error => /catch-up: handoff to debug must be suggest/.test(error)));
  put('skills/test-bucket/catch-up/SKILL.md', skill('catch-up', ['- Fails → suggest **debug**']));
  assert.deepEqual(validate(root), []);
}));

for (const name of ['bonsai', 'simplify', 'swarm']) {
  test(`${name} cannot be started by an automatic handoff`, () => pair((root, put) => {
    put(`skills/test-bucket/${name}/SKILL.md`, skill(name, ['- Ready → suggest **test-skill**']));
    put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', [
      '- Other work → suggest **other-skill**', `- More work → run **${name}**`,
    ]));
    assert.ok(validate(root).some(error => error.includes(`handoff to ${name} must be suggest`)));
  }));
}

test('handoff entries may wrap across lines', () => pair((root, put) => {
  put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- Work shifts\n  across lines → run **other-skill**']));
  assert.deepEqual(readHandoffs(root, listSkills(root)).errors, []);
}));

test('every skill needs an inbound handoff without a central router', () => pair((root, put) => {
  put('skills/test-bucket/isolated/SKILL.md', skill('isolated', ['- Help → suggest **other-skill**']));
  assert.ok(validate(root).includes('isolated: no incoming handoff'));
}));

test('generated handoff docs must match the skills', () => pair((root, put) => {
  put('docs/README.md', '<!-- handoffs:start -->\n<!-- handoffs:end -->\n');
  put('docs/test-bucket/test-skill.md', '# test-skill\n');
  put('docs/test-bucket/other-skill.md', '# other-skill\n');
  const skills = listSkills(root), { edges } = readHandoffs(root, skills);
  assert.ok(syncDocs(root, skills, edges).some(error => /missing generated handoffs markers|stale/.test(error)));
  assert.deepEqual(syncDocs(root, skills, edges, true), []);
  assert.deepEqual(syncDocs(root, skills, edges), []);
  put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- Different → suggest **other-skill**']));
  assert.ok(validate(root).some(error => /generated handoffs are stale/.test(error)));
}));

test('lanes must follow real handoffs', () => pair((root, put) => {
  put('skills/test-bucket/catch-up/SKILL.md', skill('catch-up', ['- A → suggest **test-skill**', '- B → suggest **other-skill**']));
  put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- A → run **other-skill**', '- Lost → suggest **catch-up**']));
  put('docs/test-bucket/test-skill.md', ''); put('docs/test-bucket/other-skill.md', ''); put('docs/test-bucket/catch-up.md', '');
  const readme = (lane: string) => `## Lanes\n\n- **Route**: ${lane}\n\n<!-- handoffs:start -->\n<!-- handoffs:end -->\n`;
  const sync = () => { const skills = listSkills(root); syncDocs(root, skills, readHandoffs(root, skills).edges, true); };
  put('docs/README.md', readme('test-skill → other-skill'));
  sync();
  assert.deepEqual(validate(root), []);
  put('docs/README.md', readme('other-skill → catch-up'));
  sync();
  assert.ok(validate(root).some(error => /hop other-skill → catch-up is not a handoff/.test(error)));
  put('docs/README.md', readme('test-skill → ghost'));
  assert.ok(validate(root).some(error => /unknown skill ghost/.test(error)));
}));

test('upstream links reject moving refs and SHAs pinned only for another repo', () => fixture((root, put) => {
  const sha = 'a'.repeat(40);
  put('LINEAGE.md', `| pack | [pin](https://github.com/mattpocock/skills/tree/${sha}) |\n`);
  put('README.md', '[moving](https://github.com/mattpocock/skills/blob/main/README.md)');
  const moving = validate(root);
  assert.equal(moving.length, 1, moving.join('\n'));
  assert.match(moving[0], /README\.md: upstream link .*blob\/main is not a revision pinned/);
  put('README.md', `[cross](https://github.com/cursor/plugins/blob/${sha}/x.md)`);
  const cross = validate(root);
  assert.equal(cross.length, 1, cross.join('\n'));
  assert.match(cross[0], /README\.md: upstream link .*cursor\/plugins.* is not a revision pinned/);
}));

test('plugin manifests must be JSON objects when present', () => fixture((root, put) => {
  put('package.json', JSON.stringify({ version: '1.0.0' }));
  put('.claude-plugin/plugin.json', '[]');
  assert.ok(validate(root).includes('.claude-plugin/plugin.json: expected JSON object'));
  put('.claude-plugin/plugin.json', JSON.stringify({ version: '1.0.0', skills: ['./skills/test-bucket/test-skill'] }));
  put('.codex-plugin/plugin.json', 'null');
  assert.ok(validate(root).includes('.codex-plugin/plugin.json: expected JSON object'));
  put('.codex-plugin/plugin.json', JSON.stringify({ version: '1.0.0', skills: './skills/' }));
  put('package.json', '[]');
  assert.ok(validate(root).includes('package.json: expected JSON object'));
}));

test('wrapped multi-line lanes validate every hop and reject malformed bullets', () => pair((root, put) => {
  put('skills/test-bucket/catch-up/SKILL.md', skill('catch-up', ['- A → suggest **test-skill**']));
  put('skills/test-bucket/test-skill/SKILL.md', skill('test-skill', ['- A → run **other-skill**']));
  put('docs/test-bucket/test-skill.md', ''); put('docs/test-bucket/other-skill.md', ''); put('docs/test-bucket/catch-up.md', '');
  const sync = () => { const skills = listSkills(root); syncDocs(root, skills, readHandoffs(root, skills).edges, true); };
  const readme = (lanes: string) => `## Lanes\n\n${lanes}\n\n<!-- handoffs:start -->\n<!-- handoffs:end -->\n`;
  put('docs/README.md', readme('- **Verify tooling**: test-skill → other-skill\n→ catch-up'));
  sync();
  assert.ok(validate(root).some(error => /hop other-skill → catch-up is not a handoff/.test(error)));
  put('docs/README.md', readme('- **Verify tooling**: test-skill → other-skill\n  → catch-up'));
  assert.ok(validate(root).some(error => /hop other-skill → catch-up is not a handoff/.test(error)));
  put('docs/README.md', readme('- **Verify tooling** test-skill → other-skill'));
  assert.ok(validate(root).some(error => /lane must read/.test(error)));
}));

test('upstream links must use a revision pinned in LINEAGE.md', () => fixture((root, put) => {
  const sha = 'a'.repeat(40);
  put('LINEAGE.md', `| pack | [pin](https://github.com/mattpocock/skills/tree/${sha}) |\n`);
  put('README.md', `[ok](https://github.com/mattpocock/skills/blob/${sha}/x.md) [moving](https://github.com/cursor/plugins/blob/${'b'.repeat(40)}/y.md)`);
  const errors = validate(root);
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.match(errors[0], /README\.md: upstream link .* not a revision pinned/);
}));

test('parseFrontmatter ignores body rules without opening delimiter and decodes quoted scalars', () => {
  assert.equal(parseFrontmatter('# Body\n\ndescription: fake\n---\n'), undefined);
  const eof = parseFrontmatter('---\nname: test-skill\ndescription: "A plan: yes. Use when needed."\ndisable-model-invocation: "true"\n---');
  assert.ok(eof);
  assert.deepEqual(eof.errors, []);
  assert.equal(eof.meta.get('description'), 'A plan: yes. Use when needed.');
  assert.equal(eof.meta.get('disable-model-invocation'), 'true');
});

test('link-skills.sh handles option-like and relative destinations, prunes stale repo links, and blocks repo paths', () => {
  const root = mkdtempSync(join(tmpdir(), 'link-skills-test-'));
  const repo = process.cwd();
  const script = join(repo, 'scripts/link-skills.sh');
  try {
    const dashDest = join(root, '-dest');
    const relDest = join(root, 'rel-dest');
    mkdirSync(dashDest);
    mkdirSync(relDest);
    mkdirSync(join(dashDest, 'debug'));
    symlinkSync(join(repo, 'skills/engineering/missing-skill'), join(dashDest, 'stale-abs'));
    symlinkSync(join(relative(relDest, join(repo, 'skills/engineering')), 'missing-skill'), join(relDest, 'stale-rel'));
    symlinkSync('/tmp/unrelated-missing-target', join(relDest, 'external-broken'));

    const res = spawnSync('bash', [script, '-dest', 'rel-dest'], { cwd: root, encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stderr, /skip debug: -dest\/debug is a real directory/);
    assert.match(res.stdout, /pruned stale-abs \(-dest\)/);
    assert.match(res.stdout, /pruned stale-rel \(rel-dest\)/);
    assert.match(res.stdout, /linked 11 skills into -dest/);
    assert.equal(existsSync(join(dashDest, 'stale-abs')), false);
    assert.equal(existsSync(join(relDest, 'stale-rel')), false);
    assert.equal(lstatSync(join(relDest, 'external-broken')).isSymbolicLink(), true);
    assert.equal(lstatSync(join(dashDest, 'debug')).isDirectory(), true);
    assert.equal(lstatSync(join(dashDest, 'review')).isSymbolicLink(), true);
    assert.equal(readlinkSync(join(dashDest, 'review')), join(repo, 'skills/engineering/review'));

    const inside = spawnSync('bash', [script, 'skills'], { cwd: repo, encoding: 'utf8' });
    assert.notEqual(inside.status, 0);
    assert.match(inside.stderr, /resolves into this repo/);

    const symToRepo = join(root, 'sym-to-repo');
    symlinkSync(join(repo, 'skills'), symToRepo);
    const viaSym = spawnSync('bash', [script, symToRepo], { cwd: root, encoding: 'utf8' });
    assert.notEqual(viaSym.status, 0);
    assert.match(viaSym.stderr, /resolves into this repo/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
