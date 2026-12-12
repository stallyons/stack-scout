// The only place that talks to the network.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const AGENT = 'stack-scout/1.0 (+https://github.com/stallyons/stack-scout)';
const TIMEOUT_MS = 15000;
const DAY_MS = 24 * 3600 * 1000;

export function http(env) {
  const token = env.vars.GITHUB_TOKEN || env.vars.GH_TOKEN;
  async function request(url, { headers = {}, ...init } = {}) {
    if (token && new URL(url).origin === 'https://api.github.com') headers = { ...headers, authorization: `Bearer ${token}` };
    let res;
    try {
      res = await env.fetch(url, { ...init, headers: { 'user-agent': AGENT, ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (e) {
      throw new Error(e?.name === 'TimeoutError' ? `no answer in ${TIMEOUT_MS / 1000} seconds` : `could not connect (${e?.cause?.code || e?.message || e})`);
    }
    if (!res.ok) throw Object.assign(new Error(`answered ${res.status}`), { status: res.status });
    return res.text();
  }
  /** With `cache`, an answer is kept on disk for a day. For large lists that change slowly. */
  async function get(url, { cache, ...init } = {}, read) {
    if (!cache) return read(await request(url, init));
    const file = path.join(env.cacheDir, 'lists', `${createHash('sha256').update(url).digest('hex').slice(0, 24)}.json`);
    try {
      const kept = JSON.parse(readFileSync(file, 'utf8'));
      const age = env.now().getTime() - kept.at;
      if (age >= 0 && age < DAY_MS) return read(kept.text);
    } catch { /* not there yet, or damaged: ask again */ }
    const text = await request(url, init);
    const value = read(text); // an unreadable answer is not kept
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify({ at: env.now().getTime(), text }));
    } catch { /* a read-only disk only costs speed */ }
    return value;
  }
  return {
    json: (url, init) => get(url, init, (t) => { try { return JSON.parse(t); } catch { throw new Error('gave an unreadable answer'); } }),
    text: (url, init) => get(url, init, (t) => t),
  };
}
