// The command line: the one interface of Stack Scout.
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { ECOSYSTEMS, KINDS, SOURCES, sourceById } from './sources/index.mjs';
import { profile } from './profile.mjs';
import { search } from './search.mjs';
import { http } from './http.mjs';
import { addParts, addTrend } from './evidence.mjs';
import { score } from './score.mjs';
import { loadRun, saveRun } from './runs.mjs';
import { installCommand } from './install.mjs';
import { shortlist, table } from './print.mjs';
import { FILE, openScoutFile } from './scout-file.mjs';
import { clean, versionRule } from './text.mjs';

const USAGE = `Usage: node scout.mjs <command>

  profile  what this project uses, the filters in force and earlier decisions
  search --need "<what is missing>" --query "<short phrase>" [--query ...] [--kinds package,repo,image,skill,plugin,mcp] [--ecosystems php,node] [--limit 30]
  search --add <run id> --query "<other phrase or package name>" [--query ...] [--kinds ...]   adds to an earlier search
  report --run <run id> --fit "<number>=<0 to 5> <reason>" [--fit ...]
  decide --run <run id> --install <table rows, e.g. 1,3> | --none [--note "<why>"]
  sources  every source and whether it is switched on`;

const OPTIONS = {
  need: { type: 'string' },
  add: { type: 'string' },
  query: { type: 'string', multiple: true },
  kinds: { type: 'string', default: 'package' },
  ecosystems: { type: 'string' },
  limit: { type: 'string', default: '30' },
  run: { type: 'string' },
  fit: { type: 'string', multiple: true },
  install: { type: 'string' },
  none: { type: 'boolean' },
  note: { type: 'string' },
};

/** "php, node" -> ['php', 'node'], refusing anything not in `allowed`. */
function list(value, allowed, option) {
  const items = value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const wrong = items.filter((i) => !allowed.includes(i));
  if (wrong.length) throw new Error(`${option}: "${wrong.join(', ')}" is not known. Choose from: ${allowed.join(', ')}`);
  return items;
}

function judged(run, fits = [], filters, now) {
  if (!fits.length) throw new Error('Give at least one --fit "<number>=<0 to 5> <reason>"');
  const seen = new Set();
  return fits.map((f) => {
    const [, id, fit, why] = /^\s*(\d+)\s*=\s*([0-5])(?=[\s:,-]|$)[\s:,-]*(.*)$/s.exec(f) || [];
    if (!id) throw new Error(`--fit "${f}" is not readable. Write "<number>=<0 to 5> <reason>", for example "3=5 Made for Laravel"`);
    const c = run.candidates.find((x) => x.id === Number(id));
    if (!c) throw new Error(`--fit "${f}": there is no candidate ${id} in this search`);
    if (!why.trim()) throw new Error(`--fit "${f}" needs a reason the user can read, for example "${id}=${fit} Made for Laravel"`);
    if (seen.has(c.id)) throw new Error(`--fit names candidate ${id} twice`);
    seen.add(c.id);
    return { c, fit: Number(fit), why, score: score(c, Number(fit), filters, now) };
  });
}

function earlierRun(env, { add, run }) {
  try {
    return loadRun(env, add);
  } catch {
    throw new Error(`There is no search "${clean(add, 60)}". --add takes the run id that \`search\` printed; put the name in --query: search --add ${run ? clean(run, 40) : '<run id>'} --query "<name>"`);
  }
}

const SHOW_DROPPED = 8;
const LONGEST_QUERY = 80;

const commands = {
  async profile(env) {
    const { manifests } = profile(env.cwd);
    const scout = openScoutFile(env.cwd);
    const earlier = scout.decisions();
    const created = scout.create();
    env.out([
      ...manifests.map((m) => `${m.ecosystem}: ${m.file}\n  ${Object.entries(m.uses).map(([name, v]) => `${clean(name, 80)}${v === '*' ? '' : ` ${versionRule(v)}`}`).join(', ') || 'nothing yet'}`),
      !manifests.length && 'No project files found here. Ask the user what the project is built with.',
      `Filters: ${scout.describe()}`,
      created && `Created ${FILE} with these filters and the list of sources. Edit it there to change what a search returns.`,
      earlier.length && `Earlier decisions in ${FILE}:\n${earlier.join('\n')}`,
    ].filter(Boolean).join('\n\n'));
  },

  async sources(env) {
    env.out(openScoutFile(env.cwd).sourceTable());
  },

  async search(env, opts) {
    const before = opts.add ? earlierRun(env, opts) : undefined;
    if (!opts.need && !before) throw new Error('Say what the project is missing: --need "<one sentence>"');
    if (!opts.query?.length) throw new Error('Give at least one short search phrase: --query "<two or three words>"');
    const long = opts.query.find((x) => x.length > LONGEST_QUERY);
    if (long) throw new Error(`--query "${clean(long, 40)}" is too long. Queries go to public services: write a short phrase of technologies and tasks, at most ${LONGEST_QUERY} characters`);
    const project = profile(env.cwd);
    const ecosystems = opts.ecosystems ? list(opts.ecosystems, ECOSYSTEMS, '--ecosystems') : project.ecosystems;
    const kinds = list(opts.kinds, KINDS, '--kinds');
    if (kinds.includes('package') && !ecosystems.length) throw new Error(`No project files were found here, so say which packages to search: --ecosystems ${ECOSYSTEMS.join(',')}`);
    const scout = openScoutFile(env.cwd);
    const sources = SOURCES.filter((s) => scout.uses(s) && [...s.kinds, ...(s.vouchesFor || [])].some((k) => kinds.includes(k)) && (!s.ecosystem || ecosystems.includes(s.ecosystem)));
    const limit = Number(opts.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 60) throw new Error('--limit must be a whole number from 1 to 60');
    const { asked, dropped, problems, candidates: found } = await search(env, { queries: opts.query, sources, filters: scout.filters, limit, kinds, ecosystems });
    const old = before?.candidates || [];
    const keyOf = (c) => `${c.kind} ${(c.kind === 'package' && sourceById(c.source).ecosystem) || ''} ${c.name.toLowerCase()}`;
    const known = new Set(old.map(keyOf));
    const candidates = found.filter((c) => !known.has(keyOf(c))).map((c, i) => ({ ...c, id: old.length + i + 1 }));
    const run = { id: before?.id || newId(env, opts), need: before?.need || opts.need, queries: opts.query, uses: project.uses, asked, dropped, problems, candidates };
    saveRun(env, before ? { ...run, queries: [...before.queries, ...opts.query], asked: together(before.asked, asked), candidates: [...old, ...candidates] } : run);
    const failed = [...asked.filter((a) => !a.ok).map((a) => `${sourceById(a.id).name}: ${a.error}`), ...problems];
    const earlier = scout.decisions().slice(0, 5);
    env.out([`Run: ${run.id}`, earlier.length && `Earlier decisions in ${FILE}:\n${earlier.join('\n')}`, failed.length && `Sources that failed:\n${failed.join('\n')}`, before && !candidates.length ? 'Nothing new: every result was already in this search.' : shortlist(run),
      dropped.length && `Left out: ${dropped.slice(0, SHOW_DROPPED).map((d) => `${d.name} (${d.reason})`).join(', ')}${dropped.length > SHOW_DROPPED ? ` and ${dropped.length - SHOW_DROPPED} more` : ''}`].filter(Boolean).join('\n\n'));
  },

  async report(env, opts) {
    const run = loadRun(env, opts.run);
    const scout = openScoutFile(env.cwd);
    const rows = judged(run, opts.fit, scout.filters, env.now()).filter((r) => r.fit >= scout.filters.minFit).sort((a, b) => b.score - a.score).slice(0, scout.filters.results);
    if (!rows.length) throw new Error('No candidate fits well enough to recommend. Search again with other --query phrases or --kinds, or tell the user nothing suitable was found.');
    saveRun(env, { ...run, rows: rows.map((r) => r.c.id) });
    const web = http(env);
    await Promise.all([addTrend(web, rows.map((r) => r.c)), addParts(web, rows.map((r) => r.c))]);
    const result = table(rows);
    scout.addSearch({ id: run.id, date: today(env), need: clean(run.need, 200), body: `${summary(run)}\n\n${result}` });
    env.out(`${result}\n\nInstall commands:\n${rows.map((r, i) => `${i + 1}. ${installCommand(r.c, env.cwd)}`).join('\n')}\n\nSaved in ${FILE}. Ask the user which rows to install, then run: decide --run ${run.id} --install <rows> (or --none)`);
  },

  async decide(env, opts) {
    const run = loadRun(env, opts.run);
    const shown = (run.rows || []).map((id) => run.candidates.find((c) => c.id === id));
    const scout = openScoutFile(env.cwd);
    if (!shown.length && opts.none) scout.addSearch({ id: run.id, date: today(env), need: clean(run.need, 200), body: summary(run) });
    else if (!shown.length) throw new Error(`Nothing was shown for search ${run.id} yet. Run \`report\` first, then decide with --install or --none.`);
    if (Boolean(opts.install) === Boolean(opts.none)) throw new Error('Say what the user chose: --install <table rows> or --none');
    const picked = opts.none ? [] : [...new Set(opts.install.split(',').map((n) => Number(n.trim())))].map((n) => {
      const c = shown[n - 1];
      if (!c) throw new Error(`--install ${opts.install}: the table has rows 1 to ${shown.length}`);
      return c;
    });
    const what = picked.length ? picked.map((c) => c.name).join(', ') : 'nothing';
    scout.decide(run.id, today(env), { what: `install ${what}`, note: opts.note && clean(opts.note, 300) });
    env.out(picked.length ? `Recorded in ${FILE}. Commands for what the user chose:\n${picked.map((c) => installCommand(c, env.cwd)).join('\n')}` : `Recorded in ${FILE}: nothing to install.`);
  },
};

/** Which sources answered, over both searches. */
const together = (a, b) => [...new Map([...a, ...b].map((x) => [x.id, x])).keys()].map((id) => { const both = [...a, ...b].filter((x) => x.id === id); return { ...both.at(-1), ok: both.every((x) => x.ok) }; });
const newId = (env, { need, query }) => `${env.now().getTime().toString(36)}-${createHash('sha256').update([need, ...query].join('\n')).digest('hex').slice(0, 4)}`;
const today = (env) => env.now().toISOString().slice(0, 10);
const summary = (run) => {
  const names = (ok) => run.asked.filter((a) => a.ok === ok).map((a) => sourceById(a.id).name).join(', ');
  return [`Searched ${names(true) || 'nothing'} for ${run.queries.map((x) => `"${clean(x, 80)}"`).join(', ')}.`, names(false) && `No full answer from ${names(false)}.`].filter(Boolean).join(' ');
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
