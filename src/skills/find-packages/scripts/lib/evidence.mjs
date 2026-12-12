// Complete the facts about the shortlist: release details, repository health and known vulnerabilities.
// A fact that could not be fetched stays missing and is shown as unknown. It is never assumed to be fine.
import { sourceById } from './sources/index.mjs';
import { githubName } from './text.mjs';
import { licence } from './licence.mjs';

const AT_ONCE = 8; // Packagist asks for at most 10 requests in parallel
const ALONE = 5; // single repository lookups: anonymous callers get 60 an hour
const API = 'https://api.github.com';

const GITHUB = 'GitHub (stars, licence, upkeep)';

/** Stars for candidates whose source has no numbers, so that the shortlist is not cut blindly. */
export async function addStars(web, candidates) {
  try { await addHealth(web, candidates, 0); return []; } catch (e) { return [`${GITHUB}: ${e.message}`]; }
}

export async function addEvidence(web, candidates) {
  const problems = [];
  const attempt = async (what, work) => { try { await work(); } catch (e) { problems.push(`${what}: ${e.message}`); } };
  const result = await inParallel(candidates, async (c) => {
    const details = sourceById(c.source).details;
    if (!details) return c;
    try { return { ...c, ...known(await details(web, c)), detailed: true }; } catch (e) {
      // 404 means the registry has no such page for this one candidate. Anything else is the registry failing.
      return { ...c, failed: e.status === 404 ? undefined : e.message };
    }
  });
  for (const id of new Set(result.filter((c) => c.failed).map((c) => c.source))) {
    const own = result.filter((c) => c.source === id);
    if (!own.some((c) => c.detailed)) problems.push(`${sourceById(id).name} (licence, release): ${own.find((c) => c.failed).failed}`);
  }
  await Promise.all([
    attempt(GITHUB, () => addHealth(web, result)),
    attempt('OSV (known issues)', () => addIssues(web, result)),
  ]);
  return { candidates: result.map((c) => ({ ...c, updated: later(c.updated, c.pushed) })), problems };
}

const later = (a, b) => (!a || new Date(b) > new Date(a) ? b || a : a);
const known = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));

async function inParallel(items, work) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await work(items[i]); }
  }));
  return out;
}

/** One search call answers for up to 100 repositories. Renamed ones are missing from it and are asked for one by one. */
async function addHealth(web, candidates, alone = ALONE) {
  for (const c of candidates) c.github = githubName(c.repo);
  const names = [...new Set(candidates.filter((c) => !c.githubId).map((c) => c.github?.toLowerCase()).filter(Boolean))].slice(0, 100);
  if (!names.length) return;
  const health = new Map();
  try {
    const { items } = await web.json(`${API}/search/repositories?per_page=100&q=${encodeURIComponent(names.map((n) => `repo:${n}`).join(' '))}`);
    for (const r of items) health.set(r.full_name.toLowerCase(), r);
  } catch (e) {
    if (e.status === 403 || e.status === 429) throw new Error('the limit for anonymous use is reached. Wait a minute, or set GITHUB_TOKEN for a higher limit');
    if (e.status !== 422) throw e;
  }
  await Promise.all(names.filter((n) => !health.has(n)).slice(0, alone).map(async (n) => {
    try { health.set(n, await web.json(`${API}/repos/${n}`)); } catch { /* stays unknown */ }
  }));
  for (const c of candidates) {
    const r = health.get(c.github?.toLowerCase());
    if (!r) continue;
    c.stars = r.stargazers_count;
    c.githubId = r.id;
    c.archived = r.archived;
    const named = r.license?.spdx_id;
    if (!c.licence && named && named !== 'NOASSERTION') c.licence = named;
    c.pushed = r.pushed_at;
  }
}

/** How many stars each recommendation gained in 30 days, from trendrepo.dev. Nice to have: without it the table just says less. */
export async function addTrend(web, candidates) {
  await Promise.all(candidates.filter((c) => c.githubId).map(async (c) => {
    try { c.gained = (await web.json(`https://trendrepo.dev/api/repo/${c.githubId}`)).windows.find((w) => w.key === '30d')?.gained; } catch { /* stays unknown */ }
  }));
}

const MOST_PARTS = 20;

/** A permissive package can still bring copyleft code along. Direct dependencies of the recommendations are checked; `parts` lists the copyleft ones. */
export async function addParts(web, candidates) {
  const names = new Map(candidates.flatMap((c) => (c.brings || []).slice(0, MOST_PARTS).map((name) => [`${c.source} ${name}`, { source: c.source, name }])));
  const checked = new Map(await inParallel([...names], async ([key, part]) => {
    try { return [key, licence((await sourceById(part.source).details(web, part)).licence)]; } catch { return [key, null]; }
  }));
  for (const c of candidates) {
    c.parts = (c.brings || []).map((name) => ({ name, licence: checked.get(`${c.source} ${name}`) })).filter((p) => p.licence?.status === 'copyleft').map((p) => ({ name: p.name, label: p.licence.label }));
  }
}

/** Only exact versions are asked about: without one, OSV lists every past problem and makes healthy packages look bad. */
async function addIssues(web, candidates) {
  const asked = candidates.filter((c) => sourceById(c.source).osv && c.version);
  if (!asked.length) return;
  const queries = asked.map((c) => ({ package: { name: c.name, ecosystem: sourceById(c.source).osv }, version: c.version.replace(/^v(?=\d)/, '') }));
  const { results } = await web.json('https://api.osv.dev/v1/querybatch', { method: 'POST', body: JSON.stringify({ queries }), headers: { 'content-type': 'application/json' } });
  asked.forEach((c, i) => { c.issues = (results[i]?.vulns || []).length; });
}
