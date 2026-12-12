// Google Antigravity: .antigravity-plugin/plugin.json, mcp_config.json (serverUrl), hooks.json, agents/, rules/AGENTS.md.
// Docs: https://antigravity.google/docs/build-plugins.md
import { authorObj, agentFiles, hasMcp, json, usesPluginVars, MD_HEADER } from './shared.mjs';

export default {
  id: 'antigravity',
  title: 'Google Antigravity plugin',
  docs: ['https://antigravity.google/docs/build-plugins.md', 'https://antigravity.google/docs/skills.md', 'https://antigravity.google/docs/marketplace.md'],
  emits: [
    '.antigravity-plugin/plugin.json',
    'mcp_config.json (stdio: command/args/env; http: serverUrl/headers)',
    'hooks.json (from src/hooks/antigravity/hooks.json)',
    'agents/<name>.md (shared with claude)',
    'rules/AGENTS.md (from src/context.md)',
  ],
  validators: [{ tool: 'agy', args: (root) => ['plugin', 'validate', '--strict', '--json', root] }],
  schemas: {
    '.antigravity-plugin/plugin.json': 'antigravity/plugin.schema.json',
    'mcp_config.json': 'antigravity/mcp-config.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const files = {};
    const warnings = [];
    const m = { name: cfg.name, displayName: cfg.displayName };
    if (cfg.description) m.description = cfg.description;
    m.version = cfg.version;
    const author = authorObj(cfg, { email: false });
    if (author.url && !author.url.startsWith('https://')) delete author.url;
    m.author = author;
    if (model.icon) m.logo = './assets/icon.png';
    else warnings.push('antigravity: no assets/icon.png; the Antigravity Marketplace needs a logo (at least 128x128)');
    if (cfg.homepage) m.homepage = cfg.homepage;
    if (cfg.repository) m.repository = cfg.repository;
    if (cfg.license) m.license = cfg.license;
    if (cfg.keywords?.length) m.keywords = cfg.keywords;
    if (cfg.antigravity?.suggestedPrompts?.length) m.suggestedPrompts = cfg.antigravity.suggestedPrompts;
    m.category = cfg.antigravity?.category || 'Developer Tools';
    files['.antigravity-plugin/plugin.json'] = json(m);

    if (hasMcp(model)) {
      if (usesPluginVars(model)) warnings.push('antigravity: the plugin-root placeholder for mcp_config.json is not documented; ${PLUGIN_ROOT}/${PLUGIN_DATA} are written unchanged');
      const servers = {};
      for (const [id, s] of Object.entries(model.mcp)) {
        if (s.type === 'http') servers[id] = { serverUrl: s.url, ...(s.headers ? { headers: s.headers } : {}) };
        else servers[id] = { command: s.command, ...(s.args ? { args: s.args } : {}), ...(s.env ? { env: s.env } : {}) };
      }
      files['mcp_config.json'] = json({ mcpServers: servers });
    }
    if (model.hooks.antigravity) files['hooks.json'] = json(model.hooks.antigravity);
    Object.assign(files, agentFiles(model));
    if (model.context) files['rules/AGENTS.md'] = `${MD_HEADER('src/context.md')}\n\n${model.context}`;
    if (model.commands.length) warnings.push('antigravity: commands/ is ignored by Antigravity (convert commands to skills)');
    if (model.cfg.bootstrap?.skill) warnings.push('antigravity: no session-start hook; Antigravity lists skill descriptions, so the bootstrap skill triggers through its description');
    return { files, warnings };
  },
  install(v) {
    return ['**Google Antigravity:**', '', '```bash', `agy plugin install https://github.com/${v.ownerRepo}`, '```'].join('\n');
  },
};
