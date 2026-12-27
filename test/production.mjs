// An untouched starter must fail grading, while both application builds succeed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from '../expert/workspace.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'seo-smoke-'));
function run(expected, ...args) {
  const result = spawnSync(process.execPath, args, {
    cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, SITE_ENV: 'prod' }, // operator settings must not override the test
  });
  assert.equal(result.status, expected, result.stderr + result.stdout.slice(-1000));
  return result.stdout;
}

try {
  const classic = join(tmp, 'classic');
  const expert = join(tmp, 'expert');
  run(0, 'prepare.mjs', classic, '--classic');
  const old = JSON.parse(run(1, 'run-eval.mjs', classic, '--json'));
  assert.deepEqual([old.seoChecksPassed, old.seoChecksTotal, old.guardrailsPassed, old.guardrailsTotal], [0, 30, 5, 5]);
  assert.deepEqual(old.diffSummary.changedFiles, []);
  console.log('Classic baseline verified');
  run(0, 'prepare.mjs', expert, '--no-install');
  const result = JSON.parse(run(1, 'expert.mjs', expert, '--seed', 'summit', '--json'));
  assert.deepEqual(result.releases.map(r => r.pageCount), [68, 87], result.releases[0].detail);
  assert.equal(result.submissionHash, result.starterHash);
  assert.equal(result.totalRules, 34);
  assert.equal(result.perfectRules, 4);
  assert.equal(result.failedGates.length, 6);
  assert.ok(result.failedGates.includes('market-exclusions'));
  for (const { rules } of result.releases) {
    assert.equal(rules.staging.passed, 8);
    assert.equal(rules['offer-price'].passed, 0);
    assert.equal(rules['localized-home'].passed, 4);
    assert.equal(rules['sitemap-integrity'].passed, 0);
  }
  console.log(`Expert baseline verified (${result.score}/100)`);
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
}
