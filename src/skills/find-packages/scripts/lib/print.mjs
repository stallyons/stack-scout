// What the agent and the user read.
import { sourceById } from './sources/index.mjs';
import { clean, short } from './text.mjs';
import { licence } from './licence.mjs';

export const signal = (c) => (Number.isFinite(c.popularity) ? `${short(c.popularity)} ${sourceById(c.source).signal.unit}` : 'unknown');

export function shortlist(run) {
  if (!run.candidates.length) return 'Nothing found. Try shorter or different --query phrases, or other --kinds.';
  return run.candidates.map((c) => {
    const facts = [signal(c), licence(c.licence).label, c.updated && `updated ${String(c.updated).slice(0, 7)}`, sourceById(c.source).name, c.badge];
    return `[${c.id}] ${c.kind} ${c.name} | ${facts.filter(Boolean).join(' | ')}\n    ${c.description || 'no description'}`;
  }).join('\n');
}

export function table(rows) {
  const head = ['#', 'Name', 'Score', 'Fit', 'Popularity', 'Why it fits'];
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')),
    ...rows.map((r, i) => line([i + 1, `[${r.c.name}](${r.c.url})`, r.score, `${r.fit}/5`, signal(r.c), clean(r.why, 160)]))].join('\n');
}
