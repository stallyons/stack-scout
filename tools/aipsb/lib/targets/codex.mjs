// OpenAI Codex / ChatGPT: portable root plugin.json with extensions["com.openai"], mcp.json,
// .agents/plugins/marketplace.json, optional agents/openai.yaml per skill and com.openai/hooks.json.
// Docs: https://developers.openai.com/plugins/build/plugins , https://learn.chatgpt.com/docs/build-skills
import { agentsMd, rootPluginManifest, agentPluginsMcp, hasMcp, json, yamlFile } from './shared.mjs';

export default {
  id: 'codex',
  title: 'OpenAI Codex / ChatGPT plugin',
  docs: ['https://developers.openai.com/plugins/build/plugins', 'https://learn.chatgpt.com/docs/plugins', 'https://learn.chatgpt.com/docs/build-skills'],
  emits: [
    'plugin.json (Agent Plugins root manifest with extensions["com.openai"].interface; shared with agent-plugins)',
    'mcp.json (shared with agent-plugins)',
    '.agents/plugins/marketplace.json (one-plugin repo marketplace)',
    'skills/<name>/agents/openai.yaml (from src/overlays/codex/<name>.json)',
    'com.openai/hooks.json (from src/hooks/codex/hooks.json; referenced by extensions["com.openai"].hooks)',
  ],
  soft: ['AGENTS.md'],
  validators: [],
  schemas: {
    'plugin.json': 'agent-plugins/1.0.0/plugin.schema.json',
    'mcp.json': 'agent-plugins/1.0.0/mcp.schema.json',
    '.agents/plugins/marketplace.json': 'codex/marketplace.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const files = { 'plugin.json': json(rootPluginManifest(model)) };
    const warnings = [];
    if (hasMcp(model)) files['mcp.json'] = json(agentPluginsMcp(model));
    Object.assign(files, agentsMd(model));
    files['.agents/plugins/marketplace.json'] = json({
      name: cfg.name,
      interface: { displayName: cfg.displayName },
      plugins: [
        {
          name: cfg.name,
          source: { source: 'local', path: './' },
          policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
          category: cfg.codex.category,
        },
      ],
    });
    for (const [skill, data] of Object.entries(model.overlays.codex || {})) {
      if (!model.skills.some((s) => s.name === skill)) {
        warnings.push(`codex: overlay src/overlays/codex/${skill}.json has no matching skill`);
        continue;
      }
      files[`skills/${skill}/agents/openai.yaml`] = yamlFile(`src/overlays/codex/${skill}.json`, data);
    }
    if (model.hooks.codex) {
      files['com.openai/hooks.json'] = json(model.hooks.codex);
      warnings.push('codex: plugins with lifecycle hooks are not eligible for the OpenAI public plugin directory');
    }
    return { files, warnings };
  },
  install(v) {
    return [
      '**OpenAI Codex:**',
      '',
      '```bash',
      `codex plugin marketplace add ${v.ownerRepo}`,
      '```',
      '',
      'Then open `/plugins` in a Codex session and install the plugin.',
    ].join('\n');
  },
};
