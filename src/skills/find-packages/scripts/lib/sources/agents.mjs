// Things that extend the agent itself: skills, plugins and MCP servers.
import { matches } from '../text.mjs';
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
  id: 'claude-plugins', name: 'Claude plugin directory', site: `https://github.com/anthropics/${DIRECTORY}`, kinds: ['plugin'],
  async search(http, query) {
    const { plugins } = await http.json(`https://raw.githubusercontent.com/anthropics/${DIRECTORY}/HEAD/.claude-plugin/marketplace.json`, { cache: true });
    return plugins.filter((p) => matches(`${p.name} ${p.description} ${p.category}`, query)).map((p) => ({
      name: p.name, url: p.homepage || `https://github.com/anthropics/${DIRECTORY}`, repo: typeof p.source === 'string' ? `https://github.com/anthropics/${DIRECTORY}` : p.source?.url,
      description: p.description, publisher: p.author?.name, listedBy: [DIRECTORY], install: `claude plugin install ${p.name}@${DIRECTORY}`,
    }));
  },
};

export const mcpRegistry = {
  id: 'mcp-registry', name: 'MCP Registry', site: 'https://registry.modelcontextprotocol.io', kinds: ['mcp'],
  async search(http, query) {
    const { servers } = await http.json(`https://registry.modelcontextprotocol.io/v0/servers?search=${q(query)}&version=latest&limit=30`);
    return servers.map(({ server: s, _meta: m }) => ({ s, about: m?.['io.modelcontextprotocol.registry/official'] || {} }))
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
  if (p?.registryType === 'npm') return `MCP server command: npx -y ${p.identifier}`;
  if (p?.registryType === 'pypi') return `MCP server command: uvx ${p.identifier}`;
  if (p?.registryType === 'oci') return `MCP server command: docker run -i --rm ${p.identifier}`;
  const remote = server.remotes?.[0]?.url;
  return remote ? `MCP server address: ${remote}` : 'See the project page for how to start this server';
}
