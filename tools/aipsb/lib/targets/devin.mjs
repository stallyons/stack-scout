// Devin CLI: .devin-plugin/plugin.json (metadata only). Devin auto-discovers the co-located skills/ folder, lists every
// skill's name and description at session start and loads them with its native skill tool. The manifest takes no
// skills, hooks, commands or sessionStart fields (layout from obra/superpowers, tests/devin/test-devin-plugin.sh).
import { authorObj, json } from './shared.mjs';

export default {
  id: 'devin',
  title: 'Devin CLI plugin',
  docs: ['https://github.com/obra/superpowers/blob/main/.devin-plugin/plugin.json'],
  emits: ['.devin-plugin/plugin.json (name, version, description, author, homepage, repository, license, keywords)'],
  validators: [],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const m = { name: cfg.name, version: cfg.version };
    if (cfg.description) m.description = cfg.description;
    m.author = authorObj(cfg);
    if (cfg.homepage) m.homepage = cfg.homepage;
    if (cfg.repository) m.repository = cfg.repository;
    if (cfg.license) m.license = cfg.license;
    if (cfg.keywords?.length) m.keywords = cfg.keywords;
    const warnings = [];
    if (model.cfg.bootstrap?.skill) warnings.push('devin: no session-start hook; Devin lists skill descriptions, so the bootstrap skill triggers through its description');
    return { files: { '.devin-plugin/plugin.json': json(m) }, warnings };
  },
  install(v) {
    return ['**Devin CLI:**', '', '```bash', `devin plugins install ${v.ownerRepo}`, '```', '', `Update later with \`devin plugins update ${v.name}\`.`].join('\n');
  },
};
