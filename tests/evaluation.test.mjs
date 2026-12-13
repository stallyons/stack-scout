// Behaviour that real agents showed to be missing when they used the skill on real projects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm } from './helpers/world.mjs';

const p2 = (name, license, require = {}) => ({ packages: { [name]: [{ version: '3.1.0', license: [license], time: '2026-11-01T00:00:00Z', require }] } });
function setup(t, responses, files = { 'composer.json': {} }) {
  const w = world({ files, responses });
  t.after(w.clean);
  return w;
}

test('the table names copyleft parts that a permissive package brings along', async (t) => {
  const w = setup(t, {
    'packagist.org/search.json': packagist({ name: 'a/wrapper', downloads: 9 }, { name: 'a/pure', downloads: 8 }),
    'repo.packagist.org/p2/a/wrapper.json': p2('a/wrapper', 'MIT', { php: '^8.1', 'ext-dom': '*', 'dompdf/dompdf': '^3.0', 'psr/log': '^3' }),
    'repo.packagist.org/p2/a/pure.json': p2('a/pure', 'MIT', { 'psr/log': '^3' }),
    'repo.packagist.org/p2/dompdf/dompdf.json': p2('dompdf/dompdf', 'LGPL-2.1'),
    'repo.packagist.org/p2/psr/log.json': p2('psr/log', 'MIT'),
  });
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const { text } = await w.scout('report', '--run', s.run, '--fit', '1=5 A', '--fit', '2=4 B');
  const [wrapper, pure] = w.rows(text);
  assert.match(wrapper.join(' '), /MIT, brings in dompdf\/dompdf: LGPL-2\.1 \(copyleft\)/);
  assert.doesNotMatch(pure.join(' '), /brings in/);
  assert.equal(w.asked('ext-dom'), false);
});

test('npm packages are checked for what they bring along too', async (t) => {
  const w = setup(t, {
    'registry.npmjs.org/-/v1/search': npm({ name: 'wrap', weekly: 9 }),
    'registry.npmjs.org/wrap/latest': { license: 'MIT', dependencies: { 'gpl-core': '^1' } },
    'registry.npmjs.org/gpl-core/latest': { license: 'GPL-3.0-only' },
  }, { 'package.json': {} });
  const s = await w.scout('search', '--need', 'x', '--query', 'wrap');
  const { text } = await w.scout('report', '--run', s.run, '--fit', '1=5 A');
  assert.match(text, /MIT, brings in gpl-core: GPL-3\.0 \(copyleft\)/);
});

test('--add continues an earlier search, so one table can rank both', async (t) => {
  const w = setup(t, { 'packagist.org/search.json': (url) => packagist(...(url.searchParams.get('q') === 'pdf' ? [{ name: 'a/one', downloads: 9 }] : [{ name: 'a/one', downloads: 9 }, { name: 'b/two', downloads: 8 }])) });
  const first = await w.scout('search', '--need', 'Make PDFs', '--query', 'pdf');
  const more = await w.scout('search', '--add', first.run, '--query', 'invoice');
  assert.equal(more.run, first.run);
  assert.match(more.text, /\[2\] package b\/two/);
  assert.doesNotMatch(more.text, /\[1\]/);
  const { text } = await w.scout('report', '--run', first.run, '--fit', '1=4 A', '--fit', '2=5 B');
  assert.equal(w.rows(text).length, 2);
  assert.match(w.read('stack-scout.md'), /Make PDFs[\s\S]*"pdf", "invoice"/);
});

test('--add with a package name explains that it takes the run id', async (t) => {
  const w = setup(t, { 'packagist.org/search.json': packagist({ name: 'a/one', downloads: 9 }) });
  const first = await w.scout('search', '--need', 'Make PDFs', '--query', 'pdf');
  for (const name of ['@fastify/ajv-compiler', 'ajv']) {
    const { text } = await w.scout('search', '--run', first.run, '--add', name, '--query', 'ajv compiler');
    assert.match(text, /--add takes the run id .*put the name in --query/);
    assert.ok(text.includes(`--add ${first.run}`), text);
  }
});

test('--add says when it brought nothing new', async (t) => {
  const w = setup(t, { 'packagist.org/search.json': packagist({ name: 'a/one', downloads: 9 }) });
  const first = await w.scout('search', '--need', 'Make PDFs', '--query', 'pdf');
  assert.match((await w.scout('search', '--add', first.run, '--query', 'pdf files')).text, /Nothing new/);
});

test('copyleft can be limited to kinds that leave your own code alone', async (t) => {
  const row = (name) => ({ name, downloads: 5 });
  const w = setup(t, {
    'packagist.org/search.json': packagist(row('a/lgpl'), row('a/gpl'), row('a/agpl'), row('a/mpl'), row('a/mit')),
    ...Object.fromEntries([['a/lgpl', 'LGPL-3.0'], ['a/gpl', 'GPL-3.0'], ['a/agpl', 'AGPL-3.0'], ['a/mpl', 'MPL-2.0'], ['a/mit', 'MIT']].map(([n, l]) => [`repo.packagist.org/p2/${n}.json`, p2(n, l)])),
  });
  await w.scout('profile');
  w.write('stack-scout.md', w.read('stack-scout.md').replace('| Copyleft licences | show |', '| Copyleft licences | weak |'));
  const { text } = await w.scout('search', '--need', 'x', '--query', 'a');
  for (const n of ['a/lgpl', 'a/mpl', 'a/mit']) assert.match(text, new RegExp(`package ${n} `));
  assert.match(text, /Left out: .*a\/gpl \(strong copyleft licence\)/);
  assert.match(text, /a\/agpl \(strong copyleft licence\)/);
});

for (const [lock, files, command] of [
  ['pnpm-lock.yaml', { 'package.json': {} }, 'pnpm add left'], ['yarn.lock', { 'package.json': {} }, 'yarn add left'], ['bun.lock', { 'package.json': {} }, 'bun add left'], ['package-lock.json', { 'package.json': {} }, 'npm install left'],
]) {
  test(`with ${lock} the install command is "${command}"`, async (t) => {
    const w = setup(t, { 'registry.npmjs.org/-/v1/search': npm({ name: 'left', weekly: 9 }) }, { ...files, [lock]: 'x' });
    const s = await w.scout('search', '--need', 'x', '--query', 'left');
    assert.ok((await w.scout('report', '--run', s.run, '--fit', '1=5 A')).text.includes(`1. ${command}\n`));
    assert.ok((await w.scout('decide', '--run', s.run, '--install', '1')).text.includes(command));
  });
}

test('Python projects get the command of uv or Poetry when they use it', async (t) => {
  const responses = { 'sql-clickhouse.clickhouse.com/': { data: [{ package: 'saq', summary: 'Queue', downloads_30d: '300000' }], statistics: { rows_read: 5 } } };
  for (const [lock, command] of [['uv.lock', 'uv add saq'], ['poetry.lock', 'poetry add saq'], ['other.txt', 'pip install saq']]) {
    const w = setup(t, responses, { 'pyproject.toml': '', [lock]: '' });
    const s = await w.scout('search', '--need', 'x', '--query', 'saq');
    assert.ok((await w.scout('report', '--run', s.run, '--fit', '1=5 A')).text.includes(`1. ${command}\n`), command);
  }
});

test('MCP servers start with the version that was looked at', async (t) => {
  const w = setup(t, { 'registry.modelcontextprotocol.io/v0/servers': { servers: [{ server: { name: 'io.x/pg', description: 'Postgres', version: '1.2.3', packages: [{ registryType: 'npm', identifier: '@x/pg', version: '1.2.3' }] }, _meta: { 'io.modelcontextprotocol.registry/official': { status: 'active', updatedAt: '2026-11-01T00:00:00Z' } } }] } }, {});
  const s = await w.scout('search', '--need', 'x', '--query', 'postgres', '--kinds', 'mcp');
  assert.match((await w.scout('report', '--run', s.run, '--fit', '1=5 A')).text, /npx -y @x\/pg@1\.2\.3/);
});

test('a long Python phrase does not need every word to match, a short one does', async (t) => {
  const w = setup(t, { 'sql-clickhouse.clickhouse.com/': { data: [], statistics: { rows_read: 5 } } }, { 'pyproject.toml': '' });
  await w.scout('search', '--need', 'x', '--query', 'async task queue redis', '--query', 'pdf invoice', '--query', 'arq');
  const asked = w.requests.filter((r) => r.url.includes('clickhouse')).map((r) => new URL(r.url).searchParams);
  assert.deepEqual(asked.map((p) => p.get('param_least')), ['2', '2', '1']);
  assert.deepEqual(asked.map((p) => p.get('param_exact')), ['async-task-queue-redis', 'pdf-invoice', 'arq']);
});

test('a library that npm search misses comes in through Best of JS, with the facts of npm', async (t) => {
  const w = setup(t, {
    'registry.npmjs.org/-/v1/search': npm({ name: 'other', weekly: 9 }),
    'registry.npmjs.org/zod/latest': { version: '4.1.0', license: 'MIT', description: 'x' },
    'api.npmjs.org/downloads/point/last-week/zod': { downloads: 477000000 },
    'bestofjs.org/projects.md': '1. [Zod](/projects/zod.md) \u2014 Schema validation\n',
    'bestofjs.org/projects/zod.md': '# Zod\n\n- Repository: [colinhacks/zod](https://github.com/colinhacks/zod)\n- Package: [zod](https://www.npmjs.com/package/zod)\n',
  }, { 'package.json': {}, 'pnpm-lock.yaml': '' });
  const { text, run } = await w.scout('search', '--need', 'x', '--query', 'schema validation');
  assert.match(text, /package zod \| 477M downloads a week \| MIT .*\| npm \| listed in Best of JS/);
  const id = /\[(\d+)\] package zod/.exec(text)[1];
  assert.match((await w.scout('report', '--run', run, '--fit', `${id}=5 A`)).text, /1\. pnpm add zod/);
});

test('a package found by npm and by Best of JS is one candidate', async (t) => {
  const w = setup(t, {
    'registry.npmjs.org/-/v1/search': npm({ name: 'zod', weekly: 9, links: { repository: 'https://github.com/colinhacks/zod' } }),
    'bestofjs.org/projects.md': '1. [Zod](/projects/zod.md) \u2014 Schema validation\n',
    'bestofjs.org/projects/zod.md': '- Repository: [colinhacks/zod](https://github.com/colinhacks/zod)\n- Package: [zod](https://www.npmjs.com/package/zod)\n',
  }, { 'package.json': {} });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'schema validation', '--kinds', 'package,repo');
  assert.equal([...text.matchAll(/^\[\d+\]/gm)].length, 1);
  assert.match(text, /package zod .*listed in Best of JS/);
});
