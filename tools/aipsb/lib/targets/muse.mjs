// Muse: .muse-plugin/plugin.json (schemaVersion 1, capabilities.skills list, SessionStart hook for the bootstrap) and a
// one-plugin .muse-plugin/marketplace.json. Layout from obra/superpowers .muse-plugin/.
import { authorObj, json, bootstrapSkill, bootstrapHookFiles, claudeStyleMarketplace } from './shared.mjs';

export default {
  id: 'muse',
  title: 'Muse plugin',
  docs: ['https://github.com/obra/superpowers/blob/main/.muse-plugin/plugin.json'],
  emits: ['.muse-plugin/plugin.json', '.muse-plugin/marketplace.json', 'hooks/run-hook.cmd + hooks/session-start (bootstrap only)'],
  validators: [],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const m = { schemaVersion: 1, name: cfg.name, displayName: cfg.displayName, version: cfg.version };
    if (cfg.description) m.description = cfg.description;
    m.compat = { source: 'native', manifestDir: '.muse-plugin' };
    const boot = bootstrapSkill(model);
    m.capabilities = {
      skills: model.skills.map((s) => ({ id: s.name, path: `skills/${s.name}/SKILL.md` })),
      commands: [],
      hooks: boot ? [{ id: 'session-start', event: 'SessionStart', command: ['bash', 'hooks/session-start'], timeoutMs: 5000 }] : [],
      mcpServers: [],
      reminders: [],
    };
    const files = { '.muse-plugin/plugin.json': json(m), ...bootstrapHookFiles(model) };
    const entry = { name: cfg.name };
    if (cfg.description) entry.description = cfg.description;
    entry.version = cfg.version;
    entry.source = './';
    entry.author = authorObj(cfg, { url: false });
    files['.muse-plugin/marketplace.json'] = json(claudeStyleMarketplace(model, entry));
    const warnings = [];
    if (model.mcp && Object.keys(model.mcp).length) warnings.push('muse: MCP servers are not mapped to Muse in this version; add them to capabilities.mcpServers by hand if Muse needs them');
    return { files, warnings };
  },
  install(v) {
    return [
      '**Muse:**',
      '',
      '```bash',
      `git clone https://github.com/${v.ownerRepo}.git`,
      `muse plugins install ./${v.repoName}`,
      `muse plugins approve ${v.name}`,
      '```',
      '',
      'Restart open Muse sessions so the SessionStart hook takes effect.',
    ].join('\n');
  },
};
