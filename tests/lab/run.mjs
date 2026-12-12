// The agent lab: installs this plugin in real agents, in Docker, and lets a fake model use it.
//   node tests/lab/run.mjs [agent ...] [--github] [--keep]
//     --github  install from GitHub with the commands of the README, instead of this folder
//     --keep    keep the images (1 to 5 GB each)
// Needs Docker and a network. No account, key or login. Results: tests/lab/results.json
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agents } from './agents.mjs';

const LAB = dirname(fileURLToPath(import.meta.url));
const ROOT = join(LAB, '../..');
const RESULTS = join(LAB, 'results.json');
const order = Object.keys(agents);

const args = process.argv.slice(2);
const github = args.includes('--github');
const wanted = args.filter((a) => !a.startsWith('--'));
const unknown = wanted.filter((a) => !agents[a]);
if (unknown.length) {
  console.error(`Unknown agent: ${unknown.join(', ')}. Known: ${order.join(', ')}`);
  process.exit(2);
}

// The files a clone would have, plus changes that are not committed yet.
const temp = mkdtempSync(join(tmpdir(), 'stack-scout-lab-'));
const source = join(temp, 'stack-scout');
for (const file of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n')) {
  if (!existsSync(join(ROOT, file))) continue;
  mkdirSync(dirname(join(source, file)), { recursive: true });
  cpSync(join(ROOT, file), join(source, file));
}

const docker = (...a) => spawnSync('docker', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const passed = (r) => r.validates !== false && (r.login || (r.installs && r.listed && (!agents[r.id].run || (r.body && r.script))));
const key = (r) => `${r.id} ${r.source}`;
const saved = new Map((existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : []).map((r) => [key(r), r]));

/** Build the image, run it, return the result or the reason there is none. */
function test(id, log) {
  const image = `stack-scout-lab-${id}`;
  const build = docker('build', '-t', image, '--build-arg', `AGENT=${id}`, LAB);
  if (build.status !== 0) {
    writeFileSync(log, build.stdout + build.stderr);
    return { problem: 'the image was not built' };
  }
  const run = docker('run', '--rm', '--memory', '4g', '-e', `LAB_AGENT=${id}`, '-e', `LAB_SOURCE=${github ? 'github' : 'local'}`, '-v', `${source}:/source:ro`, image);
  writeFileSync(log, run.stdout + run.stderr);
  if (!args.includes('--keep')) docker('rmi', image);
  const line = run.stdout.split('\n').find((l) => l.startsWith('RESULT '));
  return line ? { result: JSON.parse(line.slice(7)) } : { problem: 'it printed no result' };
}

let failed = 0;
for (const id of wanted.length ? wanted : order) {
  const log = join(temp, `${id}.log`);
  const { result, problem } = test(id, log);
  if (problem) {
    failed += 1;
    console.log(`FAIL   ${agents[id].name}: ${problem}, see ${log}`);
    continue;
  }
  const good = passed(result);
  if (!good) failed += 1;
  const { id: _, name, source: from, ...facts } = result;
  console.log(`${good ? (result.login ? 'login ' : 'ok    ') : 'FAIL  '} ${name} (${from}): ${Object.entries(facts).map(([k, v]) => `${k} ${v}`).join(', ')}${good ? '' : `\n       see ${log}`}`);
  saved.set(key(result), { ...result, date: new Date().toISOString().slice(0, 10) });
  writeFileSync(RESULTS, `${JSON.stringify([...saved.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || b.source.localeCompare(a.source)), null, 2)}\n`);
}
if (!failed) rmSync(temp, { recursive: true, force: true });
process.exitCode = failed ? 1 : 0;
