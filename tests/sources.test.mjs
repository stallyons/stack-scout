// One recorded answer per source, trimmed from a real call on 2026-12-12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist } from './helpers/world.mjs';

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

test('a Go project gets modules from pkg.go.dev', async (t) => {
  const { text } = await find(t, {
    files: { 'go.mod': 'module acme.dev/app\n\ngo 1.24\n\nrequire github.com/go-chi/chi/v5 v5.1.0\n' },
    responses: { 'pkg.go.dev/search': `<div class="SearchSnippet" > <h2> <a href="/github.com/jung-kurt/gofpdf/v2" data-test-id="snippet-title"> gofpdf <span class="SearchSnippet-header-path">(github.com/jung-kurt/gofpdf/v2)</span></a></h2>
      <p class="SearchSnippet-synopsis" data-test-id="snippet-synopsis"> Package gofpdf implements a PDF document generator &amp; more. </p>
      <div class="SearchSnippet-infoLabel"><a href="/x?tab=importedby"><span class="go-textSubtle">Imported by </span><strong>1,358</strong></a>
      <strong>v2.17.2</strong> published on <span data-test-id="snippet-published"><strong>Aug 8, 2021</strong></span>
      <span data-test-id="snippet-license"> <a href="/x?tab=licenses" aria-label="Go to Licenses"> MIT </a></span></div></div>` },
    args: ['--query', 'pdf'],
  });
  assert.match(text, /package github\.com\/jung-kurt\/gofpdf\/v2 \| 1\.4K importers .*\| pkg\.go\.dev\n {4}Package gofpdf implements a PDF document generator & more\./);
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
  assert.match(text, /plugin stripe \| unknown .*\| Claude plugin directory/);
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
