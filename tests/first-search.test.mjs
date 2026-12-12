import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm, idOf } from './helpers/world.mjs';

test('a need in a PHP project becomes one ranked table, closest fit first', async (t) => {
  const w = world({
    files: { 'composer.json': { require: { php: '^8.3', 'laravel/framework': '^12.0' } } },
    responses: {
      'packagist.org/search.json': packagist(
        { name: 'dompdf/dompdf', description: 'DOMPDF is a CSS 2.1 compliant HTML to PDF converter', downloads: 190000000, favers: 11200 },
        { name: 'barryvdh/laravel-dompdf', description: 'A DOMPDF Wrapper for Laravel', downloads: 98000000, favers: 7300 },
      ),
    },
  });
  t.after(w.clean);

  const found = await w.scout('search', '--need', 'email a PDF invoice', '--query', 'pdf invoice');
  assert.equal(found.code, 0);
  assert.match(found.text, /barryvdh\/laravel-dompdf/);

  const report = await w.scout('report', '--run', found.run,
    '--fit', `${idOf(found.text, 'dompdf/dompdf')}=3 Plain PHP, needs wiring into Laravel`,
    '--fit', `${idOf(found.text, 'barryvdh/laravel-dompdf')}=5 Made for Laravel`);
  assert.equal(report.code, 0);
  const rows = w.rows(report.text);
  assert.equal(rows.length, 2);
  assert.match(rows[0].join(' '), /barryvdh\/laravel-dompdf.*98M downloads.*Made for Laravel/);
  assert.match(rows[1].join(' '), /dompdf\/dompdf.*190M downloads/);
  assert.match(report.text, /composer require barryvdh\/laravel-dompdf/);
});

const PHP = { 'composer.json': { require: { php: '^8.3' } } };
const NODE = { 'package.json': { dependencies: { express: '^5.0.0' } } };

test('the project decides which registry is asked', async (t) => {
  const responses = { 'registry.npmjs.org/-/v1/search': npm({ name: 'pdfkit', weekly: 900000 }), 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf' }) };
  const node = world({ files: NODE, responses });
  const php = world({ files: PHP, responses });
  t.after(() => { node.clean(); php.clean(); });

  const inNode = await node.scout('search', '--need', 'make a PDF', '--query', 'pdf');
  assert.match(inNode.text, /pdfkit \| 900K downloads a week/);
  assert.equal(node.asked('packagist.org'), false);

  await php.scout('search', '--need', 'make a PDF', '--query', 'pdf');
  assert.equal(php.asked('npmjs.org'), false);
});

test('a project with two ecosystems searches both, and --ecosystems narrows it', async (t) => {
  const w = world({ files: { ...PHP, ...NODE }, responses: { 'registry.npmjs.org/-/v1/search': npm({ name: 'pdfkit', weekly: 9 }), 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 5 }) } });
  t.after(w.clean);
  const both = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(both.text, /pdfkit/);
  assert.match(both.text, /dompdf/);
  const one = await w.scout('search', '--need', 'x', '--query', 'pdf', '--ecosystems', 'php');
  assert.doesNotMatch(one.text, /pdfkit/);
});

test('a source that fails is named and the search goes on', async (t) => {
  const w = world({ files: { ...PHP, ...NODE }, responses: { 'registry.npmjs.org/-/v1/search': { status: 503 }, 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 5 }) } });
  t.after(w.clean);
  const found = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(found.code, 0);
  assert.match(found.text, /dompdf/);
  assert.match(found.text, /npm: answered 503/);
});

test('fit below 2 is left out and the table never has more than 10 rows', async (t) => {
  const many = Array.from({ length: 14 }, (_, i) => ({ name: `acme/pdf-${i}`, downloads: 1000 * (i + 1) }));
  const w = world({ files: PHP, responses: { 'packagist.org/search.json': packagist(...many, { name: 'acme/unrelated', downloads: 900000000 }) } });
  t.after(w.clean);
  const found = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const fits = many.map((m) => ['--fit', `${idOf(found.text, m.name)}=4 Good`]).flat();
  const report = await w.scout('report', '--run', found.run, ...fits, '--fit', `${idOf(found.text, 'acme/unrelated')}=1 Off topic`);
  assert.equal(w.rows(report.text).length, 10);
  assert.doesNotMatch(report.text, /unrelated/);
});

for (const [name, argv, says] of [
  ['no command', [], /Usage/],
  ['an unknown command', ['explode'], /Unknown command "explode"/],
  ['a search without a query', ['search', '--need', 'x'], /--query/],
  ['a report without a stored run', ['report', '--run', 'nope', '--fit', '1=4 ok'], /Run `search` again/],
  ['an unknown option', ['search', '--wat'], /--wat/],
]) {
  test(`${name} explains itself instead of crashing`, async (t) => {
    const w = world({ files: PHP });
    t.after(w.clean);
    const r = await w.scout(...argv);
    assert.equal(r.code, argv.length ? 1 : 0);
    assert.match(r.text, says);
  });
}

test('a fit for a candidate that does not exist is refused', async (t) => {
  const w = world({ files: PHP, responses: { 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 5 }) } });
  t.after(w.clean);
  const found = await w.scout('search', '--need', 'x', '--query', 'pdf');
  for (const bad of ['99=5 Invented', '1=9 Too high', 'dompdf good']) {
    const r = await w.scout('report', '--run', found.run, '--fit', bad);
    assert.equal(r.code, 1);
    assert.match(r.text, /--fit/);
  }
});
