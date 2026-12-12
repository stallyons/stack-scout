import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, npm, github } from './helpers/world.mjs';

const AWESOME_PHP = 'raw.githubusercontent.com/ziadoz/awesome-php/';
const list = '# Awesome PHP\n\n- [PDF](#pdf)\n\n### PDF\n*Libraries for PDF files.*\n\n* [Dompdf](https://github.com/dompdf/dompdf) - Converts HTML.\n* [Snappy](https://github.com/KnpLabs/snappy) - A wrapper.\n\n### Mail\n\n* [Symfony Mailer](https://github.com/symfony/mailer) - Sends mail.\n';
const GH = 'api.github.com/search/repositories';
const listed = (text) => text.split('\n').filter((l) => /^\[\d+\]/.test(l));

function setup(t, responses, files = { 'composer.json': {} }) {
  const w = world({ files, responses });
  t.after(w.clean);
  return w;
}

test('a package on the list for its language says so, and the entry is not shown twice', async (t) => {
  const w = setup(t, { [AWESOME_PHP]: list, 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 9, repository: 'https://github.com/dompdf/dompdf' }) });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.equal(listed(text).length, 1);
  assert.match(text, /package dompdf\/dompdf .*listed in awesome-php/);
});

test('with --kinds repo the other entries of the section are candidates themselves', async (t) => {
  const w = setup(t, { [AWESOME_PHP]: list, [GH]: github({ 'KnpLabs/snappy': {}, 'dompdf/dompdf': {} }), 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 9, repository: 'https://github.com/dompdf/dompdf' }) });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo');
  assert.equal(listed(text).length, 2);
  assert.match(text, /repo KnpLabs\/snappy \| 7\.3K stars .*listed in awesome-php/);
  assert.doesNotMatch(text, /mailer/i);
});

test('being on a curated list helps the score', async (t) => {
  const w = setup(t, { [AWESOME_PHP]: list, 'packagist.org/search.json': packagist({ name: 'other/pdf', downloads: 9000, repository: 'https://github.com/other/pdf' }, { name: 'dompdf/dompdf', downloads: 9000, repository: 'https://github.com/dompdf/dompdf' }) });
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const r = await w.scout('report', '--run', s.run, '--fit', '1=4 Same', '--fit', '2=4 Same');
  assert.match(w.rows(r.text)[0].join(' '), /dompdf\/dompdf.*Same\. Listed in awesome-php/);
});

test('a repository that is also a listed package is shown once, as the package', async (t) => {
  const w = setup(t, { [GH]: github({}, [{ full_name: 'DomPDF/dompdf' }, { full_name: 'acme/app' }]), 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 9, repository: 'https://github.com/dompdf/dompdf.git' }) });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo');
  assert.deepEqual(listed(text).map((l) => l.split(' ').slice(1, 3).join(' ')), ['package dompdf/dompdf', 'repo acme/app']);
});

test('the index of awesome lists leads to a list for the topic', async (t) => {
  const w = setup(t, {
    'raw.githubusercontent.com/sindresorhus/awesome/': '## Platforms\n\n- [Laravel](https://github.com/chiraggude/awesome-laravel#readme) - PHP framework.\n- [iOS](https://github.com/vsouza/awesome-ios#readme)\n',
    'raw.githubusercontent.com/chiraggude/awesome-laravel/HEAD/README.md': '## Packages\n- [Invoices](https://github.com/LaravelDaily/laravel-invoices) - PDF invoices.\n- [Auth](https://github.com/x/auth) - Login.\n',
    [GH]: github({ 'LaravelDaily/laravel-invoices': {} }),
  }, {});
  const { text } = await w.scout('search', '--need', 'x', '--query', 'laravel pdf', '--kinds', 'repo');
  assert.match(text, /repo LaravelDaily\/laravel-invoices .*listed in awesome-laravel/);
  assert.doesNotMatch(text, /x\/auth/);
});

test('self-hosted software and open-source alternatives are found by what they replace', async (t) => {
  const w = setup(t, {
    'raw.githubusercontent.com/awesome-selfhosted/awesome-selfhosted/': '### Analytics\n\n- [Umami](https://umami.is/) - Privacy-focused alternative to Google Analytics. ([Source Code](https://github.com/umami-software/umami)) `MIT` `Nodejs/Docker`\n- [Closed](https://x.example) - Google Analytics clone. `BUSL-1.1` `PHP`\n',
    'openalternative.co/llms.txt': '## Alternatives\n- [Open Source Google Analytics Alternatives](https://openalternative.co/alternatives/google-analytics)\n\n## Tools\n- [Plausible](https://openalternative.co/plausible): Open Source Alternative to Google Analytics and Mixpanel\n- [Umami](https://openalternative.co/umami): Open Source Alternative to Google Analytics\n',
    'openalternative.co/plausible': '<script>{"downloadUrl":"https://github.com/plausible/analytics"}</script>',
    'openalternative.co/umami': '<script>{"downloadUrl":"https://github.com/umami-software/umami"}</script>',
    [GH]: github({ 'umami-software/umami': {}, 'plausible/analytics': { license: { spdx_id: 'AGPL-3.0' } } }),
  }, {});
  const { text } = await w.scout('search', '--need', 'x', '--query', 'google analytics', '--kinds', 'repo');
  assert.match(text, /repo umami-software\/umami .*listed in awesome-selfhosted, OpenAlternative/);
  assert.match(text, /repo plausible\/analytics .*AGPL-3\.0 \(copyleft\).*listed in OpenAlternative/);
  assert.equal(listed(text).length, 2);
});

test('Best of JS is asked in Node projects', async (t) => {
  const responses = {
    'registry.npmjs.org/-/v1/search': npm(),
    'bestofjs.org/projects.md': '# Projects\n\n1. [jsPDF](/projects/jspdf.md) \u2014 PDF generation for everyone.\n   Stars: 31321; trends: daily -1\n',
    'bestofjs.org/projects/jspdf.md': '# jsPDF\n\nPDF generation.\n\n- Repository: [parallax/jsPDF](https://github.com/parallax/jsPDF)\n- Package: [jspdf](https://www.npmjs.com/package/jspdf)\n',
    [GH]: github({ 'parallax/jsPDF': {} }),
  };
  const w = setup(t, responses, { 'package.json': {} });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo');
  assert.match(text, /repo parallax\/jsPDF .*listed in Best of JS/);
  const php = setup(t, responses);
  await php.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package,repo');
  assert.equal(php.asked('bestofjs.org'), false);
});

test('large lists are downloaded once a day', async (t) => {
  const w = setup(t, { [AWESOME_PHP]: list });
  await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'repo');
  await w.scout('search', '--need', 'x', '--query', 'mail', '--kinds', 'repo');
  assert.equal(w.requests.filter((r) => r.url.includes('awesome-php')).length, 1);
});

test('the list of left-out things stays short', async (t) => {
  const w = setup(t, { 'packagist.org/search.json': packagist(...Array.from({ length: 20 }, (_, i) => ({ name: `old/thing-${i}`, abandoned: true }))) });
  const { text } = await w.scout('search', '--need', 'x', '--query', 'pdf');
  assert.match(text, /thing-7 \(abandoned\) and 12 more/);
});

test('finalists show how many stars they gained in 30 days', async (t) => {
  const w = setup(t, {
    [GH]: github({ 'dompdf/dompdf': { id: 77 } }), 'packagist.org/search.json': packagist({ name: 'dompdf/dompdf', downloads: 9, repository: 'https://github.com/dompdf/dompdf' }),
    'trendrepo.dev/api/repo/77': { id: 77, windows: [{ key: '7d', gained: 3 }, { key: '30d', gained: 45 }] },
  });
  const s = await w.scout('search', '--need', 'x', '--query', 'pdf');
  const r = await w.scout('report', '--run', s.run, '--fit', '1=4 Good');
  assert.match(w.rows(r.text)[0].join(' '), /7\.3K.*\+45 in 30 days/);
});
