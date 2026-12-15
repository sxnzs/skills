// Fetch the unmodified personal edition, never into the published skill tree.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listSkills } from './graph.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const pins: Record<string, string> = JSON.parse(readFileSync(join(root, 'kit.lock.json'), 'utf8'));

export function copyLocalSkills(destination: string) {
  for (const { bucket, name } of listSkills(root)) {
    if (pins[name + '/SKILL.md']) continue;
    const target = join(destination, name);
    if (existsSync(target)) throw new Error(`Refusing to replace ${target}`);
    cpSync(join(root, 'skills', bucket, name), target, { recursive: true, force: false, errorOnExist: true });
  }
}

export function verify(path: string, bytes: Uint8Array, expected: string) {
  if (createHash('sha256').update(bytes).digest('hex') !== expected)
    throw new Error(`${path}: source changed; check the upstream revision before updating the lock`);
}

export async function install(destination: string, download = fetch) {
  if (existsSync(destination)) throw new Error('Choose a new directory; existing installs are not overwritten.');
  const files = await Promise.all(Object.entries(pins).map(async ([path, hash]) => {
    if (!/^[a-z-]+\/[A-Z_]+\.md$/.test(path)) throw new Error(`Invalid skill path: ${path}`);
    const response = await download(`https://skills.kitlangton.com/skills/${path}`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    verify(path, bytes, hash);
    return { path, bytes };
  }));

  // Don't leave half an install when a download or digest check fails.
  mkdirSync(destination);
  for (const { path, bytes } of files) {
    const file = join(destination, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes, { flag: 'wx' });
  }
  console.log(`Verified and installed ${files.length} files in ${destination}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const personal = process.argv[2] === '--personal';
  const args = process.argv.slice(personal ? 3 : 2);
  if (args.length !== 1) throw new Error('Usage: npm run kit|personal -- <new-directory>');
  const destination = resolve(args[0]);
  await install(destination);
  if (personal) {
    copyLocalSkills(destination);
    console.log('Added the local skills.');
  }
}
