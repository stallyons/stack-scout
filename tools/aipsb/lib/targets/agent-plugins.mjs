// Agent Plugins 1.0.0 (agent-plugins.org): root plugin.json + skills/ + mcp.json.
// Docs: https://github.com/agentplugins/agent-plugins-spec
import { rootPluginManifest, agentPluginsMcp, hasMcp, json } from './shared.mjs';

export default {
  id: 'agent-plugins',
  title: 'Agent Plugins 1.0 (portable plugin)',
  docs: ['https://agent-plugins.org/', 'https://github.com/agentplugins/agent-plugins-spec'],
  emits: ['plugin.json (closed 1.0.0 schema)', 'mcp.json (when servers exist)', 'assets/icon.png is read from the project root as-is'],
  validators: [],
  schemas: {
    'plugin.json': 'agent-plugins/1.0.0/plugin.schema.json',
    'mcp.json': 'agent-plugins/1.0.0/mcp.schema.json',
  },
  emit(model) {
    const files = { 'plugin.json': json(rootPluginManifest(model)) };
    if (hasMcp(model)) files['mcp.json'] = json(agentPluginsMcp(model));
    return { files, warnings: [] };
  },
  install() {
    return '**Agent Plugins clients** (Codex, Copilot, Cursor, Devin Desktop, Kiro, Hermes): install this repository as a plugin with the client\'s own command; the package root holds `plugin.json`, `skills/` and `mcp.json`.';
  },
};
