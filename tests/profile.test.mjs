import test from 'node:test';
import assert from 'node:assert/strict';
import { world, packagist } from './helpers/world.mjs';

async function profile(t, files) {
  const w = world({ files });
  t.after(w.clean);
  return { w, ...(await w.scout('profile')) };
}

const cases = {
  'package.json': [{ dependencies: { express: '^5.0.0' }, devDependencies: { vitest: '^3' } }, /node: package\.json\n {2}express \^5\.0\.0, vitest \^3/],
  'composer.json': [{ require: { php: '^8.3', 'laravel/framework': '^12.0' } }, /php: composer\.json\n {2}php \^8\.3, laravel\/framework \^12\.0/],
  'pyproject.toml': ['[project]\nname = "app"\ndependencies = [\n  "django>=5.1",\n  "httpx[http2]",\n]\n\n[tool.ruff]\nline-length = 100\n', /python: pyproject\.toml\n {2}django >=5\.1, httpx\n/],
  'requirements.txt': ['# web\nflask==3.1.0\nrequests>=2 ; python_version > "3.9"\n-r other.txt\n', /python: requirements\.txt\n {2}flask ==3\.1\.0, requests >=2\n/],
  'Cargo.toml': ['[package]\nname = "app"\nversion = "0.1.0"\n\n[dependencies]\nserde = "1"\ntokio = { version = "1.40", features = ["full"] }\n\n[profile.release]\nlto = true\n', /rust: Cargo\.toml\n {2}serde 1, tokio 1\.40\n/],
  'pom.xml': ['<project><dependencies><dependency>\n<groupId>org.slf4j</groupId>\n<artifactId>slf4j-api</artifactId>\n<version>2.0.16</version></dependency></dependencies></project>', /java: pom\.xml\n {2}org\.slf4j:slf4j-api 2\.0\.16/],
  'build.gradle': ["dependencies {\n  implementation 'com.google.guava:guava:33.0-jre'\n}\n", /java: build\.gradle\n {2}com\.google\.guava:guava 33\.0-jre/],
  'go.mod': ['module acme.dev/app\n\ngo 1.24\n\nrequire (\n\tgithub.com/go-chi/chi/v5 v5.1.0\n)\n', /go: go\.mod\n {2}github\.com\/go-chi\/chi\/v5 v5\.1\.0/],
  Gemfile: ["source 'https://rubygems.org'\ngem 'rails', '~> 8.0'\ngem 'puma'\n", /ruby: Gemfile\n {2}rails ~> 8\.0, puma\n/],
  'App.csproj': ['<Project><ItemGroup><PackageReference Include="Serilog" Version="4.1.0" /></ItemGroup></Project>', /dotnet: App\.csproj\n {2}Serilog 4\.1\.0/],
};
for (const [file, [content, expected]] of Object.entries(cases)) {
  test(`profile reads ${file}`, async (t) => {
    const { code, text, w } = await profile(t, { [file]: content });
    assert.equal(code, 0);
    assert.match(`${text}\n`, expected);
    assert.equal(w.requests.length, 0);
  });
}

test('profile shows the filters and earlier decisions, so the same thing is not searched twice', async (t) => {
  const w = world({ files: { 'composer.json': {} }, responses: { 'packagist.org/search.json': packagist({ name: 'a/pdf', downloads: 5 }) } });
  t.after(w.clean);
  const s = await w.scout('search', '--need', 'Make PDF invoices', '--query', 'pdf');
  await w.scout('report', '--run', s.run, '--fit', '1=5 Good');
  await w.scout('decide', '--run', s.run, '--install', '1');
  const { text } = await w.scout('profile');
  assert.match(text, /Filters: .*results shown 10.*last update within 24 months/i);
  assert.match(text, /Make PDF invoices -> install a\/pdf/);
});

test('a folder without project files says so, and a broken manifest does not stop the profile', async (t) => {
  assert.match((await profile(t, {})).text, /No project files found/);
  assert.match((await profile(t, { 'package.json': '{ oops' })).text, /node: package\.json/);
});

test('sources lists every source, what it finds and whether it is on', async (t) => {
  const { w } = await profile(t, {});
  const { text } = await w.scout('sources');
  for (const name of ['npm', 'Packagist', 'PyPI', 'pkg.go.dev', 'NuGet', 'Maven Central', 'RubyGems', 'crates.io', 'GitHub', 'Docker Hub', 'skills.sh', 'MCP Registry', 'OpenAlternative', 'Best of JS', 'awesome-selfhosted']) assert.ok(text.includes(`| ${name} |`), name);
  assert.match(text, /\| Best of JS \| repositories \(node\) \| yes \|/);
});

test('profile creates stack-scout.md, so that limits can be set before the first search', async (t) => {
  const { w, text } = await profile(t, { 'composer.json': {} });
  assert.match(text, /Created stack-scout\.md/);
  w.write('stack-scout.md', w.read('stack-scout.md').replace('| Copyleft licences | show |', '| Copyleft licences | hide |'));
  const again = await w.scout('profile');
  assert.match(again.text, /copyleft licences hide/);
  assert.doesNotMatch(again.text, /Created/);
});
