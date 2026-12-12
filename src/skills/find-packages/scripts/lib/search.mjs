// Ask the sources and turn their answers into a shortlist.
import { http } from './http.mjs';
import { clean } from './text.mjs';
import { popularity } from './score.mjs';
import { addEvidence } from './evidence.mjs';
import { reasonToDrop } from './filters.mjs';

export async function search(env, { queries, sources, filters, limit }) {
  const web = http(env);
  const answers = await Promise.all(sources.map((s) => ask(web, s, queries)));
  const dropped = [];
  const keep = (c) => {
    const reason = reasonToDrop(c, filters, env.now());
    if (reason) dropped.push({ name: c.name, reason });
    return !reason;
  };
  const first = takeTurns(answers.map(({ found }) => unique(found).filter(keep)), limit);
  const { candidates, problems } = await addEvidence(web, first);
  return { asked: answers.map(({ found, ...a }) => ({ ...a, found: found.length })), dropped, problems, candidates: candidates.filter(keep) };
}

async function ask(web, source, queries) {
  const results = await Promise.allSettled(queries.map((query) => source.search(web, query)));
  const failed = results.find((r) => r.status === 'rejected');
  const found = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []).map((c, position) => ({
    ...c, source: source.id, kind: c.kind || source.kinds[0], position, name: clean(c.name, 120), description: clean(c.description),
  })));
  return { id: source.id, ok: !failed, error: failed && clean(failed.reason.message), found };
}

/** One entry per name, best first: what the source put on top, then what people use. */
function unique(found) {
  const best = new Map();
  for (const c of found) if (!best.has(c.name) || best.get(c.name).position > c.position) best.set(c.name, c);
  const order = (c) => 0.6 * (1 - Math.min(c.position, 20) / 20) + 0.4 * popularity(c);
  return [...best.values()].sort((a, b) => order(b) - order(a) || a.name.localeCompare(b.name));
}

/** The sources take turns, so that a source with big numbers cannot push the others out. */
function takeTurns(lists, limit) {
  const taken = lists.map(() => 0);
  for (let left = limit, i = 0, idle = 0; left > 0 && idle < lists.length; i = (i + 1) % lists.length) {
    if (taken[i] < lists[i].length) { taken[i]++; left--; idle = 0; } else idle++;
  }
  return lists.flatMap((l, i) => l.slice(0, taken[i]));
}
