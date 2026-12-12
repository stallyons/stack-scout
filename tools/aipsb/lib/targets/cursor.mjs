// Cursor: .cursor-plugin/plugin.json (skills, logo, hooks, MCP with ${CURSOR_PLUGIN_ROOT}); Cursor also reads the
// Agent Plugins root. Same layout as obra/superpowers: hooks live in hooks/hooks-cursor.json and run from the plugin root.
// Docs: https://cursor.com/docs/plugins , https://docs.grok.com/build/agents-window/reference/plugins
import { agentsMd, rootPluginManifest, agentPluginsMcp, claudeStyleMcp, hasMcp, json, agentFiles, bootstrapSkill, bootstrapHookFiles, withHookEntries } from './shared.mjs';
import { cursorBootstrapHook } from '../runtime/hooks.mjs';

/** Cursor hooks: src/hooks/cursor/hooks.json plus the bootstrap sessionStart hook. */
export function cursorHooks(model) {
  if (!bootstrapSkill(model)) return model.hooks.cursor || null;
  return withHookEntries(model.hooks.cursor, { sessionStart: [cursorBootstrapHook()] }, { version: 1 });
}

export default {
  id: 'cursor',
  title: 'Cursor plugin',
  docs: ['https://github.com/obra/superpowers/blob/main/.cursor-plugin/plugin.json', 'https://docs.grok.com/build/agents-window/reference/plugins', 'https://docs.grok.com/build/agents-window/hooks'],
  emits: [
    'plugin.json + mcp.json (shared Agent Plugins root)',
    'agents/<name>.md (shared with claude)',
    '.cursor-plugin/plugin.json (skills, logo, hooks, MCP)',
    '.cursor-plugin/mcp.json (servers with ${CURSOR_PLUGIN_ROOT})',
    'hooks/hooks-cursor.json (from src/hooks/cursor/hooks.json, plus the sessionStart bootstrap hook)',
  ],
  soft: ['AGENTS.md'],
  validators: [],
  schemas: {
    'plugin.json': 'agent-plugins/1.0.0/plugin.schema.json',
    'mcp.json': 'agent-plugins/1.0.0/mcp.schema.json',
    '.cursor-plugin/plugin.json': 'cursor/plugin.schema.json',
    '.cursor-plugin/mcp.json': 'claude/mcp.schema.json',
    'hooks/hooks-cursor.json': 'copilot/hooks.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const files = { 'plugin.json': json(rootPluginManifest(model)) };
    const warnings = [];
    if (hasMcp(model)) files['mcp.json'] = json(agentPluginsMcp(model));
    Object.assign(files, agentsMd(model));
    Object.assign(files, agentFiles(model));

    const m = { name: cfg.name, displayName: cfg.displayName };
    if (cfg.description) m.description = cfg.description;
    m.version = cfg.version;
    m.author = { name: cfg.author?.name || 'unknown', ...(cfg.author?.email ? { email: cfg.author.email } : {}) };
    if (cfg.homepage) m.homepage = cfg.homepage;
    if (cfg.repository) m.repository = cfg.repository;
    if (cfg.license) m.license = cfg.license;
    if (cfg.keywords?.length) m.keywords = cfg.keywords;
    if (model.icon) m.logo = './assets/icon.png';
    if (model.skills.length) m.skills = './skills/';
    if (hasMcp(model)) {
      if (JSON.stringify(model.mcp).includes('${PLUGIN_DATA}')) warnings.push('cursor: no ${PLUGIN_DATA} equivalent is documented; the placeholder is written unchanged');
      files['.cursor-plugin/mcp.json'] = json(claudeStyleMcp(model, { '${PLUGIN_ROOT}': '${CURSOR_PLUGIN_ROOT}' }));
      m.mcpServers = './.cursor-plugin/mcp.json';
    }
    const hooks = cursorHooks(model);
    if (hooks) {
      files['hooks/hooks-cursor.json'] = json(hooks);
      m.hooks = './hooks/hooks-cursor.json';
      Object.assign(files, bootstrapHookFiles(model));
    }
    files['.cursor-plugin/plugin.json'] = json(m);
    if (model.commands.length && cfg.targets.includes('gemini')) warnings.push('cursor: commands/ holds Gemini TOML files; Cursor command support from this layout is unknown');
    return { files, warnings };
  },
  install(v) {
    return [
      `**Cursor:** once the plugin is listed on cursor.com/marketplace, run \`/add-plugin ${v.name}\` in Agent chat.`,
      `To test locally, copy the repository to \`~/.cursor/plugins/local/${v.name}\` and run "Reload Window".`,
    ].join('\n');
  },
};
