// Things that extend the agent itself: skills, plugins and MCP servers.
import { matches, words } from '../text.mjs';
const q = encodeURIComponent;

export const skillsSh = {
  id: 'skills-sh', name: 'skills.sh', site: 'https://skills.sh', kinds: ['skill'],
  signal: { unit: 'installs', strong: 100000 },
  async search(http, query) {
    const { skills } = await http.json(`https://skills.sh/api/search?q=${q(query)}&limit=20`);
    return skills.map((s) => ({
      name: `${s.source}@${s.skillId}`, url: `https://skills.sh/${s.id}`, repo: /^[\w.-]+\/[\w.-]+$/.test(s.source) ? `https://github.com/${s.source}` : undefined,
      description: s.description || `Agent skill "${s.name}" from ${s.source}`, popularity: s.installs, publisher: s.source.split('/')[0],
      install: `npx skills add ${s.source}@${s.skillId}`,
    }));
  },
};

const DIRECTORY = 'claude-plugins-official';
export const claudePlugins = {
  id: 'claude-plugins', name: 'Claude plugin directory', site: `https://github.com/anthropics/${DIRECTORY}`, kinds: ['plugin'], unranked: true,
  signal: { unit: 'installs', strong: 200000 },
  async search(http, query) {
    const { plugins } = await http.json(`https://raw.githubusercontent.com/anthropics/${DIRECTORY}/HEAD/.claude-plugin/marketplace.json`, { cache: true });
    const installs = await http.json(`https://raw.githubusercontent.com/anthropics/${DIRECTORY}/refs/heads/stats/stats/plugin-installs.json`, { cache: true })
      .then((s) => new Map(s.plugins.map((p) => [p.plugin, p.unique_installs])), () => new Map());
    return plugins.filter((p) => matches(`${p.name} ${p.description} ${p.category}`, query)).map((p) => ({
      name: p.name, url: p.homepage || `https://github.com/anthropics/${DIRECTORY}`, repo: typeof p.source === 'string' ? `https://github.com/anthropics/${DIRECTORY}` : p.source?.url,
      description: p.description, popularity: installs.get(`${p.name}@${DIRECTORY}`), publisher: p.author?.name, listedBy: [DIRECTORY], install: `claude plugin install ${p.name}@${DIRECTORY}`,
    }));
  },
};

export const githubPlugins = {
  id: 'github-plugins', name: 'GitHub topic claude-code-plugin', site: 'https://github.com/topics/claude-code-plugin', kinds: ['plugin'],
  signal: { unit: 'stars', strong: 20000 },
  async search(http, query) {
    const { items } = await http.json(`https://api.github.com/search/repositories?q=${q(`${query} topic:claude-code-plugin archived:false`)}&per_page=20`);
    return items.map((r) => ({
      name: r.full_name, url: r.html_url, repo: r.html_url, description: r.description, licence: r.license?.spdx_id, updated: r.pushed_at,
      popularity: r.stargazers_count, stars: r.stargazers_count, install: `Follow the install section of ${r.html_url}`,
    }));
  },
};

export const mcpRegistry = {
  id: 'mcp-registry', name: 'MCP Registry', site: 'https://registry.modelcontextprotocol.io', kinds: ['mcp'], unranked: true,
  async search(http, query) {
    // The registry searches names only, for one piece of text. So: one call per word, then keep what matches all of them.
    const asked = words(query).filter((w) => w.length >= 3).slice(0, 4);
    const pages = await Promise.all(asked.map((w) => http.json(`https://registry.modelcontextprotocol.io/v0/servers?search=${q(w)}&version=latest&limit=100`)));
    const servers = [...new Map(pages.flatMap((p) => p.servers).map((s) => [s.server.name, s])).values()];
    return servers.filter(({ server: s }) => matches(`${s.name} ${s.title || ''} ${s.description}`, query)).map(({ server: s, _meta: m }) => ({ s, about: m?.['io.modelcontextprotocol.registry/official'] || {} }))
      .filter(({ about }) => about.status === 'active')
      .map(({ s, about }) => ({
        name: s.name, url: s.repository?.url || s.websiteUrl || `https://registry.modelcontextprotocol.io/v0/servers?search=${q(s.name)}`, repo: s.repository?.url,
        description: s.description, version: s.version, updated: about.updatedAt, install: start(s),
      }));
  },
};

/** How the server is started; the agent adds it to its own MCP settings. */
function start(server) {
  const p = server.packages?.[0];
  const at = p?.version ? `@${p.version}` : '';
  if (p?.registryType === 'npm') return `MCP server command: npx -y ${p.identifier}${at}`;
  if (p?.registryType === 'pypi') return `MCP server command: uvx ${p.identifier}${at}`;
  if (p?.registryType === 'oci') return `MCP server command: docker run -i --rm ${p.identifier}`;
  const remote = server.remotes?.[0]?.url;
  return remote ? `MCP server address: ${remote}` : 'See the project page for how to start this server';
}
