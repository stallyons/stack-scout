// node merge.mjs <settings file> <json file>: put the second over the first, keep the rest.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [target, extra] = process.argv.slice(2);
let settings = {};
try { settings = JSON.parse(readFileSync(target, 'utf8')); } catch { /* no settings yet */ }
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify({ ...settings, ...JSON.parse(readFileSync(extra, 'utf8')) }, null, 2));
