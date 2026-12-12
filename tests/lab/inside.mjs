// Runs inside the image of one agent. Prints what it did, then one line "RESULT {json}".
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { agents } from './agents.mjs';

const id = process.env.LAB_AGENT;
const fromGitHub = process.env.LAB_SOURCE === 'github';
const agent = agents[id];
const DIR = '/plug/stack-scout';
const PROJECT = '/work/project';
const LOG = '/tmp/requests.jsonl';
const PROOF = `${PROJECT}/stack-scout.md`;

const env = { ...process.env, CI: '1', DIR, ...agent.env };
const sh = (title, command, minutes = 3) => {
  const r = spawnSync('bash', ['-c', command], { cwd: PROJECT, env, encoding: 'utf8', timeout: minutes * 60000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
  const text = `${r.stdout || ''}${r.stderr || ''}`;
  console.log(`\n===== ${title}: exit ${r.status ?? r.signal}\n${text.slice(0, 6000)}`);
  return { ok: r.status === 0, text };
};

mkdirSync(PROJECT, { recursive: true });
writeFileSync(`${PROJECT}/package.json`, '{"name":"lab-project","dependencies":{"fastify":"^5.0.0"}}');
// A copy of its own: some agents install only from a git repository, and the mounted folder is read-only.
sh('prepare', `git config --global user.email lab@example.com; git config --global user.name lab
mkdir -p /plug && cp -r /source ${DIR} && cd ${DIR} && git init -q -b main && git add -A && git commit -qm lab
cd ${PROJECT} && git init -q .`);

const result = { id, name: agent.name, source: fromGitHub ? 'github' : 'local', version: sh('version', agent.version).text.match(/\d+\.\d+[\w.-]*\w/)?.[0] };
if (agent.validate) result.validates = sh('validate', agent.validate).ok;
if (agent.install) result.installs = sh('install', fromGitHub ? agent.github : agent.install, 6).ok;
if (agent.list) result.listed = /find-packages|stack-scout/.test(sh('list', agent.list, 6).text);
if (agent.login) result.login = agent.login;

if (agent.run) {
  if (agent.configure) sh('configure', agent.configure);
  rmSync(PROOF, { force: true });
  const model = spawn('node', ['/lab/model.mjs'], { env: { ...process.env, LAB_LOG: LOG, LAB_PROJECT: PROJECT, LAB_SKILL: `${DIR}/skills/find-packages/SKILL.md` }, stdio: 'inherit' });
  await new Promise((r) => setTimeout(r, 1500));
  sh('run', agent.run, 6);
  model.kill();
  const requests = existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  for (const r of requests) console.log(JSON.stringify(r));
  // Only what the model sees before it loads the skill counts as the description.
  const before = requests.filter((r) => r.results === 0).map((r) => r.description);
  result.description = ['whole', 'start'].find((d) => before.includes(d)) || 'no';
  result.body = requests.some((r) => r.body);
  result.loadedBy = requests.find((r) => r.call)?.call.name;
  // Only the plugin's own script writes this file, from the copy the agent points at.
  result.script = existsSync(PROOF) && readFileSync(PROOF, 'utf8').includes('Stack Scout');
}
console.log(`RESULT ${JSON.stringify(result)}`);
