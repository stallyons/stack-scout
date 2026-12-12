#!/usr/bin/env node
// Stack Scout command line. Run `node scout.mjs help`. Needs Node 20 or later, no dependencies.
import os from 'node:os';
import path from 'node:path';

if (Number(process.versions.node.split('.')[0]) < 20) {
  console.error(`Stack Scout needs Node 20 or later; this is ${process.version}. Search by hand with references/sources.md instead.`);
  process.exit(2);
}
const { run } = await import('./lib/cli.mjs');
process.exitCode = await run(process.argv.slice(2), {
  fetch: globalThis.fetch,
  now: () => new Date(),
  cwd: process.cwd(),
  cacheDir: process.env.STACK_SCOUT_CACHE || path.join(os.tmpdir(), 'stack-scout'),
  vars: process.env,
  out: (s) => console.log(s),
});
