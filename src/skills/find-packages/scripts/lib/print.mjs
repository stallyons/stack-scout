// What the agent and the user read.
import { sourceById } from './sources/index.mjs';
import { clean, short, versionRule } from './text.mjs';
import { licence } from './licence.mjs';

export const signal = (c) => {
  const own = sourceById(c.source).signal;
  if (!own) return '-'; // this source has no number of its own, the stars column speaks for it
  return Number.isFinite(c.popularity) ? `${short(c.popularity)} ${own.unit}` : 'unknown';
};

const stars = (c) => (Number.isFinite(c.stars) ? `${short(c.stars)} star${c.stars === 1 ? '' : 's'}` : undefined);
const issues = (c) => {
  if (!sourceById(c.source).osv) return undefined;
  if (c.issues === undefined) return 'issues not checked';
  return c.issues ? `${c.issues} known issue${c.issues > 1 ? 's' : ''}` : 'no known issues';
};

/** Version rules that matter here: the language itself and things the project already uses. */
function needs(c, uses) {
  const rules = Object.entries(c.requires || {}).filter(([name]) => RUNTIMES.has(name) || uses.includes(name) || (name.startsWith('illuminate/') && uses.includes('laravel/framework')));
  return rules.length ? `needs ${rules.slice(0, 4).map(([n, v]) => `${n} ${versionRule(v)}`).join(', ')}` : undefined;
}
/** "Needs php ^8.2" */
const runtime = (c) => { const [rule] = Object.entries(c.requires || {}).filter(([n]) => RUNTIMES.has(n)); return rule && `Needs ${rule[0]} ${versionRule(rule[1])}`; };
const RUNTIMES = new Set(['php', 'node', 'python', 'go', 'ruby', 'rust']);

export function shortlist(run) {
  if (!run.candidates.length) return 'Nothing found. Try shorter or different --query phrases, or other --kinds.';
  return run.candidates.map((c) => {
    const facts = [Number.isFinite(c.popularity) && c.popularity !== c.stars && signal(c), stars(c), licence(c.licence).label, c.updated && `updated ${String(c.updated).slice(0, 7)}`, issues(c), needs(c, run.uses), !sourceById(c.source).curated && sourceById(c.source).name, c.badge, c.listedBy?.length && `listed in ${c.listedBy.join(', ')}`];
    return `[${c.id}] ${c.kind} ${c.name} | ${facts.filter(Boolean).join(' | ')}\n    ${c.description || 'no description'}`;
  }).join('\n');
}

export function table(rows) {
  const head = ['#', 'Name', 'Kind', 'Score', 'Fit', 'Popularity', 'Stars', 'Licence', 'Updated', 'Known issues', 'Why it fits'];
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')),
    ...rows.map((r, i) => line([
      i + 1, `[${r.c.name}](${r.c.url})`, r.c.kind, r.score, `${r.fit}/5`, signal(r.c), r.c.github && stars(r.c) ? `[${short(r.c.stars)}](https://www.star-history.com/${r.c.github})${r.c.gained > 0 ? ` (+${short(r.c.gained)} in 30 days)` : ''}` : 'unknown',
      [licence(r.c.licence).label, ...(r.c.parts || []).slice(0, 2).map((p) => `brings in ${clean(p.name, 60)}: ${p.label}`)].join(', '), r.c.updated ? String(r.c.updated).slice(0, 7) : 'unknown', issues(r.c) || 'not checked',
      [clean(r.why, 160).replace(/\.$/, ''), runtime(r.c), r.c.listedBy?.length && `Listed in ${r.c.listedBy.join(', ')}`].filter(Boolean).join('. '),
    ]))].join('\n');
}
