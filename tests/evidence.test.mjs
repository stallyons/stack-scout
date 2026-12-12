import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm, github, idOf } from './helpers/world.mjs';

const GH = 'api.github.com/search/repositories';
const release = (name, extra = {}) => ({ packages: { [name]: [{ name, version: 'v3.1.2', license: ['MIT'], time: '2026-02-21T08:51:10+00:00', require: { php: '^8.1', 'illuminate/support': '^12|^13.0', 'acme/internal': '^1' }, ...extra }] } });
const line = (text, name) => { const all = text.split('\n'); return all[all.findIndex((l) => l.startsWith(`[${idOf(text, name)}]`))]; };

function php(t, responses = {}, rows = [{ name: 'barryvdh/laravel-dompdf', downloads: 139000000, repository: 'https://github.com/barryvdh/laravel-dompdf' }]) {
  const w = world({ files: { 'composer.json': { require: { php: '^8.3', 'laravel/framework': '^12.0' } } }, responses: { 'packagist.org/search.json': packagist(...rows), ...responses } });
  t.after(w.clean);
  return w;
}

test('a package shows its licence, release, needs, stars and that it has no known issues', async (t) => {
  const w = php(t, {
    'repo.packagist.org/p2/barryvdh/laravel-dompdf.json': release('barryvdh/laravel-dompdf'),
    [GH]: github({ 'barryvdh/laravel-dompdf': {} }),
    'api.osv.dev/v1/querybatch': { results: [{}] },
  });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const l = line(text, 'barryvdh/laravel-dompdf');
  assert.match(l, /139M downloads \| 7\.3K stars \| MIT \| updated 2026-11/);
  assert.match(l, /needs php \^8\.1, illuminate\/support \^12 or \^13\.0/);
  assert.doesNotMatch(l, /acme\/internal/);
  assert.match(l, /no known issues/);
});

test('known vulnerabilities in the latest version are shown and cost score', async (t) => {
  const rows = [{ name: 'a/safe', downloads: 1000000 }, { name: 'b/holes', downloads: 1000000 }];
  const w = php(t, {
    'repo.packagist.org/p2/a/safe.json': release('a/safe'), 'repo.packagist.org/p2/b/holes.json': release('b/holes'),
    'api.osv.dev/v1/querybatch': (url, init) => ({ results: JSON.parse(init.body).queries.map((q) => (q.package.name === 'b/holes' && q.package.ecosystem === 'Packagist' && q.version === '3.1.2' ? { vulns: [{ id: 'GHSA-1' }, { id: 'GHSA-2' }] } : {})) }),
  }, rows);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(line(s.text, 'b/holes'), /2 known issues/);
  const r = await w.scout('report', '--run', s.run, '--fit', `${idOf(s.text, 'b/holes')}=5 Same`, '--fit', `${idOf(s.text, 'a/safe')}=5 Same`);
  const [first, second] = w.rows(r.text);
  assert.match(first.join(' '), /a\/safe/);
  assert.match(second.join(' '), /b\/holes.*2 known issues/);
});

test('what the first answer hid is still filtered: archived repo, closed licence, deprecated version', async (t) => {
  const w = world({ files: { 'package.json': {} }, responses: {
    'registry.npmjs.org/-/v1/search': npm(
      { name: 'dead', weekly: 9000, links: { repository: 'git+ssh://git@github.com/acme/dead.git' } },
      { name: 'turned-closed', weekly: 9000, license: undefined, links: { repository: 'git+https://github.com/acme/closed.git' } },
      { name: 'replaced', weekly: 9000 }, { name: 'fine', weekly: 9 }),
    [GH]: github({ 'acme/dead': { archived: true }, 'acme/closed': { license: { spdx_id: 'BUSL-1.1' } } }),
    'registry.npmjs.org/replaced/latest': { name: 'replaced', version: '1.0.0', deprecated: 'use fine' },
    'registry.npmjs.org/fine/latest': { name: 'fine', version: '1.0.0', engines: { node: '>=20' } },
  } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'thing');
  assert.match(text, /dead \(archived\)/);
  assert.match(text, /turned-closed \(no open-source licence\)/);
  assert.match(text, /replaced \(abandoned\)/);
  assert.match(line(text, 'fine'), /needs node >=20/);
});

test('other registries get licence, date and repository from deps.dev', async (t) => {
  const w = world({ files: { 'a.csproj': '<Project/>' }, responses: {
    'azuresearch-usnc.nuget.org/query': { data: [{ id: 'PDFsharp', version: '6.5.0', totalDownloads: 88630628, owners: ['x'] }] },
    'api.deps.dev/v3/systems/nuget/packages/PDFsharp/versions/6.5.0': { publishedAt: '2026-10-14T09:03:44Z', isDeprecated: false, licenses: ['MIT'], links: [{ label: 'SOURCE_REPO', url: 'https://github.com/empira/PDFsharp' }] },
    [GH]: github({ 'empira/PDFsharp': { stargazers_count: 1200, pushed_at: '2026-01-01T00:00:00Z' } }),
  } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(line(text, 'PDFsharp'), /1\.2K stars \| MIT \| updated 2026-10/);
});

test('evidence that cannot be fetched is called unknown, never clean', async (t) => {
  const w = php(t, { [GH]: { status: 403 }, 'api.osv.dev/': { status: 500 }, 'repo.packagist.org/p2/barryvdh/laravel-dompdf.json': release('barryvdh/laravel-dompdf') });
  const { text, code } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(code, 0);
  assert.match(line(text, 'barryvdh/laravel-dompdf'), /issues not checked/);
  assert.match(text, /OSV.*answered 500/);
});

test('a well-kept, starred project beats a forgotten one with the same downloads and fit', async (t) => {
  const rows = [{ name: 'a/forgotten', downloads: 1000000, repository: 'https://github.com/a/forgotten' }, { name: 'b/cared', downloads: 1000000, repository: 'https://github.com/b/cared' }];
  const w = php(t, {
    [GH]: github({ 'a/forgotten': { stargazers_count: 12, pushed_at: '2025-02-01T00:00:00Z' }, 'b/cared': {} }),
  }, rows);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const r = await w.scout('report', '--run', s.run, '--fit', `${idOf(s.text, 'a/forgotten')}=4 Same`, '--fit', `${idOf(s.text, 'b/cared')}=4 Same`);
  assert.match(w.rows(r.text)[0].join(' '), /b\/cared/);
});

test('a poor fit never wins through popularity alone', async (t) => {
  const rows = [{ name: 'giant/loosely-related', downloads: 900000000, repository: 'https://github.com/giant/x' }, { name: 'small/exact', downloads: 20000, repository: 'https://github.com/small/exact' }];
  const w = php(t, { [GH]: github({ 'giant/x': { stargazers_count: 90000 }, 'small/exact': { stargazers_count: 300 } }), }, rows);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const r = await w.scout('report', '--run', s.run, '--fit', `${idOf(s.text, 'giant/loosely-related')}=2 Loosely`, '--fit', `${idOf(s.text, 'small/exact')}=5 Exactly`);
  assert.match(w.rows(r.text)[0].join(' '), /small\/exact/);
});

test('a plugin without its own numbers is judged by the stars of its repository', async (t) => {
  const w = world({ responses: {
    'raw.githubusercontent.com/anthropics/claude-plugins-official/': { plugins: [{ name: 'figma', description: 'Figma designs', source: { source: 'url', url: 'https://github.com/figma/mcp-server-guide.git' } }] },
    [GH]: github({ 'figma/mcp-server-guide': { stargazers_count: 5100 } }),
  } });
  t.after(w.clean);
  const s = await w.scout('search', '--need', 'x', '--query', 'figma', '--kinds', 'plugin');
  assert.match(line(s.text, 'figma'), /plugin figma \| 5\.1K stars \| MIT/);
});

test('a renamed repository, which the batch leaves out, is looked up on its own', async (t) => {
  const w = php(t, { [GH]: github({ 'other/thing': {} }), 'api.github.com/repos/barryvdh/laravel-dompdf': { full_name: 'new/home', stargazers_count: 4200, license: { spdx_id: 'MIT' }, archived: false, pushed_at: '2026-11-30T10:00:00Z' } },
    [{ name: 'barryvdh/laravel-dompdf', downloads: 5, repository: 'https://github.com/barryvdh/laravel-dompdf' }, { name: 'o/t', downloads: 5, repository: 'https://github.com/other/thing' }]);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(line(text, 'barryvdh/laravel-dompdf'), /4\.2K stars/);
});

test('a used-up GitHub limit is explained, with what to do', async (t) => {
  const w = php(t, { [GH]: { status: 403 } });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(text, /GitHub.*limit.*GITHUB_TOKEN/);
});

test('an old release in a repository that is still worked on is not called unmaintained', async (t) => {
  const version = { versionKey: { system: 'MAVEN', name: 'org.x:auth', version: '5.1' } };
  const w = world({
    files: { 'pom.xml': '<project/>' },
    responses: {
      [GH]: github({}, [{ full_name: 'x/auth' }]), 'api.deps.dev/v3/projects/github.com/x/auth:packageversions': { versions: [version] },
      'api.deps.dev/v3/systems/maven/': { licenses: ['Apache-2.0'], publishedAt: '2021-11-01T00:00:00Z' },
    },
  });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'auth');
  assert.match(line(text, 'org.x:auth'), /Apache-2\.0 \| updated 2026-11/);
});

test('one repository with many packages takes at most two places, for what other packages build on', async (t) => {
  const repository = 'https://github.com/d/react-pdf';
  const w = world({ files: { 'package.json': {} }, responses: {
    'registry.npmjs.org/-/v1/search': npm(...['types', 'fns', 'svg', 'font'].map((n) => ({ name: `@rp/${n}`, weekly: 11e6, dependents: 60, links: { repository } })), ...Array.from({ length: 25 }, (_, i) => ({ name: `addon-${i}`, weekly: 10 })), { name: '@rp/renderer', weekly: 4e6, dependents: 900, links: { repository } }, { name: 'other', weekly: 5 }),
  } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'react pdf');
  assert.equal([...text.matchAll(/package @rp/g)].length, 2);
  assert.match(text, /package @rp\/renderer/);
  assert.match(text, /package other/);
});
