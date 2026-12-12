// Ask the sources and turn their answers into one list of candidates.
import { http } from './http.mjs';
import { clean } from './text.mjs';

export async function search(env, { queries, sources }) {
  const web = http(env);
  const lists = [];
  const asked = await Promise.all(sources.map(async (source) => {
    try {
      for (const query of queries) lists.push((await source.search(web, query)).map((c, i) => ({ ...c, source: source.id, kind: c.kind || source.kinds[0], position: i })));
      return { id: source.id, ok: true };
    } catch (e) {
      return { id: source.id, ok: false, error: e.message };
    }
  }));
  const seen = new Map();
  for (const c of lists.flat()) {
    const key = `${c.kind}:${c.source}:${c.name}`;
    if (!seen.has(key)) seen.set(key, { ...c, name: clean(c.name, 120), description: clean(c.description) });
  }
  return { asked, candidates: [...seen.values()] };
}
