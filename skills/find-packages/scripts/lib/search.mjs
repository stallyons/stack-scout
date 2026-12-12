// Ask the sources and turn their answers into a shortlist.
import { http } from './http.mjs';
import { address, clean, githubName, isName } from './text.mjs';
import { popularity } from './score.mjs';
import { addEvidence, addStars } from './evidence.mjs';
import { sourceById } from './sources/index.mjs';
import { reasonToDrop } from './filters.mjs';

export async function search(env, { queries, sources, filters, limit, kinds, ecosystems }) {
  const web = http(env);
  const answers = await Promise.all(sources.map((s) => ask(web, s, queries, { kinds, ecosystems })));
  const dropped = [];
  const keep = (c) => {
    const reason = reasonToDrop(c, filters, env.now());
    if (reason) dropped.push({ name: c.name, reason });
    return !reason;
  };
  const lists = merge(answers.map(({ found }) => unique(found))).map((l) => notTooMany(l.filter((c) => kinds.includes(c.kind))));
  const unmeasured = lists.map((l) => l.filter((c) => !Number.isFinite(c.popularity)));
  const starless = await addStars(web, takeTurns(unmeasured, 100));
  const { candidates, problems } = await addEvidence(web, fill(lists.map((l) => l.filter(keep).sort(byExpectation)), limit));
  return { asked: answers.map(({ found, ...a }) => ({ ...a, found: found.length })), dropped, problems: [...new Set([...starless, ...problems])], candidates: withoutTwins(candidates.filter(keep)) };
}

async function ask(web, source, queries, context) {
  const warnings = [];
  const warn = (message) => warnings.push(message);
  const results = await Promise.allSettled(queries.map((query) => source.search(web, query, { ...context, warn })));
  const failed = results.find((r) => r.status === 'rejected');
  const found = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []).map((c, i, all) => ({
    ...c, source: c.source || source.id, kind: c.kind || source.kinds[0], position: i / Math.max(20, all.length), name: clean(c.name, 120), description: clean(c.description),
    url: address(c.url, source.site), unusual: !(source.curated && c.kind !== 'package') && !isName(c.name), vouches: source.curated,
  })));
  const error = failed?.reason.message || warnings[0];
  return { id: source.id, ok: !error, error: error && clean(error), found };
}

/** Best first: what the source put on top, and what people use. */
const expectation = (c) => (sourceById(c.source).unranked ? usage(c) : 0.5 * (1 - c.position) + 0.5 * usage(c));
/** Packages that others build on are used for themselves. Downloads alone also count parts that only come along with something else. */
const usage = (c) => (c.dependents === undefined ? popularity(c) : 0.2 * popularity(c) + 0.8 * Math.min(1, Math.log10(1 + c.dependents) / 3));
const byExpectation = (a, b) => expectation(b) - expectation(a) || a.name.localeCompare(b.name);

/** One entry per name, best first. */
function unique(found) {
  const best = new Map();
  for (const c of found) if (!best.has(c.name) || best.get(c.name).position > c.position) best.set(c.name, c);
  return [...best.values()].sort(byExpectation);
}

const repoOf = (c) => githubName(c.repo)?.toLowerCase();

/** Curated entries vouch for what other sources found in the same repository. A candidate that is just a whole repository gives way to one with a name of its own. */
function merge(lists) {
  const all = lists.flat().filter(repoOf);
  const vouched = new Map();
  for (const c of all.filter((x) => x.vouches)) vouched.set(repoOf(c), [...(vouched.get(repoOf(c)) || []), ...c.listedBy]);
  const keyOf = (c) => `${c.kind} ${repoOf(c)}`;
  const whole = (c) => c.kind !== 'package' && c.name.toLowerCase() === repoOf(c);
  const seen = new Set(all.filter((c) => !whole(c)).map(keyOf));
  const isNew = (c) => !seen.has(keyOf(c)) && Boolean(seen.add(keyOf(c)));
  // The registry's own answer knows more about a package than a list that only names it.
  const published = new Set(lists.flat().filter((c) => c.kind === 'package' && !c.vouches).map((c) => `${c.source} ${c.name}`));
  const named = (c) => c.kind === 'package' && c.vouches && published.has(`${c.source} ${c.name}`);
  return lists.map((list) => list.filter((c) => !named(c) && (!whole(c) || isNew(c)))
    .map((c) => ({ ...c, listedBy: [...new Set([...(c.listedBy || []), ...(vouched.get(repoOf(c)) || [])])] })));
}

const MOST_PER_REPO = 2;

/** Large repositories publish dozens of packages. The most used may stay. */
function notTooMany(list) {
  const count = new Map();
  const stays = new Set([...list].sort((a, b) => usage(b) - usage(a) || byExpectation(a, b)).filter((c) => {
    const key = c.kind === 'package' && repoOf(c);
    if (!key) return true;
    count.set(key, (count.get(key) || 0) + 1);
    return count.get(key) <= MOST_PER_REPO;
  }));
  return list.filter((c) => stays.has(c));
}

/** A repository next to the package it publishes says the same thing twice, so the package stands for both. */
function withoutTwins(candidates) {
  const packaged = new Set(candidates.filter((c) => c.kind === 'package').map(repoOf).filter(Boolean));
  return candidates.filter((c) => c.kind !== 'repo' || !packaged.has(repoOf(c)));
}

/** Fill the shortlist. Places taken by twins go to other candidates. */
function fill(lists, limit) {
  const picked = takeTurns(lists, limit);
  const kept = new Set(withoutTwins(picked));
  const twins = new Set(picked.filter((c) => !kept.has(c)));
  return twins.size ? fill(lists.map((l) => l.filter((c) => !twins.has(c))), limit) : picked;
}

/** The sources take turns, so that a source with big numbers cannot push the others out. */
function takeTurns(lists, limit) {
  const taken = lists.map(() => 0);
  for (let left = limit, i = 0, idle = 0; left > 0 && idle < lists.length; i = (i + 1) % lists.length) {
    if (taken[i] < lists[i].length) { taken[i]++; left--; idle = 0; } else idle++;
  }
  return lists.flatMap((l, i) => l.slice(0, taken[i]));
}
