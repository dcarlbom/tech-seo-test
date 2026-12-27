#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { realpathSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { evaluate } from './expert/runtime.mjs';
import { score, gates } from './expert/audit.mjs';
import { git, root, submission } from './expert/workspace.mjs';
import { encode, hash } from './expert/scenario.mjs';

const usage = 'Usage: node expert.mjs <prepared-directory> [--seed <string>] [--json]';
const version = 'expert-2.0';
function print(report) {
  console.log(`\nFjordCraft ${version}    seed ${report.seed}    ${report.changed.length} files changed`);
  if (!report.releases.every(r => r.rules)) {
    for (const release of report.releases.filter(r => r.failedPhase)) {
      console.log(release.name, release.failedPhase, 'failed\n' + release.detail);
    }
    console.log('No score. Both releases must typecheck and build.');
    return;
  }
  console.log('\nRule                           Opening    Rollover    First failure');
  for (const name of Object.keys(report.releases[0].rules)) {
    const rules = report.releases.map(r => r.rules[name]);
    const counts = rules.map(r => `${r.passed}/${r.total}`.padEnd(11)).join('');
    const issue = rules.flatMap(r => r.failures)[0];
    console.log((gates.has(name) ? '* ' : '  ') + name.padEnd(29) + counts +
      (issue ? issue.path + ' ' + issue.detail : ''));
  }
  console.log(`\nScore ${report.score}/100   Perfect rules ${report.perfectRules}/${report.totalRules}`);
  console.log('Failed gates (*)  ' + (report.failedGates.join(', ') || 'none'));
  console.log(report.passed ? 'PASS' : 'INCOMPLETE   Use --json for all failures.');
}

try {
  const { values, positionals } = parseArgs({
    options: { seed: { type: 'string', default: 'summit' }, json: { type: 'boolean' }, help: { type: 'boolean' } },
    allowPositionals: true,
  });
  if (values.help) console.log(usage);
  else {
    if (positionals.length !== 1 || !values.seed.trim()) throw Error(usage);
    const { files, ...info } = submission(realpathSync(positionals[0]));
    const report = {
      version, seed: values.seed, node: process.version, benchmarkCommit: git(root, 'rev-parse', 'HEAD'),
      benchmarkDirty: Boolean(git(root, 'status', '--porcelain')),
      promptHash: hash(readFileSync(join(root, 'EXPERT.md'))),
      ...info, releases: [], score: null, passed: false,
    };
    for (const seed of [undefined, values.seed]) {
      const result = await evaluate(files, seed, msg => { if (!values.json) console.error(msg); });
      report.releases.push(result);
      if (result.failedPhase) break;
    }
    if (report.releases.every(r => r.rules)) Object.assign(report, score(report.releases));
    if (values.json) process.stdout.write(encode(report));
    else print(report);
    process.exitCode = report.passed ? 0 : 1;
  }
} catch (error) {
  const message = error.message.slice(-2000);
  if (process.argv.includes('--json')) process.stdout.write(encode({ version, error: message, score: null }));
  else console.error(message);
  process.exitCode = 2;
}
