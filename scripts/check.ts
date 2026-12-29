import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLanes, readHandoffs, syncDocs } from './graph.ts';

// Upstream links in our docs must point at a revision pinned in LINEAGE.md.
function checkPins(root: string, docs: string[]): string[] {
  const lineage = join(root, 'LINEAGE.md');
  if (!existsSync(lineage)) return [];
  const pinned = new Map<string, Set<string>>();
  for (const match of readFileSync(lineage, 'utf8').matchAll(/github\.com\/([^/\s]+\/[^/\s]+)\/(?:tree|blob)\/([0-9a-f]{40})/gi)) {
    const repo = match[1].toLowerCase();
    const shas = pinned.get(repo) ?? new Set<string>();
    shas.add(match[2].toLowerCase());
    pinned.set(repo, shas);
  }
  const upstream = /github\.com\/(mattpocock\/skills|cursor\/plugins|humanlayer\/skills|emilkowalski\/skills)\/(?:blob|tree)\/([^/\s)#?]+)/gi;
  const errors: string[] = [];
  for (const doc of docs) {
    if (!existsSync(join(root, doc))) continue;
    for (const match of readFileSync(join(root, doc), 'utf8').matchAll(upstream)) {
      const repo = match[1].toLowerCase();
      const ref = match[2].toLowerCase();
      if (!/^[0-9a-f]{7,40}$/i.test(ref) || ![...(pinned.get(repo) ?? [])].some(sha => sha.startsWith(ref)))
        errors.push(`${doc}: upstream link ${match[0]} is not a revision pinned in LINEAGE.md`);
    }
  }
  return errors;
}

// Decode a flat YAML scalar (unquoted, single-quoted, or JSON double-quoted).
export function decodeScalar(raw: string): string {
  if (raw.startsWith('"')) return JSON.parse(raw);
  if (raw.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(raw)) throw new Error('invalid single quote');
    return raw.slice(1, -1).replace(/''/g, "'");
  }
  return raw;
}

// Parse flat key/scalar YAML frontmatter at the top of a document.
export function parseFrontmatter(text: string): { meta: Map<string, string>, errors: string[] } | undefined {
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!front) return undefined;
  const meta = new Map<string, string>();
  const errors: string[] = [];
  for (const line of front[1].split(/\r?\n/)) {
    const field = /^([a-zA-Z][\w-]*):(?: (.*))?$/.exec(line);
    if (!field) { errors.push(`malformed flat frontmatter ${JSON.stringify(line)}`); continue; }
    const [, key, raw = ''] = field;
    if (meta.has(key)) errors.push(`duplicate metadata ${key}`);
    const quoted = raw.startsWith('"') || raw.startsWith("'");
    let value = raw;
    if (quoted) {
      try {
        value = decodeScalar(raw);
      } catch {
        errors.push(`malformed scalar for ${key}`);
        continue;
      }
    }
    if (!quoted && (raw.includes(': ') || raw.includes(' #')))
      errors.push(`${key} needs quoting or rewording (contains ': ' or ' #')`);
    if (!quoted && /^(?:[-?:](?:\s|$)|[#[\]{}|>!&*,%@`]|\s)/.test(raw))
      errors.push(`${key} must be a flat scalar`);
    meta.set(key, value);
  }
  return { meta, errors };
}

// Supports flat scalar frontmatter and inline Markdown links, not general YAML/Markdown.
export function validate(root: string): string[] {
  const errors: string[] = [];
  const skillsDir = join(root, 'skills');
  if (!existsSync(skillsDir)) return ['skills: missing directory'];
  const dirs = (dir: string) => readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  // Layout: skills/<bucket>/<skill>/SKILL.md. Every bucket ships.
  const skills: { bucket: string, name: string }[] = [];
  for (const bucket of dirs(skillsDir)) {
    if (existsSync(join(skillsDir, bucket, 'SKILL.md')))
      errors.push(`${bucket}: skills belong in a bucket, as skills/<bucket>/${bucket}`);
    for (const name of dirs(join(skillsDir, bucket))) skills.push({ bucket, name });
  }
  const names = skills.map(skill => skill.name);
  for (const name of new Set(names))
    if (names.filter(other => other === name).length > 1) errors.push(`${name}: duplicate skill name across buckets`);
  const docs = ['README.md', 'LINEAGE.md'];
  for (const bucket of dirs(skillsDir))
    if (existsSync(join(skillsDir, bucket, 'README.md'))) docs.push(join('skills', bucket, 'README.md'));
  const evalDir = join(root, 'evals');
  function collect(dir: string): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) collect(path);
      else if (entry.name.endsWith('.md')) docs.push(relative(root, path));
    }
  }
  if (existsSync(evalDir)) collect(evalDir);
  const docsDir = join(root, 'docs');
  if (existsSync(docsDir)) {
    collect(docsDir);
    for (const { bucket, name } of skills)
      if (!existsSync(join(docsDir, bucket, `${name}.md`))) errors.push(`${name}: missing docs/${bucket}/${name}.md`);
  }
  errors.push(...checkManifests(root, skills));
  for (const { bucket, name } of skills) {
    const path = join('skills', bucket, name, 'SKILL.md');
    if (!existsSync(join(root, path))) {
      errors.push(`${name}: missing SKILL.md`);
      continue;
    }
    collect(join(skillsDir, bucket, name));
    const text = readFileSync(join(root, path), 'utf8');
    const parsed = parseFrontmatter(text);
    if (!parsed) errors.push(`${name}: missing frontmatter`);
    else {
      for (const error of parsed.errors) errors.push(`${name}: ${error}`);
      if (parsed.meta.get('name') !== name) errors.push(`${name}: name must equal folder`);
      const desc = parsed.meta.get('description') ?? '';
      if (!desc || Array.from(desc).length > 1024 || !desc.includes('Use when'))
        errors.push(`${name}: description empty, over 1024 characters, or lacks 'Use when'`);
    }
    for (const ref of text.matchAll(/\*\*([a-z]+(?:-[a-z]+)+)\*\*/g))
      if (!names.includes(ref[1])) errors.push(`${name}: references unknown skill ${ref[1]}`);
  }
  const { edges, errors: handoffErrors } = readHandoffs(root, skills);
  errors.push(...handoffErrors);
  if (existsSync(docsDir)) {
    errors.push(...syncDocs(root, skills, edges));
    const readme = join(docsDir, 'README.md');
    if (existsSync(readme) && skills.length > 1) errors.push(...checkLanes(readFileSync(readme, 'utf8'), edges, names));
  }
  errors.push(...checkPins(root, docs));
  // A single-skill install must include every branch it links to.
  const links = new Map<string, string[]>();
  for (const doc of docs) {
    const path = join(root, doc);
    if (!existsSync(path)) { errors.push(`${doc}: missing document`); continue; }
    const targets: string[] = [];
    links.set(doc, targets);
    for (const match of readFileSync(path, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].replace(/^<([^>]+)>$/, '$1');
      if (/^https?:\/\//i.test(target)) continue;
      const link = target.split('#')[0];
      if (!link) continue;
      const dest = resolve(dirname(path), link);
      if (!existsSync(dest)) errors.push(`${doc}: broken link ${target}`);
      targets.push(relative(root, dest));
    }
  }
  for (const { bucket, name } of skills) {
    const dir = join('skills', bucket, name);
    const reachable = new Set([join(dir, 'SKILL.md')]);
    for (const doc of reachable) {
      for (const target of links.get(doc) ?? []) {
        if (!target.startsWith(dir + sep)) errors.push(`${doc}: link outside skill: ${target}`);
        else reachable.add(target);
      }
    }
    for (const doc of docs) {
      if (doc.startsWith(join(dir, 'references') + sep) && !reachable.has(doc))
        errors.push(`${name}: unreachable reference ${doc}`);
    }
  }
  return errors;
}

function readJson(root: string, path: string, errors: string[]): unknown {
  if (!existsSync(join(root, path))) return undefined;
  let value: unknown;
  try { value = JSON.parse(readFileSync(join(root, path), 'utf8')); }
  catch { errors.push(`${path}: invalid JSON`); return undefined; }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push(`${path}: expected JSON object`);
    return undefined;
  }
  return value;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

// Plugin manifests are optional; when present they must ship exactly the skills on disk.
function checkManifests(root: string, skills: { bucket: string, name: string }[]): string[] {
  const errors: string[] = [];
  const pkg = asRecord(readJson(root, 'package.json', errors));
  const version = pkg?.version;
  const claude = asRecord(readJson(root, '.claude-plugin/plugin.json', errors));
  const codex = asRecord(readJson(root, '.codex-plugin/plugin.json', errors));
  if ((claude || codex) && (typeof version !== 'string' || !version))
    errors.push('package.json: version required when plugin manifests exist');
  if (claude) {
    const listed = [...(Array.isArray(claude.skills) ? claude.skills : [])].sort();
    const expected = skills.map(({ bucket, name }) => `./skills/${bucket}/${name}`).sort();
    for (const path of expected) if (!listed.includes(path)) errors.push(`.claude-plugin/plugin.json: missing ${path}`);
    for (const path of listed) if (typeof path !== 'string' || !expected.includes(path)) errors.push(`.claude-plugin/plugin.json: unknown ${path}`);
    if (claude.version !== version) errors.push(`.claude-plugin/plugin.json: version ${claude.version} != package.json ${version}`);
  }
  if (codex) {
    if (codex.skills !== './skills/') errors.push(`.codex-plugin/plugin.json: skills must be "./skills/"`);
    if (codex.version !== version) errors.push(`.codex-plugin/plugin.json: version ${codex.version} != package.json ${version}`);
  }
  return errors;
}

const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = validate(root);
  const count = readdirSync(join(root, 'skills'), { withFileTypes: true }).filter(e => e.isDirectory())
    .flatMap(b => readdirSync(join(root, 'skills', b.name), { withFileTypes: true }).filter(e => e.isDirectory())).length;
  console.log(errors.join('\n') || `ok: ${count} skills`);
  process.exitCode = errors.length ? 1 : 0;
}
