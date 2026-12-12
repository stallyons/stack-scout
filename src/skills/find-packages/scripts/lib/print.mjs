// What the agent and the user read.
import { sourceById } from './sources/index.mjs';
import { clean, short } from './text.mjs';

export const signal = (c) => (Number.isFinite(c.popularity) ? `${short(c.popularity)} ${sourceById(c.source).signal.unit}` : 'unknown');

export function shortlist(run) {
  return run.candidates.map((c) => `[${c.id}] ${c.kind} ${c.name} | ${signal(c)} | ${[sourceById(c.source).name, c.badge].filter(Boolean).join(' | ')}\n    ${c.description || 'no description'}`).join('\n');
}

export function table(rows) {
  const head = ['#', 'Name', 'Score', 'Fit', 'Popularity', 'Why it fits'];
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')),
    ...rows.map((r, i) => line([i + 1, `[${r.c.name}](${r.c.url})`, r.score, `${r.fit}/5`, signal(r.c), clean(r.why, 160)]))].join('\n');
}
