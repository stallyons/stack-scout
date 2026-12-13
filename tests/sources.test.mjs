// One recorded answer per source, trimmed from a real call on 2026-12-12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist, github } from './helpers/world.mjs';

async function find(t, { files = {}, responses, args }) {
  const w = world({ files, responses });
  t.after(w.clean);
  const found = await w.scout('search', '--need', 'x', ...args);
  assert.equal(found.code, 0, found.text);
  return { w, ...found };
}

test('a .NET project gets NuGet packages', async (t) => {
  const { text } = await find(t, {
    files: { 'src/App/App.csproj': '<Project><ItemGroup><PackageReference Include="Serilog" Version="4.0.0" /></ItemGroup></Project>' },
    responses: { 'azuresearch-usnc.nuget.org/query': { data: [{ id: 'PDFsharp', version: '6.5.0', description: 'Open Source library for PDF documents\nusing .NET', projectUrl: 'https://docs.pdfsharp.net/', owners: ['PDFsharp-Team'], totalDownloads: 88630628, verified: false }] } },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package PDFsharp \| 89M downloads .*\| NuGet\n {4}Open Source library for PDF documents using \.NET/);
});

test('a Ruby project gets gems', async (t) => {
  const { text } = await find(t, {
    files: { Gemfile: "source 'https://rubygems.org'\ngem 'rails', '~> 8.0'\n" },
    responses: { 'rubygems.org/api/v1/search.json': [{ name: 'pdf-reader', info: 'A PDF parser', version: '2.16.0', licenses: ['MIT'], downloads: 121774601, source_code_uri: 'https://github.com/yob/pdf-reader/tree/v2.16.0', project_uri: 'https://rubygems.org/gems/pdf-reader' }] },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package pdf-reader \| 122M downloads .*\| RubyGems/);
});

test('a Go package whose importers are not counted yet shows no popularity', async (t) => {
  const { text } = await find(t, {
    files: { 'go.mod': 'module acme.dev/app\n\ngo 1.24\n' },
    responses: { 'pkg.go.dev/v1/search': { items: [{ packagePath: 'github.com/acme/pdf', modulePath: 'github.com/acme/pdf', version: 'v1.0.0', synopsis: 'PDF', importedByCounts: { packages: -1, modules: -1 } }] } },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package github\.com\/acme\/pdf/);
  assert.doesNotMatch(text, /importers/);
});

test('a Go project gets modules from pkg.go.dev', async (t) => {
  const { text } = await find(t, {
    files: { 'go.mod': 'module acme.dev/app\n\ngo 1.24\n\nrequire github.com/go-chi/chi/v5 v5.1.0\n' },
    responses: { 'pkg.go.dev/v1/search': { items: [{ packagePath: 'github.com/jung-kurt/gofpdf', modulePath: 'github.com/jung-kurt/gofpdf', version: 'v1.16.2', synopsis: 'Package gofpdf implements a PDF document generator', importedByCounts: { packages: 1130, modules: 961 } }] } },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package github\.com\/jung-kurt\/gofpdf \| 1\.1K importers .*\| pkg\.go\.dev\n {4}Package gofpdf implements/);
});

test('a Rust project gets crates', async (t) => {
  const { text } = await find(t, {
    files: { 'Cargo.toml': '[package]\nname = "app"\n\n[dependencies]\nserde = "1"\ntokio = { version = "1.40", features = ["full"] }\n' },
    responses: { 'crates.io/api/v1/crates': { crates: [{ name: 'pdf', updated_at: '2026-03-02T14:14:57Z', downloads: 688168, recent_downloads: 84397, max_stable_version: '0.10.0', description: 'PDF reader', repository: 'https://github.com/pdf-rs/pdf' }] } },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package pdf \| 84K downloads in 90 days .*\| crates\.io/);
});

const PYPI = 'sql-clickhouse.clickhouse.com/';
const PY = { 'pyproject.toml': '[project]\nname = "app"\nrequires-python = ">=3.12"\ndependencies = ["django>=5.1", "httpx"]\n' };
test('a Python project is searched by every word, with facts from PyPI', async (t) => {
  const { text, w } = await find(t, {
    files: PY,
    responses: {
      [PYPI]: { data: [{ package: 'invoice2data', summary: 'Extract data from pdf invoice', downloads_30d: '54300' }], statistics: { rows_read: 28321606 } },
      'pypi.org/pypi/invoice2data/json': { info: { version: '1.0.0', license: null, license_expression: null, classifiers: ['License :: OSI Approved :: GNU Lesser General Public License v3 (LGPLv3)'], requires_python: '>=3.10', project_urls: { Code: 'https://github.com/invoice-x/invoice2data' } }, urls: [{ upload_time_iso_8601: '2026-10-01T00:00:00Z' }] },
    },
    args: ['--query', 'pdf invoice'],
  });
  assert.match(text, /package invoice2data \| 54K downloads a month \| LGPL-3\.0 \(copyleft\) \| updated 2026-10 .*needs python >=3\.10/);
  const asked = new URL(w.requests.find((r) => r.url.includes('clickhouse')).url);
  assert.deepEqual([asked.searchParams.get('param_w0'), asked.searchParams.get('param_w1')], ['pdf', 'invoice']);
});

for (const [why, answer] of [['is down', { status: 500 }], ['gives a partial answer', { data: [{ package: 'odd-one', summary: '', downloads_30d: '1' }], statistics: { rows_read: 999999999 } }]]) {
  test(`when the Python search ${why}, names from the top packages are used`, async (t) => {
    const { text } = await find(t, {
      files: { 'requirements.txt': 'django==5.1\n# a comment\n' },
      responses: { [PYPI]: answer, 'hugovk.dev/top-pypi-packages/': { rows: [{ download_count: 900, project: 'boto3' }, { download_count: 800000, project: 'pdf-tools' }] } },
      args: ['--query', 'pdf'],
    });
    assert.match(text, /package pdf-tools \| 800K downloads a month/);
    assert.doesNotMatch(text, /boto3|odd-one/);
  });
}

test('a Java project gets Maven coordinates for repositories found on GitHub', async (t) => {
  const version = (system, name, v) => ({ versionKey: { system, name, version: v } });
  const { text } = await find(t, {
    files: { 'pom.xml': '<project><dependencies><dependency><groupId>org.slf4j</groupId><artifactId>slf4j-api</artifactId></dependency></dependencies></project>' },
    responses: {
      'api.github.com/search/repositories': github({}, [{ full_name: 'auth0/java-jwt', stargazers_count: 6000 }, { full_name: 'some/tutorial' }]),
      'api.deps.dev/v3/projects/github.com/auth0/java-jwt:packageversions': { versions: [version('GO', 'github.com/auth0/java-jwt', 'v0.0.0-2021'), version('MAVEN', 'com.auth0:java-jwt', '4.6.2'), version('MAVEN', 'com.auth0:java-jwt', '4.10.0'), version('MAVEN', 'com.auth0:java-jwt', '5.0.0-beta1')] },
      'api.deps.dev/v3/projects/github.com/some/tutorial:packageversions': { versions: [] },
    },
    args: ['--query', 'jwt'],
  });
  assert.match(text, /package com\.auth0:java-jwt \| 6K stars/);
  assert.doesNotMatch(text, /tutorial/);
});

test('--kinds repo searches GitHub', async (t) => {
  const { text, w } = await find(t, {
    responses: { 'api.github.com/search/repositories': { items: [{ full_name: 'invoice-x/invoice2data', html_url: 'https://github.com/invoice-x/invoice2data', description: 'Extract structured data from PDF invoices', stargazers_count: 2105, license: { spdx_id: 'MIT' }, pushed_at: '2026-11-20T00:00:00Z', archived: false, owner: { login: 'invoice-x', type: 'Organization' } }] } },
    args: ['--query', 'pdf invoice', '--kinds', 'repo'],
  });
  assert.match(text, /repo invoice-x\/invoice2data \| 2\.1K stars .*\| GitHub/);
  assert.equal(w.requests[0].headers.authorization, undefined);
});

test('a GitHub token is sent to api.github.com and nowhere else', async (t) => {
  const w = world({ files: { 'composer.json': {} }, vars: { GITHUB_TOKEN: 'test-token' }, responses: { 'api.github.com/search/repositories': { items: [] }, 'packagist.org/search.json': packagist() } });
  t.after(w.clean);
  await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'repo,package');
  for (const r of w.requests) assert.equal(r.headers.authorization, r.url.startsWith('https://api.github.com/') ? 'Bearer test-token' : undefined, r.url);
  assert.ok(w.asked('packagist.org') && w.asked('api.github.com'));
});

test('--kinds image searches Docker Hub and marks official images', async (t) => {
  const { text } = await find(t, {
    responses: { 'hub.docker.com/v2/search/repositories/': { results: [{ repo_name: 'redis', short_description: 'Redis data platform', star_count: 13642, pull_count: 11920198287, is_official: true }, { repo_name: 'bitnami/redis', short_description: 'Bitnami', star_count: 300, pull_count: 4000000, is_official: false }] } },
    args: ['--query', 'redis', '--kinds', 'image'],
  });
  assert.match(text, /image redis \| 12B pulls .*\| Docker Hub \| official/);
  assert.match(text, /image bitnami\/redis \| 4M pulls .*\| Docker Hub\n/);
});

test('--kinds skill searches skills.sh', async (t) => {
  const { text } = await find(t, {
    responses: { 'skills.sh/api/search': { skills: [{ id: 'anthropics/skills/pdf', source: 'anthropics/skills', skillId: 'pdf', name: 'pdf', installs: 249529 }] } },
    args: ['--query', 'pdf', '--kinds', 'skill'],
  });
  assert.match(text, /skill anthropics\/skills@pdf \| 250K installs .*\| skills\.sh/);
});

test('--kinds plugin searches the Claude plugin directory by words', async (t) => {
  const { text } = await find(t, {
    responses: { 'raw.githubusercontent.com/anthropics/claude-plugins-official/': { plugins: [
      { name: 'figma', description: 'Read Figma designs', source: { source: 'url', url: 'https://github.com/figma/mcp-server-guide.git' }, homepage: 'https://github.com/figma/mcp-server-guide' },
      { name: 'stripe', description: 'Payments and billing', source: './external_plugins/stripe' }] } },
    args: ['--query', 'payment', '--kinds', 'plugin'],
  });
  assert.match(text, /plugin stripe .*\| Claude plugin directory/);
  assert.doesNotMatch(text, /figma/);
});

test('--kinds mcp searches the MCP registry and drops withdrawn servers', async (t) => {
  const official = (status) => ({ 'io.modelcontextprotocol.registry/official': { status, updatedAt: '2026-11-03T11:40:41Z', isLatest: true } });
  const { text } = await find(t, {
    responses: { 'registry.modelcontextprotocol.io/v0/servers': { servers: [
      { server: { name: 'io.github.crystaldba/postgres-mcp', description: 'Postgres tools', version: '0.3.0', repository: { url: 'https://github.com/crystaldba/postgres-mcp', source: 'github' }, packages: [{ registryType: 'pypi', identifier: 'postgres-mcp', version: '0.3.0', transport: { type: 'stdio' } }] }, _meta: official('active') },
      { server: { name: 'io.github.gone/postgres', description: 'Old', version: '1.0.0' }, _meta: official('deleted') }] } },
    args: ['--query', 'postgres', '--kinds', 'mcp'],
  });
  assert.match(text, /mcp io\.github\.crystaldba\/postgres-mcp/);
  assert.doesNotMatch(text, /gone/);
});

test('an empty folder says which ecosystems can be named instead of guessing', async (t) => {
  const w = world();
  t.after(w.clean);
  const r = await w.scout('search', '--need', 'x', '--query', 'pdf', '--kinds', 'package');
  assert.equal(r.code, 1);
  assert.match(r.text, /--ecosystems/);
});

test('plugins show their installs, and plugin repositories on GitHub are found too', async (t) => {
  const { text } = await find(t, {
    responses: {
      'raw.githubusercontent.com/anthropics/claude-plugins-official/HEAD/.claude-plugin/marketplace.json': { plugins: [{ name: 'stripe', description: 'Payments' }] },
      'raw.githubusercontent.com/anthropics/claude-plugins-official/refs/heads/stats/': { plugins: [{ plugin: 'stripe@claude-plugins-official', unique_installs: 48000 }] },
      'api.github.com/search/repositories': (url) => (url.searchParams.get('q').includes('topic:claude-code-plugin') ? github({}, [{ full_name: 'acme/paykit' }]) : github({ 'acme/paykit': {} }))(url),
    },
    args: ['--query', 'payment', '--kinds', 'plugin'],
  });
  assert.match(text, /plugin stripe \| 48K installs/);
  assert.match(text, /plugin acme\/paykit \| 7\.3K stars/);
});

test('MCP servers are found by what they do, although the registry only searches names', async (t) => {
  const server = (name, description) => ({ server: { name, description, version: '1.0.0', repository: { url: `https://github.com/x/${name.split('/')[1]}` } }, _meta: { 'io.modelcontextprotocol.registry/official': { status: 'active', updatedAt: '2026-11-01T00:00:00Z' } } });
  const { text } = await find(t, {
    responses: {
      'registry.modelcontextprotocol.io/v0/servers': (url) => ({ servers: { postgres: [server('io.x/postgres-kit', 'Backup and restore'), server('io.x/postgres-other', 'Queries')] }[url.searchParams.get('search')] || [] }),
      'raw.githubusercontent.com/punkpeye/awesome-mcp-servers/': '# Awesome\n\n### Databases\n\n- [acme/pg-safe](https://github.com/acme/pg-safe) [![score](https://glama.ai/x.svg)](https://glama.ai/x) \u{1F3E0} - Backup for Postgres databases.\n- [acme/mail](https://github.com/acme/mail) - Send mail.\n',
    },
    args: ['--query', 'postgres backup', '--kinds', 'mcp'],
  });
  assert.match(text, /mcp io\.x\/postgres-kit/);
  assert.match(text, /mcp acme\/pg-safe .*listed in awesome-mcp-servers/);
  assert.doesNotMatch(text, /postgres-other|acme\/mail/);
});

test('Java libraries also come from awesome-java, under the artifact named like the project', async (t) => {
  const version = (name, v) => ({ versionKey: { system: 'MAVEN', name, version: v } });
  const { text } = await find(t, {
    files: { 'build.gradle.kts': 'dependencies { implementation("org.slf4j:slf4j-api:2.0.16") }' },
    responses: {
      'raw.githubusercontent.com/akullpp/awesome-java/': '### PDF\n\n- [Async PDF](https://github.com/acme/async-pdf) - Writes files.\n',
      'api.github.com/search/repositories': github({ 'acme/async-pdf': {} }),
      'api.deps.dev/v3/projects/github.com/acme/async-pdf:packageversions': { versions: [version('io.acme:async-pdf-tests', '1.1'), version('io.acme:async-pdf-tests', '1.2'), version('com.old:async-pdf', '1.9.0'), version('io.acme:async-pdf', '3.0.1')] },
    },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package io\.acme:async-pdf \| 7\.3K stars .*listed in awesome-java/);
});

test('when a list has no numbers of its own, stars decide what makes the shortlist', async (t) => {
  const names = Array.from({ length: 12 }, (_, i) => `acme/pg-${i}`);
  const { text } = await find(t, {
    responses: {
      'raw.githubusercontent.com/punkpeye/awesome-mcp-servers/': names.map((n) => `- [${n}](https://github.com/${n}) - Postgres tool.`).join('\n'),
      'api.github.com/search/repositories': github(Object.fromEntries(names.map((n, i) => [n, { stargazers_count: i === 11 ? 9000 : 1 }]))),
    },
    args: ['--query', 'postgres', '--kinds', 'mcp', '--limit', '3'],
  });
  assert.match(text, /\[1\] mcp acme\/pg-11 \| 9K stars/);
  assert.match(text, /\| 1 star \|/);
});
