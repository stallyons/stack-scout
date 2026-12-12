// Installs the command line of one agent while its image is built.
import { spawnSync } from 'node:child_process';
import { agents } from './agents.mjs';

const agent = agents[process.argv[2]];
if (!agent) throw new Error(`Unknown agent "${process.argv[2]}". Known: ${Object.keys(agents).join(', ')}`);
spawnSync('bash', ['-c', agent.get], { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, CI: '1' } });
// Some installers end with a login question and a failure, so the version decides.
const version = spawnSync('bash', ['-c', agent.version], { encoding: 'utf8', timeout: 300000 });
console.log(version.stdout, version.stderr);
if (version.status !== 0) process.exit(1);
