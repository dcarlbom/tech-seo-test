#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { install, prepare } from './expert/workspace.mjs';

const usage = 'Usage: node prepare.mjs <new-directory> [--classic] [--no-install]';
try {
  const { values, positionals } = parseArgs({
    options: { classic: { type: 'boolean' }, 'no-install': { type: 'boolean' }, help: { type: 'boolean' } },
    allowPositionals: true,
  });
  if (values.help) console.log(usage);
  else {
    if (positionals.length !== 1) throw Error(usage);
    const { dir, commit, fingerprint } = prepare(positionals[0], values.classic);
    if (!values['no-install']) install(dir, 'inherit');
    console.log(`${values.classic ? 'Classic' : 'Expert'} starter in ${dir}
Commit ${commit}
Source SHA-256 ${fingerprint}
Give the agent only this directory and the text of ${values.classic ? 'PROMPT' : 'EXPERT'}.md.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
