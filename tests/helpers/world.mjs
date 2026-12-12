// A small world for tests: a project folder, a cache folder, a fixed clock and recorded source responses.
// Tests drive the command line through `run(argv, env)` and read what it prints and writes.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/skills/find-packages/scripts/lib/cli.mjs';

export const NOW = new Date('2026-12-12T09:00:00Z');

/**
 * responses: { 'host/path-prefix': body | (url) => body | { status } | Error }
 * The longest matching prefix wins. An unknown address answers 404, like a source that has nothing.
 */
export function world({ files = {}, responses = {}, vars = {} } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'stack-scout-test-'));
  const cwd = path.join(root, 'project');
  mkdirSync(cwd);
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(cwd, name)), { recursive: true });
    writeFileSync(path.join(cwd, name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  const requests = [];
  const table = { ...responses };
  const fetch = async (input, init = {}) => {
    const url = String(input);
    requests.push({ url, headers: init.headers || {}, method: init.method || 'GET', body: init.body });
    const address = decodeURIComponent(url.replace(/^https:\/\//, ''));
    const key = Object.keys(table).filter((k) => address.startsWith(k)).sort((a, b) => b.length - a.length)[0];
    let body = key === undefined ? { status: 404 } : table[key];
    if (typeof body === 'function') body = body(new URL(url), init);
    if (body instanceof Error) throw body;
    if (body && typeof body === 'object' && typeof body.status === 'number' && Object.keys(body).length === 1) return new Response('', { status: body.status });
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: 200 });
  };
  return {
    cwd,
    requests,
    responses: table,
    asked: (host) => requests.some((r) => r.url.includes(host)),
    read: (name) => readFileSync(path.join(cwd, name), 'utf8'),
    has: (name) => existsSync(path.join(cwd, name)),
    write: (name, content) => writeFileSync(path.join(cwd, name), content),
    async scout(...argv) {
      const out = [];
      const code = await run(argv, { fetch, now: () => NOW, cwd, cacheDir: path.join(root, 'cache'), vars, out: (s) => out.push(s) });
      const text = out.join('\n');
      return { code, text, run: /^Run: (\S+)/m.exec(text)?.[1] };
    },
    /** Rows of the first Markdown table as arrays of cells, header excluded. */
    rows: (text) => text.split('\n').filter((l) => l.startsWith('|')).slice(2).map((l) => l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim())),
    clean: () => rmSync(root, { recursive: true, force: true }),
  };
}

export const packagist = (...rows) => ({ results: rows.map((r) => ({ url: `https://packagist.org/packages/${r.name}`, description: '', repository: '', downloads: 0, favers: 0, ...r })), total: rows.length });
export const npm = (...rows) => ({ objects: rows.map(({ weekly = 0, dependents = 0, ...p }) => ({ downloads: { weekly, monthly: weekly * 4 }, dependents, package: { version: '1.0.0', license: 'MIT', date: '2026-11-01T00:00:00Z', links: {}, publisher: { username: 'someone' }, ...p } })), total: rows.length });
/** The scout command for one candidate, found by name in the shortlist. */
export const idOf = (text, name) => {
  const line = text.split('\n').find((l) => new RegExp(`^\\[(\\d+)\\] .*${name.replace(/[/.]/g, '\\$&')}( |$)`).test(l));
  if (!line) throw new Error(`${name} is not in the shortlist:\n${text}`);
  return /^\[(\d+)\]/.exec(line)[1];
};

/**
 * GitHub answers two questions at the same address: health checks ("repo:a/b repo:c/d") from `repos`,
 * and keyword searches with `found`. Like the real one, it leaves out repositories it does not know and answers 422 when it knows none.
 */
export function github(repos = {}, found = []) {
  const item = (full_name, r) => ({ id: 1, full_name, html_url: `https://github.com/${full_name}`, description: 'A project', stargazers_count: 7300, license: { spdx_id: 'MIT' }, archived: false, pushed_at: '2026-11-30T10:00:00Z', owner: { login: full_name.split('/')[0] }, ...r });
  const known = Object.entries({ ...repos, ...Object.fromEntries(found.map((h) => [h.full_name, h])) });
  return (url) => {
    const asked = [...url.searchParams.get('q').matchAll(/(?:^|\s)repo:(\S+)/g)].map((m) => m[1].toLowerCase());
    if (!asked.length) return { items: found.map((h) => item(h.full_name, h)) };
    const items = known.filter(([name]) => asked.includes(name.toLowerCase())).map(([name, r]) => item(name, r));
    return items.length ? { items } : { status: 422 };
  };
}
