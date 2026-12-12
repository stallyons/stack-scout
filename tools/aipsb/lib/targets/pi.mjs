// Pi: a Pi package declared in package.json ("pi.skills", "pi.extensions", keyword "pi-package"; written by the
// agent-skills target) plus .pi/extensions/<name>.ts that injects the bootstrap skill. Layout from obra/superpowers.
import { bootstrapSkill, diskPackageJson } from './shared.mjs';
import { piExtension } from '../runtime/pi.mjs';

export default {
  id: 'pi',
  title: 'Pi package',
  docs: ['https://github.com/obra/superpowers/blob/main/README.md', 'https://github.com/obra/superpowers/blob/main/.pi/extensions/superpowers.ts'],
  emits: ['package.json "pi" field and "pi-package" keyword (via agent-skills)', '.pi/extensions/<name>.ts (bootstrap only)'],
  validators: [],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const boot = bootstrapSkill(model);
    const files = {};
    if (boot) files[`.pi/extensions/${cfg.name}.ts`] = piExtension({ pluginName: cfg.name, displayName: cfg.displayName, skill: boot.name });
    const warnings = [];
    if (cfg.packageJson === false && !diskPackageJson(model).pi) warnings.push('pi: "packageJson": false, so add the "pi" field and the "pi-package" keyword to your package.json yourself');
    return { files, warnings };
  },
  install(v) {
    return ['**Pi:**', '', '```bash', `pi install git:github.com/${v.ownerRepo}`, '```'].join('\n');
  },
};
