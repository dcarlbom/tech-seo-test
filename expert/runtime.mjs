import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import net from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { encode, feedFile, hash, inventory } from './scenario.mjs';
import { install, writeFiles } from './workspace.mjs';
import { audit, recorder, staging } from './audit.mjs';

function environment(dir, site) {
  return {
    PATH: process.env.PATH, HOME: dir, TMPDIR: dir, LANG: 'C.UTF-8', TZ: 'UTC',
    NODE_ENV: 'production', SITE_ENV: site, NEXT_TELEMETRY_DISABLED: '1',
  };
}

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise(resolve => listener.close(resolve));
  return port;
}

async function serve(dir, site, test) {
  const port = await freePort();
  const base = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'],
    { cwd: dir, env: environment(dir, site), stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  child.stderr.setEncoding('utf8').on('data', chunk => { log = (log + chunk).slice(-1800); });
  const exited = new Promise(resolve => {
    child.once('error', err => { log = err.message; resolve(); });
    child.once('exit', resolve);
  });
  const stop = () => child.kill('SIGTERM');
  process.once('exit', stop);
  async function request(path, headers = {}) {
    const response = await fetch(base + path, { headers, redirect: 'manual', signal: AbortSignal.timeout(10000) });
    return { status: response.status, headers: response.headers, text: await response.text() };
  }
  try {
    const end = Date.now() + 30000;
    while (true) {
      if (child.exitCode !== null || !child.pid || Date.now() > end) throw Error('Server failed to start. ' + log);
      try {
        await request('/api/health');
        break; // Readiness only. The suite scores the response separately.
      } catch {
        await sleep(200);
      }
    }
    return await test({ request, base });
  } finally {
    process.off('exit', stop);
    stop();
    const timeout = setTimeout(() => child.kill('SIGKILL'), 2500);
    await exited;
    clearTimeout(timeout);
  }
}

export async function evaluate(files, seed, progress) {
  const dir = mkdtempSync(join(tmpdir(), 'fjordcraft-'));
  const name = seed === undefined ? 'opening' : 'rollover';
  const feed = inventory(seed);
  const input = encode(feed);
  const result = { name, inventoryHash: hash(input) };
  try {
    const snapshot = new Map(files);
    snapshot.set(feedFile, Buffer.from(input));
    writeFiles(dir, snapshot);
    progress(name + ' • installing pinned dependencies');
    install(dir);
    const env = environment(dir, 'production');
    for (const [phase, args] of [
      ['typecheck', ['node_modules/typescript/bin/tsc', '--noEmit']],
      ['build', ['node_modules/next/dist/bin/next', 'build']],
    ]) {
      progress(name + ' • ' + phase);
      try {
        execFileSync(process.execPath, args, { cwd: dir, env, stdio: 'pipe', timeout: 240000, maxBuffer: 8 * 1024 * 1024 });
      } catch (error) {
        if (error.status === null) throw error;
        return { ...result, failedPhase: phase, detail: String(error.stdout + '\n' + error.stderr).trim().slice(-2000) };
      }
    }
    progress(name + ' • checking production and staging');
    const { rules, check } = recorder();
    const pageCount = await serve(dir, 'production', client => audit(client, feed, check));
    await serve(dir, 'staging', client => staging(client, check));
    return { ...result, pageCount, rules };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
