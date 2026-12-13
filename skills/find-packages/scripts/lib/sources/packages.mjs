// Package registries. Each source turns its own answer into candidates.
import { listed } from './curated.mjs';
import { githubName } from '../text.mjs';

const q = encodeURIComponent;

/** Registries whose search leaves out licence, date or repository get them from deps.dev (data: CC BY 4.0). */
const depsDev = (system) => async (http, { name, version }) => {
  const v = await http.json(`https://api.deps.dev/v3/systems/${system}/packages/${q(name)}/versions/${q(version)}`);
  return {
    licence: (v.licenses || []).filter((l) => l !== 'non-standard').join(' AND '), updated: v.publishedAt, deprecated: v.isDeprecated,
    repo: v.links?.find((l) => l.label === 'SOURCE_REPO')?.url,
  };
};

export const packagist = {
  id: 'packagist', name: 'Packagist', site: 'https://packagist.org', kinds: ['package'], ecosystem: 'php',
  osv: 'Packagist', signal: { unit: 'downloads', strong: 10e6 },
  async details(http, { name }) {
    const [latest] = (await http.json(`https://repo.packagist.org/p2/${name}.json`)).packages[name];
    return { version: latest.version, licence: [latest.license].flat().join(' OR '), updated: latest.time, requires: latest.require, deprecated: Boolean(latest.abandoned), brings: Object.keys(latest.require || {}).filter((n) => n.includes('/')) };
  },
  async search(http, query) {
    const { results } = await http.json(`https://packagist.org/search.json?q=${q(query)}&per_page=20`);
    return results.map((r) => ({
      name: r.name, url: r.url, repo: r.repository, description: r.description,
      popularity: r.downloads, deprecated: Boolean(r.abandoned), install: `composer require ${r.name}`,
    }));
  },
};

export const npm = {
  id: 'npm', name: 'npm', site: 'https://www.npmjs.com', kinds: ['package'], ecosystem: 'node',
  osv: 'npm', signal: { unit: 'downloads a week', strong: 1e6 },
  async details(http, { name, popularity }) {
    const [p, week] = await Promise.all([
      http.json(`https://registry.npmjs.org/${name}/latest`),
      popularity === undefined ? http.json(`https://api.npmjs.org/downloads/point/last-week/${name}`).catch(() => ({})) : {},
    ]);
    return { version: p.version, popularity: week.downloads, licence: typeof p.license === 'string' ? p.license : undefined, requires: { ...p.engines, ...p.peerDependencies }, deprecated: Boolean(p.deprecated), brings: Object.keys(p.dependencies || {}) };
  },
  async search(http, query) {
    const { objects } = await http.json(`https://registry.npmjs.org/-/v1/search?text=${q(query)}&size=60`);
    return objects.map(({ package: p, downloads, dependents }) => ({
      name: p.name, url: p.links?.npm || `https://www.npmjs.com/package/${p.name}`, repo: p.links?.repository, description: p.description,
      licence: p.license, version: p.version, updated: p.date, popularity: downloads?.weekly, dependents: Number(dependents) || 0, install: `npm install ${p.name}`,
    }));
  },
};

export const nuget = {
  id: 'nuget', name: 'NuGet', site: 'https://www.nuget.org', kinds: ['package'], ecosystem: 'dotnet',
  osv: 'NuGet', signal: { unit: 'downloads', strong: 50e6 }, details: depsDev('nuget'),
  async search(http, query) {
    const { data } = await http.json(`https://azuresearch-usnc.nuget.org/query?q=${q(query)}&take=20`);
    return data.map((p) => ({
      name: p.id, url: `https://www.nuget.org/packages/${p.id}`, repo: p.projectUrl, description: p.description, version: p.version,
      popularity: p.totalDownloads, verified: p.verified === true, publisher: [p.owners].flat()[0], install: `dotnet add package ${p.id}`,
    }));
  },
};

export const rubygems = {
  id: 'rubygems', name: 'RubyGems', site: 'https://rubygems.org', kinds: ['package'], ecosystem: 'ruby',
  osv: 'RubyGems', signal: { unit: 'downloads', strong: 50e6 }, details: depsDev('rubygems'),
  async search(http, query) {
    const gems = await http.json(`https://rubygems.org/api/v1/search.json?query=${q(query)}`);
    return gems.map((g) => ({
      name: g.name, url: g.project_uri, repo: g.source_code_uri || g.homepage_uri, description: g.info, version: g.version,
      licence: (g.licenses || []).join(' OR ') || undefined, popularity: g.downloads, install: `bundle add ${g.name}`,
    }));
  },
};

export const go = {
  id: 'go', name: 'pkg.go.dev', site: 'https://pkg.go.dev', kinds: ['package'], ecosystem: 'go',
  osv: 'Go', signal: { unit: 'importers', strong: 5000 },
  // deps.dev files Go packages under their module.
  details: (http, c) => depsDev('go')(http, { name: c.module, version: c.version }),
  async search(http, query) {
    const { items } = await http.json(`https://pkg.go.dev/v1/search?q=${q(query)}&limit=20`);
    return (items || []).map((p) => ({
      name: p.packagePath, module: p.modulePath, url: `https://pkg.go.dev/${p.packagePath}`, repo: /^github\.com\/[^/]+\/[^/]+/.exec(p.modulePath)?.[0],
      description: p.synopsis, version: p.version,
      // -1 means not counted yet.
      popularity: p.importedByCounts?.packages >= 0 ? p.importedByCounts.packages : undefined, install: `go get ${p.packagePath}`,
    }));
  },
};

export const crates = {
  id: 'crates', name: 'crates.io', site: 'https://crates.io', kinds: ['package'], ecosystem: 'rust',
  osv: 'crates.io', signal: { unit: 'downloads in 90 days', strong: 10e6 }, details: depsDev('cargo'),
  async search(http, query) {
    const { crates: found } = await http.json(`https://crates.io/api/v1/crates?q=${q(query)}&per_page=20`);
    return found.map((c) => ({
      name: c.name, url: `https://crates.io/crates/${c.name}`, repo: c.repository, description: c.description, version: c.max_stable_version || c.max_version,
      updated: c.updated_at, popularity: c.recent_downloads, install: `cargo add ${c.name}`,
    }));
  },
};

/** Java has no search with popularity, so this takes Java repositories from GitHub and awesome-java and asks deps.dev what each one publishes. */
export const maven = {
  id: 'maven', name: 'Maven Central', site: 'https://central.sonatype.com', kinds: ['package'], ecosystem: 'java',
  osv: 'Maven', details: depsDev('maven'),
  async search(http, query) {
    const [vouched, popular] = await Promise.all([
      listed(http, 'java', query).catch(() => []),
      http.json(`https://api.github.com/search/repositories?q=${q(`${query} language:java archived:false`)}&sort=stars&per_page=20`),
    ]);
    const repos = new Map([...popular.items.map((r) => ({ repo: r.html_url, description: r.description })), ...vouched.slice(0, 10)].map((r) => [githubName(r.repo), r]));
    const failures = [];
    const found = await Promise.all([...repos].map(async ([name, r]) => {
      const { versions = [] } = await http.json(`https://api.deps.dev/v3/projects/${q(`github.com/${name}`)}:packageversions`).catch((e) => { if (e.status !== 404) failures.push(e); return {}; });
      const main = mainArtifact(name.split('/')[1], versions.map((v) => v.versionKey).filter((v) => v.system === 'MAVEN'));
      return main && {
        name: main.name, url: `https://central.sonatype.com/artifact/${main.name.replace(':', '/')}`, repo: r.repo, description: r.description, version: main.version,
        install: `Add to pom.xml or build.gradle: ${main.name}:${main.version}`,
      };
    }));
    if (failures.length && failures.length === repos.size) throw new Error(`deps.dev ${failures[0].message}`);
    return found.filter(Boolean);
  },
};

/** A repository can publish many artifacts. The main one is named like the repository, or else has the most releases. Its newest stable version counts. */
function mainArtifact(repo, keys) {
  const byName = new Map();
  for (const { name, version } of keys) byName.set(name, [...(byName.get(name) || []), version]);
  const newer = (a, b) => b.localeCompare(a, 'en', { numeric: true });
  const artifacts = [...byName].map(([name, versions]) => {
    const stable = versions.filter((v) => !/alpha|beta|rc|snapshot|-m\d|preview/i.test(v));
    return { name, version: (stable.length ? stable : versions).sort(newer)[0], releases: versions.length, named: name.split(':')[1].toLowerCase() === repo.toLowerCase() };
  });
  return artifacts.sort((a, b) => b.named - a.named || (a.named ? newer(a.version, b.version) : b.releases - a.releases) || a.name.length - b.name.length)[0];
}
