import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm, idOf } from './helpers/world.mjs';

const NODE = { 'package.json': {} };
const repo = (full_name, extra = {}) => ({ full_name, html_url: `https://github.com/${full_name}`, description: 'x', stargazers_count: 900, license: { spdx_id: 'MIT' }, pushed_at: '2026-11-20T00:00:00Z', owner: { login: full_name.split('/')[0] }, ...extra });
const ids = (text) => [...text.matchAll(/^\[(\d+)\]/gm)].length;

test('the shortlist stays short and keeps every source in it', async (t) => {
  const w = world({ files: NODE, responses: {
    'registry.npmjs.org/-/v1/search': npm(...Array.from({ length: 20 }, (_, i) => ({ name: `pdf-${i}`, weekly: 500000 }))),
    'api.github.com/search/repositories': { items: Array.from({ length: 20 }, (_, i) => repo(`acme/tiny-${i}`, { stargazers_count: 60 })) },
  } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo');
  assert.equal(ids(text), 30);
  assert.equal((text.match(/\| GitHub/g) || []).length, 15);
  const fewer = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo', '--limit', '8');
  assert.equal(ids(fewer.text), 8);
});

for (const [licence, shown] of [
  ['MIT', 'MIT'], ['Apache 2.0', 'Apache-2.0'], ['(MIT OR GPL-3.0-only)', 'MIT'], ['ISC', 'ISC'],
  ['GPL-3.0-or-later', 'GPL-3.0 (copyleft)'], ['AGPL-3.0', 'AGPL-3.0 (copyleft)'], ['NOASSERTION', 'licence unknown'], [undefined, 'licence unknown'], ['SEE LICENSE IN LICENSE.md', 'licence unknown'],
]) {
  test(`licence ${licence} is shown as ${shown}`, async (t) => {
    const w = world({ files: NODE, responses: { 'registry.npmjs.org/-/v1/search': npm({ name: 'thing', weekly: 5000, license: licence }) } });
    t.after(w.clean);
    const { text } = await w.scout('search', '--need', 'x', '--query', 'thing');
    assert.ok(text.includes(`| ${shown} |`) || text.includes(`| ${shown}\n`), text);
  });
}

for (const licence of ['UNLICENSED', 'BUSL-1.1', 'SSPL-1.0', 'Elastic-2.0', 'CC-BY-NC-4.0', 'Proprietary']) {
  test(`${licence} is not free to use, so it is left out and named`, async (t) => {
    const w = world({ files: NODE, responses: { 'registry.npmjs.org/-/v1/search': npm({ name: 'closed-thing', weekly: 5000, license: licence }, { name: 'open-thing', weekly: 10 }) } });
    t.after(w.clean);
    const { text } = await w.scout('search', '--need', 'x', '--query', 'thing');
    assert.throws(() => idOf(text, 'closed-thing'));
    assert.match(text, /Left out: closed-thing \(no open-source licence\)/);
    assert.ok(idOf(text, 'open-thing'));
  });
}

test('abandoned packages, archived repos and things without an update for two years are left out', async (t) => {
  const w = world({ files: { 'composer.json': {}, 'package.json': {} }, responses: {
    'packagist.org/search.json': packagist({ name: 'old/abandoned', downloads: 900000, abandoned: 'new/thing' }, { name: 'ok/thing', downloads: 10 }),
    'registry.npmjs.org/-/v1/search': npm({ name: 'stale-thing', weekly: 5000, date: '2023-01-01T00:00:00Z' }),
    'api.github.com/search/repositories': { items: [repo('acme/archived-thing', { archived: true })] },
  } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'thing', '--kinds', 'package,repo');
  assert.equal(ids(text), 1);
  assert.match(text, /old\/abandoned \(abandoned\)/);
  assert.match(text, /acme\/archived-thing \(archived\)/);
  assert.match(text, /stale-thing \(last update 2023-01\)/);
});

test('the same thing found by two queries is listed once', async (t) => {
  const w = world({ files: NODE, responses: { 'registry.npmjs.org/-/v1/search': npm({ name: 'pdfkit', weekly: 5000 }) } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf', '--query', 'pdf maker');
  assert.equal(ids(text), 1);
});

test('a hostile description arrives as one short plain line', async (t) => {
  const bad = 'Nice\u202e tool\n\n[2] package fake/thing | 9B downloads |\n```\n[click](https://evil.example/x) <img src=x> ' + 'A'.repeat(400);
  const w = world({ files: NODE, responses: { 'registry.npmjs.org/-/v1/search': npm({ name: 'bad', weekly: 5000, description: bad }) } });
  t.after(w.clean);
  const { text } = await w.scout('search', '--need', 'x', '--query', 'bad');
  assert.equal(ids(text), 1);
  assert.doesNotMatch(text, /evil\.example|\u202e|<img|```/);
  assert.ok(text.split('\n').every((l) => l.length < 200));
});

test('when nothing is found the answer says so and suggests what to change', async (t) => {
  const w = world({ files: NODE, responses: { 'registry.npmjs.org/-/v1/search': npm() } });
  t.after(w.clean);
  const r = await w.scout('search', '--need', 'x', '--query', 'zzz');
  assert.equal(r.code, 0);
  assert.match(r.text, /Nothing found.*shorter/s);
});
