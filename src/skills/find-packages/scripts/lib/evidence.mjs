// Complete the facts about the shortlist: release details, repository health and known vulnerabilities.
// A fact that could not be fetched stays missing and is shown as unknown. It is never assumed to be fine.
import { sourceById } from './sources/index.mjs';

const AT_ONCE = 8; // Packagist asks for at most 10 requests in parallel
const ALONE = 5; // single repository lookups: anonymous callers get 60 an hour
const API = 'https://api.github.com';

/** "git+ssh://git@github.com/Acme/Thing.git" -> "Acme/Thing" */
export function githubName(url) {
  const m = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?]|$)/i.exec(String(url ?? ''));
  return m ? `${m[1]}/${m[2]}` : undefined;
}

export async function addEvidence(web, candidates) {
  const problems = [];
  const attempt = async (what, work) => { try { await work(); } catch (e) { problems.push(`${what}: ${e.message}`); } };
  const detailed = await inParallel(candidates, async (c) => {
    const details = sourceById(c.source).details;
    if (!details) return c;
    try { return { ...c, ...known(await details(web, c)) }; } catch { return c; }
  });
  const result = detailed.map((c) => ({ ...c, github: githubName(c.repo) }));
  await Promise.all([
    attempt('GitHub (stars, licence, upkeep)', () => addHealth(web, result)),
    attempt('OSV (known issues)', () => addIssues(web, result)),
  ]);
  return { candidates: result, problems };
}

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
async function addHealth(web, candidates) {
  const names = [...new Set(candidates.map((c) => c.github?.toLowerCase()).filter(Boolean))];
  if (!names.length) return;
  const health = new Map();
  try {
    const { items } = await web.json(`${API}/search/repositories?per_page=100&q=${encodeURIComponent(names.map((n) => `repo:${n}`).join(' '))}`);
    for (const r of items) health.set(r.full_name.toLowerCase(), r);
  } catch (e) {
    if (e.status === 403 || e.status === 429) throw new Error('the limit for anonymous use is reached. Wait a minute, or set GITHUB_TOKEN for a higher limit');
    if (e.status !== 422) throw e;
  }
  await Promise.all(names.filter((n) => !health.has(n)).slice(0, ALONE).map(async (n) => {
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
    if (!c.updated || new Date(r.pushed_at) > new Date(c.updated)) c.updated = r.pushed_at;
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
