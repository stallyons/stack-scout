// GitHub Copilot (VS Code, Copilot CLI): reads the Agent Plugins root manifest; Copilot-only parts in com.github.copilot/.
// Docs: https://code.visualstudio.com/docs/agents/reference/agent-plugin-reference , https://docs.github.com/en/copilot/reference/cli-plugin-reference
import { agentsMd, rootPluginManifest, agentPluginsMcp, hasMcp, json, authorObj } from './shared.mjs';
import { yamlScalar } from '../frontmatter.mjs';

export default {
  id: 'copilot',
  title: 'GitHub Copilot plugin',
  docs: [
    'https://code.visualstudio.com/docs/agents/reference/agent-plugin-reference',
    'https://docs.github.com/en/copilot/reference/cli-plugin-reference',
    'https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces',
  ],
  emits: [
    'plugin.json + mcp.json (shared Agent Plugins root)',
    'com.github.copilot/agents/<name>.agent.md (from src/agents; name and description only)',
    'com.github.copilot/hooks/hooks.json (from src/hooks/copilot/hooks.json)',
    '.github/plugin/marketplace.json (only when claude is not a target; Copilot CLI also reads .claude-plugin/marketplace.json)',
  ],
  soft: ['AGENTS.md'],
  validators: [],
  schemas: {
    'plugin.json': 'agent-plugins/1.0.0/plugin.schema.json',
    'mcp.json': 'agent-plugins/1.0.0/mcp.schema.json',
    '.github/plugin/marketplace.json': 'copilot/marketplace.schema.json',
    'com.github.copilot/hooks/hooks.json': 'copilot/hooks.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const files = { 'plugin.json': json(rootPluginManifest(model)) };
    if (hasMcp(model)) files['mcp.json'] = json(agentPluginsMcp(model));
    Object.assign(files, agentsMd(model));
    for (const a of model.agents) {
      const d = a.fm.data || {};
      const fm = [`name: ${yamlScalar(d.name || a.name)}`, `description: ${yamlScalar(d.description || '')}`];
      files[`com.github.copilot/agents/${a.name}.agent.md`] = `---\n${fm.join('\n')}\n---\n${a.fm.body || ''}`;
    }
    if (model.hooks.copilot) files['com.github.copilot/hooks/hooks.json'] = json(model.hooks.copilot);
    if (!cfg.targets.includes('claude')) {
      const entry = { name: cfg.name, source: './', version: cfg.version };
      if (cfg.description) entry.description = cfg.description;
      files['.github/plugin/marketplace.json'] = json({ name: cfg.name, owner: authorObj(cfg, { url: false }), plugins: [entry] });
    }
    return { files, warnings: [] };
  },
  install(v) {
    return [
      '**GitHub Copilot CLI:**',
      '',
      '```bash',
      `copilot plugin marketplace add ${v.ownerRepo}`,
      `copilot plugin install ${v.name}@${v.name}`,
      '```',
    ].join('\n');
  },
};
