import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { listSkills } from './graph.ts';
import { buildSite, extractCatalogSection } from './site.ts';

test('Skill Atlas serves the portable catalog with intact directories and verifiable URLs', t => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const out = mkdtempSync(join(tmpdir(), 'skill-atlas-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const base = 'https://example.org/my-skills';
  buildSite(out, base);
  const text = (file: string) => readFileSync(join(out, file), 'utf8');
  const index = text('llms.txt');
  const bundle = text('llms-full.txt');
  const html = text('index.html');
  const catalog = JSON.parse(text('.well-known/skills.json'));
  const skills = listSkills(root);
  assert.equal(catalog.skills.length, skills.length);
  assert.equal(catalog.skills.length, 11, 'one map for the consolidated public collection');
  assert.equal(catalog.install, base + '/skill.md');
  assert.ok(text('skill.md').includes(catalog.llms));
  assert.ok(html.includes(JSON.stringify(catalog.skills).replaceAll('<', '\\u003c')));
  assert.deepEqual(readdirSync(join(out, 'skills')).sort(), skills.map(s => s.name).sort());
  for (const { name, bucket } of skills) {
    const entry = catalog.skills.find((s: {name: string}) => s.name === name);
    assert.equal(entry.page, base + '/?skill=' + name);
    assert.ok(entry.prompt && entry.description);
    const source = readFileSync(join(root, 'skills', bucket, name, 'SKILL.md'), 'utf8');
    assert.equal(entry.explicit, /^disable-model-invocation: true$/m.test(source.split('\n---\n')[0]));
    for (const file of [{ ...entry, name: 'SKILL.md' }, ...entry.files]) {
      const path = 'skills/' + name + '/' + file.name;
      const bytes = readFileSync(join(out, path));
      assert.deepEqual(bytes, readFileSync(join(root, 'skills', bucket, name, file.name)));
      assert.equal(file.url, base + '/' + path);
      assert.equal(file.bytes, bytes.length);
      assert.equal(file.sha256, createHash('sha256').update(bytes).digest('hex'));
      assert.ok(index.includes(file.url));
      assert.ok(bundle.includes(bytes.toString().trimEnd()));
    }
  }
  assert.ok(index.includes('/skills/effect/references/SCHEMA.md'));
  assert.ok(index.includes('/skills/design/examples/motion.mjs'));
});

test('extractCatalogSection handles CRLF README files', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const expected = extractCatalogSection(readme);
  assert.equal(extractCatalogSection(readme.replace(/\r?\n/g, '\r\n')), expected);
  assert.ok(expected.includes('| [effect](docs/engineering/effect.md) |'));
});

test('extractCatalogSection throws a clear error when headings are missing', () => {
  assert.throws(
    () => extractCatalogSection('# README\n\n## Something else\n'),
    /README\.md is missing expected catalog headings \(## Portable catalog \/ ## Originals\)/,
  );
  assert.throws(
    () => extractCatalogSection('## Portable catalog\n\n| [effect](docs/engineering/effect.md) | example |\n'),
    /README\.md is missing expected catalog headings/,
  );
});
