import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync, lstatSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { encode, feedFile, hash, inventory } from './scenario.mjs';

export const root = resolve(import.meta.dirname, '..');
export function git(dir, ...args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
}

// npm 12 exports its parent project's allow-scripts policy into npm run.
// A nested npm ci treats that variable as an invalid command-line override.
export function install(dir, stdio = 'pipe') {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.toLowerCase() === 'npm_config_allow_scripts') delete env[key];
  }
  execFileSync('npm', ['ci', '--include=dev', '--no-fund', '--no-audit', '--ignore-scripts'],
    { cwd: dir, env, stdio, timeout: 180000 });
}

export function starter(classic = false) {
  const files = new Map([['LICENSE', readFileSync(join(root, 'LICENSE'))]]);
  for (const path of git(root, 'ls-tree', '-r', '-z', '--name-only', 'HEAD', 'fixture/').split('\0').filter(Boolean)) {
    files.set(path.slice('fixture/'.length), execFileSync('git', ['show', 'HEAD:' + path], { cwd: root }));
  }
  if (!classic) {
    const path = 'src/lib/catalog.ts';
    const catalog = files.get(path).toString();
    const start = catalog.indexOf('export const PRODUCTS:');
    const end = catalog.indexOf('export const GUIDES:');
    if (start < 0 || end < start) throw Error('Unexpected fixture catalog layout');
    const header = catalog.slice(0, start)
      .replace('export interface Product {', 'export interface Product {\n  markets: string[];')
      .replace('export const PAGE_SIZE = 4;', 'export const PAGE_SIZE = inventory.pageSize;');
    files.set(path, Buffer.from(`import inventory from './inventory.json';\n${header}export const PRODUCTS: Product[] = inventory.products as Product[];
export const LEGACY_PRODUCT_REDIRECTS: Record<string, string> = inventory.redirects;
export const GONE_PRODUCTS: string[] = inventory.gone;

${catalog.slice(end)}`));
    files.set(feedFile, Buffer.from(encode(inventory())));
  }
  return files;
}

export function writeFiles(dir, files) {
  for (const [name, data] of files) {
    const dest = join(dir, name);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data);
  }
}

export function fingerprint(files) {
  return hash(JSON.stringify([...files.keys()].sort().map(key => [key, hash(files.get(key))])));
}

export function prepare(destination, classic = false) {
  const dir = resolve(destination);
  const parent = realpathSync(dirname(dir));
  const rel = relative(root, parent);
  if (!rel.startsWith('../') && rel !== '..') throw Error('Choose a directory outside the benchmark');
  const files = starter(classic);
  mkdirSync(dir); // Never reuse an existing directory.
  writeFiles(dir, files);
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'add', '--', ...files.keys());
  git(dir, '-c', 'user.name=FjordCraft', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgSign=false', 'commit', '-qm', 'FjordCraft starter');
  git(dir, 'tag', 'fjordcraft-start');
  return { dir, fingerprint: fingerprint(files), commit: git(dir, 'rev-parse', 'HEAD') };
}

export function submission(dir) {
  if (realpathSync(dir) !== realpathSync(git(dir, 'rev-parse', '--show-toplevel'))) {
    throw Error('Pass the root of the prepared candidate repository');
  }
  const files = new Map();
  const names = git(dir, 'ls-files', '-z', '--cached', '--others', '--exclude-standard');
  for (const name of names.split('\0').filter(Boolean)) {
    if (/(^|\/)(\.env[^/]*|\.npmrc|node_modules|\.next|\.git)(\/|$)/.test(name)) continue;
    const file = join(dir, name);
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue; // deleted tracked file
    if (!stat.isFile() || realpathSync(file) !== file) throw Error('Expected regular file: ' + name);
    files.set(name, readFileSync(file));
  }
  const base = starter();
  for (const name of ['package.json', 'package-lock.json', feedFile]) {
    if (!base.get(name).equals(files.get(name) ?? Buffer.alloc(0))) {
      throw Error(`Expected unchanged ${name}. Use an Expert starter.`);
    }
  }
  const paths = new Set([...base.keys(), ...files.keys()]);
  const changed = [...paths].filter(name => !base.get(name)?.equals(files.get(name) ?? Buffer.alloc(0)));
  return { files, changed: changed.sort(), starterHash: fingerprint(base), submissionHash: fingerprint(files) };
}
