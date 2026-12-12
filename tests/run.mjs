// Runs every test file. Node 20 does not expand patterns itself, and shells differ.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const here = import.meta.dirname;
const files = readdirSync(here).filter((f) => f.endsWith('.test.mjs')).map((f) => `${here}/${f}`);
process.exit(spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' }).status ?? 1);
