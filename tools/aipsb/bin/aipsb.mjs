#!/usr/bin/env node
// aipsb - AI Plugin & Skill Builder. Zero dependencies; Node >= 20.
import { run } from '../lib/cli.mjs';

const major = Number(process.versions.node.split('.')[0]);
if (major < 20) {
  console.error(`aipsb needs Node.js 20 or newer (found ${process.versions.node}).`);
  process.exit(2);
}
const { code } = await run(process.argv.slice(2));
process.exitCode = code;
