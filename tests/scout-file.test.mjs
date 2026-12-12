import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm, idOf } from './helpers/world.mjs';

const FILE = 'stack-scout.md';
const setup = (t, extra = {}) => {
  const w = world({ files: { 'composer.json': {}, ...extra }, responses: {
    'packagist.org/search.json': packagist({ name: 'spatie/laravel-pdf', description: 'PDFs in Laravel', downloads: 11000000 }, { name: 'dompdf/dompdf', description: 'HTML to PDF', downloads: 190000000 }),
    'registry.npmjs.org/-/v1/search': npm({ name: 'pdfkit', weekly: 900000, license: 'GPL-3.0' }, { name: 'pdf-lib', weekly: 800000 }),
  } });
  t.after(w.clean);
  return w;
};
async function searchAndReport(w, need = 'Email a PDF invoice') {
  const s = await w.scout('search', '--need', need, '--query', 'pdf');
  const r = await w.scout('report', '--run', s.run, '--fit', `${idOf(s.text, 'spatie/laravel-pdf')}=5 Mails PDFs`, '--fit', `${idOf(s.text, 'dompdf/dompdf')}=3 Lower level`);
  assert.equal(r.code, 0, r.text);
  return { ...r, run: s.run };
}

test('the first report creates stack-scout.md with filters, sources and the result', async (t) => {
  const w = setup(t);
  const { text } = await searchAndReport(w);
  const md = w.read(FILE);
  assert.match(md, /## Filters[\s\S]*\| Last update within \| 24 months \|[\s\S]*## Sources[\s\S]*\| Packagist \|.*\| yes \|[\s\S]*## Searches/);
  assert.match(md, /### 2026-12-12: Email a PDF invoice/);
  assert.match(md, /spatie\/laravel-pdf[\s\S]*Decision: pending/);
  assert.match(text, /stack-scout\.md/);
});

test('a search alone leaves the project untouched', async (t) => {
  const w = setup(t);
  await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(w.has(FILE), false);
});

test('edited filters are obeyed on the next run', async (t) => {
  const w = setup(t, { 'package.json': {} });
  await searchAndReport(w);
  w.write(FILE, w.read(FILE).replace('| Copyleft licences | show |', '| Copyleft licences | hide |').replace('| Results shown | 10 |', '| Results shown | 1 |'));
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf', '--ecosystems', 'node');
  assert.match(s.text, /pdfkit \(copyleft licence\)/);
  const { text } = await searchAndReport(w, 'Another need');
  assert.equal(w.rows(text).length, 1);
});

test('a source switched off is not asked', async (t) => {
  const w = setup(t, { 'package.json': {} });
  await searchAndReport(w);
  w.write(FILE, w.read(FILE).replace(/(\| npm \|.*)\| yes \|/, '$1| no |'));
  w.requests.length = 0;
  await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(w.asked('npmjs.org'), false);
  assert.ok(w.asked('packagist.org'));
});

test('a filter value that makes no sense is explained, not ignored', async (t) => {
  const w = setup(t);
  await searchAndReport(w);
  w.write(FILE, w.read(FILE).replace('| 24 months |', '| ages |'));
  const r = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(r.code, 1);
  assert.match(r.text, /stack-scout\.md.*"Last update within".*ages.*24 months/s);
});

test('the decision is recorded, with the exact commands for what was chosen', async (t) => {
  const w = setup(t);
  const { run } = await searchAndReport(w);
  const d = await w.scout('decide', '--run', run, '--install', '1', '--note', 'Works with our mailables');
  assert.equal(d.code, 0);
  assert.match(d.text, /composer require spatie\/laravel-pdf/);
  assert.doesNotMatch(d.text, /require dompdf/);
  assert.match(w.read(FILE), /Decision: install spatie\/laravel-pdf \(2026-12-12, search [\w-]+\)\. Works with our mailables/);
  assert.doesNotMatch(w.read(FILE), /Decision: pending/);
});

test('choosing nothing is a decision too', async (t) => {
  const w = setup(t);
  const { run } = await searchAndReport(w);
  const d = await w.scout('decide', '--run', run, '--none');
  assert.equal(d.code, 0);
  assert.match(w.read(FILE), /Decision: install nothing \(2026-12-12, search [\w-]+\)/);
});

test('a decision needs rows that were shown', async (t) => {
  const w = setup(t);
  const { run } = await searchAndReport(w);
  for (const args of [['--install', '7'], [], ['--install', '1', '--none']]) {
    const d = await w.scout('decide', '--run', run, ...args);
    assert.equal(d.code, 1);
    assert.match(d.text, /--install/);
  }
  assert.match(w.read(FILE), /Decision: pending/);
});

test('notes people write in the file survive later searches and decisions', async (t) => {
  const w = setup(t);
  await searchAndReport(w);
  w.write(FILE, `${w.read(FILE).replace('## Searches', '## Searches\n\nTeam note: ask Sara before adding GPL.')}\n\n## House rules\n\nNo alpha versions.\n`);
  const { run } = await searchAndReport(w, 'Second need');
  await w.scout('decide', '--run', run, '--install', '1');
  const md = w.read(FILE);
  assert.match(md, /Team note: ask Sara/);
  assert.match(md, /## House rules\n\nNo alpha versions\./);
  assert.match(md, /Email a PDF invoice[\s\S]*Decision: pending/);
  assert.ok(md.indexOf('Second need') < md.indexOf('Email a PDF invoice'), 'newest search first');
});

test('reporting the same search again replaces its entry', async (t) => {
  const w = setup(t);
  const s = await w.scout('search', '--need', 'Email a PDF invoice', '--query', 'pdf');
  const fit = (n) => ['report', '--run', s.run, '--fit', `${idOf(s.text, 'dompdf/dompdf')}=${n} Reason ${n}`];
  await w.scout(...fit(3));
  await w.scout(...fit(4));
  const md = w.read(FILE);
  assert.equal(md.match(/### 2026/g).length, 1);
  assert.match(md, /Reason 4/);
  assert.doesNotMatch(md, /Reason 3/);
});

test('a new search mentions earlier decisions', async (t) => {
  const w = setup(t);
  const { run } = await searchAndReport(w);
  await w.scout('decide', '--run', run, '--install', '1');
  const s = await w.scout('search', '--need', 'Make PDFs', '--query', 'pdf');
  assert.match(s.text, /Earlier decisions.*\n.*Email a PDF invoice.*install spatie\/laravel-pdf/);
});

test('a file with Windows line endings works and keeps them', async (t) => {
  const w = setup(t);
  await searchAndReport(w);
  w.write(FILE, w.read(FILE).replaceAll('\n', '\r\n').replace('| Results shown | 10 |', '| Results shown | 1 |'));
  const { text } = await searchAndReport(w, 'Second need');
  assert.equal(w.rows(text).length, 1);
  assert.doesNotMatch(w.read(FILE), /[^\r]\n/);
});
