// Behaviour that the code review showed to be wrong or missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, github } from './helpers/world.mjs';

const GH = 'api.github.com/search/repositories';
function php(t, rows, responses = {}) {
  const w = world({ files: { 'composer.json': {} }, responses: { 'packagist.org/search.json': packagist(...rows), ...responses } });
  t.after(w.clean);
  return w;
}
const p2 = (name, license) => ({ [`repo.packagist.org/p2/${name}.json`]: { packages: { [name]: [{ version: '1.0.0', license: [license], time: '2026-11-01T00:00:00Z', require: { php: '^8.2' } }] } } });

test('two levels of fit outweigh every kind of fame', async (t) => {
  const w = php(t, [{ name: 'big/name', downloads: 5e7, repository: 'https://github.com/big/name' }, { name: 'small/exact', downloads: 1, repository: 'https://github.com/small/exact' }],
    { [GH]: github({ 'big/name': { stargazers_count: 90000 }, 'small/exact': { stargazers_count: 0, pushed_at: '2025-01-15T00:00:00Z' } }) });
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const first = /\[1\] package big/.test(s.text) ? ['1=3 Partly', '2=5 Exactly'] : ['2=3 Partly', '1=5 Exactly'];
  const r = await w.scout('report', '--run', s.run, '--fit', first[0], '--fit', first[1]);
  assert.match(w.rows(r.text)[0][1], /small\/exact/);
});

test('a note written inside a search entry survives a second report', async (t) => {
  const w = php(t, [{ name: 'a/b', downloads: 5 }]);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  await w.scout('report', '--run', s.run, '--fit', '1=3 First');
  w.write('stack-scout.md', w.read('stack-scout.md').replace('Decision: pending', 'Sam: ask legal before we choose.\n\nDecision: pending'));
  await w.scout('report', '--run', s.run, '--fit', '1=5 Second');
  const file = w.read('stack-scout.md');
  assert.match(file, /Sam: ask legal before we choose\./);
  assert.match(file, /Second/);
  assert.doesNotMatch(file, /First/);
  assert.equal(file.match(/Decision: pending/g).length, 1);
});

for (const [value, label] of [['(MIT OR Apache-2.0) AND GPL-3.0', 'GPL-3.0 (copyleft)'], ['MIT AND (GPL-2.0 OR Apache-2.0)', null], ['GPL', 'GPL (copyleft)'], ['AGPL', 'AGPL (copyleft)'], ['GNU GPL v3', 'GPL-3.0 (copyleft)'], ['GNU Lesser General Public License v2.1', 'LGPL-2.1 (copyleft)'], ['(MIT OR Apache-2.0) AND SSPL-1.0', 'closed']]) {
  test(`the licence "${value}" reads as ${label || 'open'}`, async (t) => {
    const w = php(t, [{ name: 'a/b', downloads: 5 }], p2('a/b', value));
    const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
    if (label === 'closed') assert.match(text, /a\/b \(no open-source licence\)/);
    else if (label) assert.ok(text.includes(`| ${label} |`), text);
    else assert.doesNotMatch(text, /copyleft|unknown/);
  });
}

test('a source that loses its second half says so', async (t) => {
  const w = world({ files: { 'pom.xml': '<project/>' }, responses: { [GH]: github({}, [{ full_name: 'x/y' }]), 'api.deps.dev/': { status: 503 } } });
  t.after(w.clean);
  assert.match((await w.scout('search', '--need', 'x', '--query', 'jwt')).text, /Sources that failed:\nMaven Central: .*503/);
  const p = php(t, [{ name: 'a/b', downloads: 5 }], { 'repo.packagist.org/': { status: 500 } });
  assert.match((await p.scout('search', '--need', 'x', '--query', 'pdf')).text, /Packagist \(licence, release\): answered 500/);
});

test('the PyPI fallback is reported as a failure of the full search', async (t) => {
  const w = world({ files: { 'pyproject.toml': '' }, responses: { 'sql-clickhouse.clickhouse.com/': { status: 500 }, 'hugovk.dev/top-pypi-packages/': { rows: [{ download_count: 5, project: 'pdf' }] } } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(text, /PyPI: .*500.*names only/);
  assert.match(text, /package pdf /);
});

test('a plugin found in two places, or found again with --add, is shown once', async (t) => {
  const w = world({ responses: {
    'raw.githubusercontent.com/anthropics/claude-plugins-official/HEAD/.claude-plugin/marketplace.json': { plugins: [{ name: 'rev', description: 'Review', source: { source: 'url', url: 'https://github.com/o/rev.git' } }] },
    [GH]: github({}, [{ full_name: 'o/rev' }, { full_name: 'o/other' }]),
  } });
  t.after(w.clean);
  const s = await w.scout('search', '--need', 'x', '--query', 'review', '--kinds', 'plugin');
  assert.equal([...s.text.matchAll(/^\[\d+\]/gm)].length, 2);
  assert.match(s.text, /plugin rev /);
  assert.match((await w.scout('search', '--add', s.run, '--query', 'review', '--kinds', 'plugin')).text, /Nothing new/);
});

test('settings are read however people format the row', async (t) => {
  const w = php(t, [{ name: 'a/b', downloads: 5 }]);
  await w.scout('profile');
  w.write('stack-scout.md', w.read('stack-scout.md').replace('| Minimum fit | 2 |', '  | **minimum fit** | `4` |').replace('| Packagist | packages (php) | yes |', '| PACKAGIST | packages (php) | **No** |'));
  assert.match((await w.scout('profile')).text, /minimum fit 4/);
  await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(w.asked('packagist.org'), false);
});

test('--fit needs a whole number and a reason, once per candidate', async (t) => {
  const w = php(t, [{ name: 'a/b', downloads: 5 }]);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match((await w.scout('report', '--run', s.run, '--fit', '1=5')).text, /Error: .*reason/);
  assert.match((await w.scout('report', '--run', s.run, '--fit', '1=4.5 foo')).text, /Error: /);
  assert.match((await w.scout('report', '--run', s.run, '--fit', '1=4 A', '--fit', '1=5 B')).text, /Error: .*twice/);
});

test('the same row twice in --install is one choice, and a decision can be changed', async (t) => {
  const w = php(t, [{ name: 'a/b', downloads: 5 }]);
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  await w.scout('report', '--run', s.run, '--fit', '1=5 A');
  assert.equal((await w.scout('decide', '--run', s.run, '--install', '1,1')).text.match(/composer require/g).length, 1);
  assert.equal((await w.scout('decide', '--run', s.run, '--none', '--note', 'We write it ourselves')).code, 0);
  const file = w.read('stack-scout.md');
  assert.match(file, /Decision: install nothing .*We write it ourselves/);
  assert.equal(file.match(/^Decision:/gm).length, 1);
});

test('a search that led nowhere can be recorded too', async (t) => {
  const w = php(t, []);
  const s = await w.scout('search', '--need', 'Print on clay', '--query', 'clay printer');
  assert.equal((await w.scout('decide', '--run', s.run, '--none', '--note', 'Nothing suitable')).code, 0);
  assert.match(w.read('stack-scout.md'), /### 2026-12-12: Print on clay\n\nSearched Packagist[\s\S]*Decision: install nothing .*Nothing suitable/);
});

test('the table says which language version a package needs', async (t) => {
  const w = php(t, [{ name: 'a/b', downloads: 5 }], p2('a/b', 'MIT'));
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match((await w.scout('report', '--run', s.run, '--fit', '1=5 Good')).text, /Good\. Needs php \^8\.2 \|/);
});
