// Hermes Agent (Nous Research): a native plugin in .hermes-plugin/ (plugin.yaml + __init__.py that registers every
// skill and injects the bootstrap skill through pre_llm_call), plus the Agent Plugins root that Hermes' compatibility
// adapter also reads. Native layout from obra/superpowers .hermes-plugin/.
// Docs: https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/developer-guide/plugins/index.md
import { agentsMd, rootPluginManifest, agentPluginsMcp, hasMcp, json, bootstrapSkill } from './shared.mjs';
import { hermesYaml, hermesInit } from '../runtime/hermes.mjs';

export default {
  id: 'hermes',
  title: 'Hermes Agent plugin',
  docs: [
    'https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/developer-guide/plugins/index.md',
    'https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/user-guide/features/skills.md',
    'https://github.com/obra/superpowers/tree/main/.hermes-plugin',
  ],
  emits: [
    '.hermes-plugin/plugin.yaml',
    '.hermes-plugin/__init__.py (registers skills; bootstrap through pre_llm_call)',
    'plugin.json + mcp.json (shared Agent Plugins root, read by the Hermes adapter)',
  ],
  soft: ['AGENTS.md'],
  validators: [{ tool: 'hermes', args: (root) => ['plugins', 'validate', root] }],
  schemas: {
    'plugin.json': 'agent-plugins/1.0.0/plugin.schema.json',
    'mcp.json': 'agent-plugins/1.0.0/mcp.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const boot = bootstrapSkill(model);
    const files = {
      'plugin.json': json(rootPluginManifest(model)),
      '.hermes-plugin/plugin.yaml': hermesYaml({ pluginName: cfg.name, version: cfg.version, description: cfg.description, author: cfg.author?.name, skill: boot?.name }),
      '.hermes-plugin/__init__.py': hermesInit({ pluginName: cfg.name, displayName: cfg.displayName, skill: boot?.name }),
    };
    const warnings = [];
    if (hasMcp(model)) files['mcp.json'] = json(agentPluginsMcp(model));
    Object.assign(files, agentsMd(model));
    if (Object.keys(model.overlays.hermes || {}).length) warnings.push('hermes: skill overlays are not supported (the Hermes location for per-skill variants is unknown); they are ignored');
    if (model.hooks.hermes) warnings.push('hermes: Hermes hooks are Python callbacks; src/hooks/hermes is ignored (edit the generated __init__.py pattern in lib/runtime/hermes.mjs instead)');
    return { files, warnings };
  },
  install(v) {
    return ['**Hermes Agent:**', '', '```bash', `hermes plugins install ${v.ownerRepo} --enable`, '```', '', 'Restart open Hermes sessions after installing.'].join('\n');
  },
};
