// The command line: the one interface of Stack Scout.
import { parseArgs } from 'node:util';
import { ECOSYSTEMS, KINDS, SOURCES, sourceById } from './sources/index.mjs';
import { profile } from './profile.mjs';
import { search } from './search.mjs';
import { score } from './score.mjs';
import { loadRun, saveRun } from './runs.mjs';
import { shortlist, table } from './print.mjs';

const USAGE = `Usage: node scout.mjs <command>

  search --need "<what is missing>" --query "<short phrase>" [--query ...] [--kinds package,repo,image,skill,plugin,mcp] [--ecosystems php,node] [--limit 30]
  report --run <id> --fit "<number>=<0 to 5> <reason>" [--fit ...]`;

const OPTIONS = {
  need: { type: 'string' },
  query: { type: 'string', multiple: true },
  kinds: { type: 'string', default: 'package' },
  ecosystems: { type: 'string' },
  limit: { type: 'string', default: '30' },
  run: { type: 'string' },
  fit: { type: 'string', multiple: true },
};

const MAX_ROWS = 10;
const MIN_FIT = 2;

/** "php, node" -> ['php', 'node'], refusing anything not in `allowed`. */
function list(value, allowed, option) {
  const items = value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const wrong = items.filter((i) => !allowed.includes(i));
  if (wrong.length) throw new Error(`${option}: "${wrong.join(', ')}" is not known. Choose from: ${allowed.join(', ')}`);
  return items;
}

function judged(run, fits = []) {
  if (!fits.length) throw new Error('Give at least one --fit "<number>=<0 to 5> <reason>"');
  return fits.map((f) => {
    const [, id, fit, why] = /^\s*(\d+)\s*=\s*([0-5])\b[\s:,-]*(.*)$/s.exec(f) || [];
    if (!id) throw new Error(`--fit "${f}" is not readable. Write "<number>=<0 to 5> <reason>", for example "3=5 Made for Laravel"`);
    const c = run.candidates.find((x) => x.id === Number(id));
    if (!c) throw new Error(`--fit "${f}": there is no candidate ${id} in this search`);
    return { c, fit: Number(fit), why, score: score(c, Number(fit)) };
  });
}

const commands = {
  async search(env, opts) {
    if (!opts.need) throw new Error('Say what the project is missing: --need "<one sentence>"');
    if (!opts.query?.length) throw new Error('Give at least one short search phrase: --query "<two or three words>"');
    const ecosystems = opts.ecosystems ? list(opts.ecosystems, ECOSYSTEMS, '--ecosystems') : profile(env.cwd).ecosystems;
    const kinds = list(opts.kinds, KINDS, '--kinds');
    if (kinds.includes('package') && !ecosystems.length) throw new Error(`No project files were found here, so say which packages to search: --ecosystems ${ECOSYSTEMS.join(',')}`);
    const sources = SOURCES.filter((s) => s.kinds.some((k) => kinds.includes(k)) && (!s.ecosystem || ecosystems.includes(s.ecosystem)));
    const limit = Number(opts.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 60) throw new Error('--limit must be a whole number from 1 to 60');
    const { asked, dropped, candidates } = await search(env, { queries: opts.query, sources, limit });
    const run = { id: env.now().getTime().toString(36), need: opts.need, queries: opts.query, asked, dropped, candidates: candidates.map((c, i) => ({ ...c, id: i + 1 })) };
    saveRun(env, run);
    const failed = asked.filter((a) => !a.ok).map((a) => `${sourceById(a.id).name}: ${a.error}`);
    env.out([`Run: ${run.id}`, failed.length && `Sources that failed:\n${failed.join('\n')}`, shortlist(run),
      dropped.length && `Left out: ${dropped.map((d) => `${d.name} (${d.reason})`).join(', ')}`].filter(Boolean).join('\n\n'));
  },

  async report(env, opts) {
    const run = loadRun(env, opts.run);
    const rows = judged(run, opts.fit).filter((r) => r.fit >= MIN_FIT).sort((a, b) => b.score - a.score).slice(0, MAX_ROWS);
    env.out(`${table(rows)}\n\nInstall commands:\n${rows.map((r, i) => `${i + 1}. ${r.c.install}`).join('\n')}`);
  },
};

export async function run(argv, env) {
  try {
    const { values, positionals } = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true });
    const [name] = positionals;
    if (!name || name === 'help') { env.out(USAGE); return 0; }
    if (!Object.hasOwn(commands, name)) throw new Error(`Unknown command "${name}".\n\n${USAGE}`);
    await commands[name](env, values);
    return 0;
  } catch (e) {
    env.out(`Error: ${e.message}`);
    return 1;
  }
}
