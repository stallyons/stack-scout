// Package registries. Each source turns its own answer into candidates.
const q = encodeURIComponent;

export const packagist = {
  id: 'packagist', name: 'Packagist', site: 'https://packagist.org', kinds: ['package'], ecosystem: 'php',
  signal: { unit: 'downloads', strong: 10e6 },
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
  signal: { unit: 'downloads a week', strong: 1e6 },
  async search(http, query) {
    const { objects } = await http.json(`https://registry.npmjs.org/-/v1/search?text=${q(query)}&size=20`);
    return objects.map(({ package: p, downloads }) => ({
      name: p.name, url: p.links?.npm || `https://www.npmjs.com/package/${p.name}`, repo: p.links?.repository, description: p.description,
      licence: p.license, version: p.version, updated: p.date, popularity: downloads?.weekly, install: `npm install ${p.name}`,
    }));
  },
};

export const nuget = {
  id: 'nuget', name: 'NuGet', site: 'https://www.nuget.org', kinds: ['package'], ecosystem: 'dotnet',
  signal: { unit: 'downloads', strong: 50e6 },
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
  signal: { unit: 'downloads', strong: 50e6 },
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
  signal: { unit: 'importers', strong: 5000 },
  // There is no JSON search, so this reads the search page. Importers are packages that use the module.
  async search(http, query) {
    const html = await http.text(`https://pkg.go.dev/search?m=package&q=${q(query)}`);
    return html.split(/<div class="SearchSnippet"\s*>/).slice(1).map((block) => {
      const pick = (re) => re.exec(block)?.[1]?.trim();
      const name = pick(/SearchSnippet-header-path">\(([^)]+)\)/);
      return {
        name, url: `https://pkg.go.dev/${name}`, repo: /^github\.com\/[^/]+\/[^/]+/.exec(name || '')?.[0],
        description: pick(/data-test-id="snippet-synopsis">([\s\S]*?)<\/p>/), version: pick(/<strong>(v[^<]+)<\/strong>/),
        licence: pick(/Go to Licenses">\s*([\s\S]*?)\s*<\/a>/), popularity: Number(pick(/Imported by <\/span><strong>([\d,]+)/)?.replaceAll(',', '')),
        install: `go get ${name}`,
      };
    }).filter((c) => c.name);
  },
};
