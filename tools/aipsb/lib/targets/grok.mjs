// Grok Build CLI (xAI): reads the Claude plugin (.claude-plugin/plugin.json, skills/, hooks/hooks.json), but rejects a
// marketplace entry whose source is "./", so it gets its own .grok-plugin/marketplace.json pointing at the git URL.
// Requires the claude target. Sources: obra/superpowers README (Grok Build CLI), affaan-m/ECC .grok-plugin/README.md.
import { authorObj, json } from './shared.mjs';

export default {
  id: 'grok',
  title: 'Grok Build CLI plugin (rides on the Claude plugin)',
  docs: ['https://github.com/xai-org/plugin-marketplace', 'https://docs.grok.com/build/agents-window/reference/plugins'],
  emits: ['.grok-plugin/marketplace.json (source: the repository git URL)', 'uses .claude-plugin/plugin.json, skills/ and hooks/ from the claude target'],
  validators: [{ tool: 'grok', args: (root) => ['plugin', 'validate', root] }],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const warnings = [];
    if (!cfg.targets.includes('claude')) warnings.push('grok: Grok Build reads the Claude plugin; add the "claude" target');
    if (!cfg.repository) {
      warnings.push('grok: no "repository" in aipsb.json, so .grok-plugin/marketplace.json is not written');
      return { files: {}, warnings };
    }
    const entry = { name: cfg.name };
    if (cfg.description) entry.description = cfg.description;
    entry.version = cfg.version;
    entry.author = authorObj(cfg, { url: false });
    if (cfg.homepage) entry.homepage = cfg.homepage;
    entry.repository = cfg.repository;
    if (cfg.license) entry.license = cfg.license;
    if (cfg.keywords?.length) entry.keywords = cfg.keywords;
    entry.source = { source: 'url', url: cfg.repository.replace(/\/?$/, '').replace(/(\.git)?$/, '.git') };
    const m = { name: cfg.name };
    if (cfg.description) m.description = cfg.description;
    m.owner = authorObj(cfg, { url: false });
    m.plugins = [entry];
    return { files: { '.grok-plugin/marketplace.json': json(m) }, warnings };
  },
  install(v) {
    return ['**Grok Build CLI:**', '', '```bash', `grok plugin marketplace add ${v.ownerRepo}`, `grok plugin install ${v.name}`, `grok plugin enable ${v.name}`, '```'].join('\n');
  },
};
