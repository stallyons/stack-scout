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
