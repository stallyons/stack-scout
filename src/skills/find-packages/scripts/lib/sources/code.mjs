// Whole projects: repositories and container images.
const q = encodeURIComponent;

export const STRONG_STARS = 20000;

/** Search GitHub repositories; `rules` narrows the search with GitHub's own words, such as "topic:x". */
export async function repositories(http, query, rules = '') {
  const { items } = await http.json(`https://api.github.com/search/repositories?q=${q(`${query} ${rules}archived:false`)}&per_page=20`);
  return items.map((r) => ({
    name: r.full_name, url: r.html_url, repo: r.html_url, description: r.description, licence: r.license?.spdx_id, updated: r.pushed_at,
    popularity: r.stargazers_count, stars: r.stargazers_count, archived: r.archived, publisher: r.owner?.login, install: `git clone ${r.html_url}.git`,
  }));
}

export const github = {
  id: 'github', name: 'GitHub', site: 'https://github.com', kinds: ['repo'],
  signal: { unit: 'stars', strong: STRONG_STARS },
  search: (http, query) => repositories(http, query),
};

export const docker = {
  id: 'docker', name: 'Docker Hub', site: 'https://hub.docker.com', kinds: ['image'],
  signal: { unit: 'pulls', strong: 100e6 },
  async details(http, { name, verified }) {
    const [space, image] = name.includes('/') ? name.split('/') : ['library', name];
    const [about, owner] = await Promise.all([http.json(`https://hub.docker.com/v2/repositories/${space}/${image}/`), verified ? {} : http.json(`https://hub.docker.com/v2/orgs/${space}`).catch(() => ({}))]);
    return { updated: about.last_updated, ...(owner.badge === 'verified_publisher' && { verified: true, badge: 'verified publisher' }) };
  },
  async search(http, query) {
    const { results } = await http.json(`https://hub.docker.com/v2/search/repositories/?query=${q(query)}&page_size=20`);
    return results.map((r) => ({
      name: r.repo_name, url: `https://hub.docker.com/${r.is_official ? '_' : 'r'}/${r.repo_name}`, description: r.short_description,
      popularity: r.pull_count, verified: r.is_official, badge: r.is_official ? 'official' : undefined, install: `docker pull ${r.repo_name}`,
    }));
  },
};
