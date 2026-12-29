import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeScalar } from './check.ts';
import { listSkills } from './graph.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const title = 'Skill Atlas — Santiago Sainz';
const repo = 'https://github.com/sxnzs/skills';

export function extractCatalogSection(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const start = normalized.indexOf('## Portable catalog\n');
  const end = normalized.indexOf('\n## Originals', start + '## Portable catalog\n'.length);
  if (start === -1 || end === -1)
    throw new Error('README.md is missing expected catalog headings (## Portable catalog / ## Originals)');
  return normalized.slice(start + '## Portable catalog\n'.length, end);
}

export function buildSite(out: string, base: string) {
  const url = (path: string) => new URL(path, base.replace(/\/?$/, '/')).href;
  const write = (path: string, data: string | Buffer) => {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), data);
  };
  // Do not publish untracked scratch files, personal bundles or upstream originals.
  const tracked = execFileSync('git', ['ls-files', '-z', '--', 'skills/'], { cwd: root, encoding: 'utf8' }).split('\0');
  const entries = listSkills(root);
  const section = extractCatalogSection(read('README.md'));
  const rows = [...section.matchAll(/^\| \[([\w-]+)\]\(docs\/[\w/-]+\.md\) \| (.+) \|$/gm)];
  if (rows.length !== entries.length || new Set(rows.map(row => row[1])).size !== entries.length)
    throw new Error('Expected one example per skill in the README catalog');

  const bundle = [`# ${title}`];
  const skills = rows.map(([, name, prompt]) => {
    const entry = entries.find(skill => skill.name === name);
    if (!entry) throw new Error(`Unknown skill ${name}`);
    const dir = `skills/${entry.bucket}/${name}/`;
    function publish(file: string) {
      const path = dir + file;
      if (!tracked.includes(path) || !lstatSync(join(root, path)).isFile()) throw new Error(`Expected tracked file: ${path}`);
      const bytes = readFileSync(join(root, path));
      const destination = `skills/${name}/${file}`;
      write(destination, bytes);
      bundle.push(`# ${name}/${file}\n\n${bytes.toString('utf8').trimEnd()}`);
      return { name: file, url: url(destination), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
    }
    const main = publish('SKILL.md');
    const front = read(dir + 'SKILL.md').split(/\r?\n---\r?\n/)[0];
    const rawDescription = front.match(/^description: ([^\r\n]+)$/m)?.[1];
    const description = rawDescription ? decodeScalar(rawDescription) : undefined;
    const explicit = /^disable-model-invocation: true\r?$/m.test(front);
    if (!description) throw new Error(`No description: ${name}`);
    const files = tracked.filter(path => path.startsWith(dir) && path !== dir + 'SKILL.md')
      .map(path => publish(path.slice(dir.length)));
    return { ...main, name, slug: name, bucket: entry.bucket, description, prompt, explicit, page: url(`?skill=${name}`), files };
  });

  const catalog = { name: title, url: url(''), llms: url('llms.txt'), bundle: url('llms-full.txt'), install: url('skill.md'), skills };
  write('.well-known/skills.json', JSON.stringify(catalog, null, 2) + '\n');
  write('llms-full.txt', bundle.join('\n\n') + '\n');
  write('llms.txt', [`# ${title}`, '', `> ${skills.length} portable agent skills. See [installation instructions](${catalog.install}).`, '',
    '## Skills', '', ...skills.flatMap(skill => [`- [${skill.name}](${skill.url}): ${skill.description}`,
      ...skill.files.map(file => `  - [${file.name}](${file.url})`)]), '', '## Resources', '',
    `- [Full text](${catalog.bundle})`, `- [JSON manifest with SHA-256 checksums](${url('.well-known/skills.json')})`,
    `- [Credits and sources](${repo}/blob/main/LINEAGE.md)`, ''].join('\n'));
  write('skill.md', `---
name: sxnzs-skills
description: Inspect and install Santiago Sainz's public agent skills on request.
---

# Skill Atlas

Read [the index](${catalog.llms}) and inspect a skill before installing it. Ask which skill and which agent or project to use if unclear. Do not install without permission.

Run \`npx skills@latest add sxnzs/skills --skill debug\` with the requested name instead of debug. Omit the flag for the interactive catalog. For other installation methods see [the repository](${repo}#portable-plugin).

For manual installation, use [the manifest](${url('.well-known/skills.json')}). For each selected skill save its url as <skills-dir>/<slug>/SKILL.md and every files entry at <skills-dir>/<slug>/<name>, retaining subdirectories. Verify each SHA-256 digest. Never overwrite local edits without confirmation.
`);
  const siteTracked = execFileSync('git', ['ls-files', '-z', '--', 'site/'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const path of siteTracked) {
    if (!path.startsWith('site/') || path.split('/').includes('..')) throw new Error(`Unexpected site path: ${path}`);
    const source = join(root, path);
    if (!lstatSync(source).isFile()) throw new Error(`Expected tracked file: ${path}`);
    write(path.slice('site/'.length), readFileSync(source));
  }
  const fallback = skills.map(s => `<li><a href="skills/${s.name}/SKILL.md">${s.name}</a></li>`).join('');
  write('index.html', read('site/index.html').replace('<!-- links -->', fallback)
    .replace('/* catalog */', () => JSON.stringify(skills).replaceAll('<', '\\u003c')));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(root, 'artifacts/site');
  rmSync(out, { recursive: true, force: true });
  buildSite(out, process.env.SITE_URL || 'https://sxnzs.github.io/skills/');
  console.log(`Built ${out}`);
}
