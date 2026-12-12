// Kimi Code: .kimi-plugin/plugin.json. "sessionStart.skill" loads the bootstrap skill every session and
// "skillInstructions" carries the Kimi tool mapping (from the bootstrap skill's references/kimi-tools.md).
// Layout from obra/superpowers .kimi-plugin/plugin.json.
import { authorObj, json, bootstrapSkill, toolMap } from './shared.mjs';

export default {
  id: 'kimi',
  title: 'Kimi Code plugin',
  docs: ['https://github.com/obra/superpowers/blob/main/docs/README.kimi.md'],
  emits: ['.kimi-plugin/plugin.json (skills, sessionStart.skill, skillInstructions, interface)'],
  validators: [],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const m = { name: cfg.name, version: cfg.version };
    if (cfg.description) m.description = cfg.description;
    m.author = authorObj(cfg, { url: false });
    if (cfg.homepage) m.homepage = cfg.homepage;
    if (cfg.license) m.license = cfg.license;
    if (cfg.keywords?.length) m.keywords = cfg.keywords;
    m.skills = './skills/';
    const boot = bootstrapSkill(model);
    if (boot) m.sessionStart = { skill: boot.name };
    const mapping = toolMap(model, 'kimi');
    if (mapping) m.skillInstructions = mapping.trim();
    const iface = { displayName: cfg.displayName };
    if (cfg.description) iface.shortDescription = cfg.description;
    if (cfg.author?.name) iface.developerName = cfg.author.name;
    if (cfg.homepage) iface.websiteURL = cfg.homepage;
    m.interface = iface;
    return { files: { '.kimi-plugin/plugin.json': json(m) }, warnings: [] };
  },
  install(v) {
    return ['**Kimi Code:** in a session, run', '', '```text', `/plugins install https://github.com/${v.ownerRepo}`, '```'].join('\n');
  },
};
