// OpenCode: an in-process plugin module (.opencode/plugins/<name>.js) that registers skills/ and injects the bootstrap
// skill, a root index.js for OpenCode V2's directory form, and .opencode/INSTALL.md. package.json "main" (written by
// the agent-skills target) points at the module for git installs. Layout from obra/superpowers.
import { bootstrapSkill, diskPackageJson } from './shared.mjs';
import { opencodePlugin, opencodeIndex, opencodeInstallDoc } from '../runtime/opencode.mjs';
import { templateVars } from '../config.mjs';

export default {
  id: 'opencode',
  title: 'OpenCode plugin',
  docs: ['https://opencode.ai/docs/plugins/', 'https://github.com/obra/superpowers/blob/main/docs/README.opencode.md'],
  emits: ['.opencode/plugins/<name>.js (V1 + V2 plugin: skill registration and bootstrap)', 'index.js (V2 directory entry)', '.opencode/INSTALL.md', 'package.json "main" (via agent-skills)'],
  validators: [],
  schemas: {},
  emit(model) {
    const { cfg } = model;
    const boot = bootstrapSkill(model);
    const files = {
      [`.opencode/plugins/${cfg.name}.js`]: opencodePlugin({ pluginName: cfg.name, displayName: cfg.displayName, skill: boot?.name || null }),
      'index.js': opencodeIndex(cfg.name),
      '.opencode/INSTALL.md': opencodeInstallDoc({ pluginName: cfg.name, displayName: cfg.displayName, ownerRepo: templateVars(cfg).ownerRepo }),
    };
    const warnings = [];
    if (cfg.packageJson === false && diskPackageJson(model).main !== `.opencode/plugins/${cfg.name}.js`) warnings.push('opencode: "packageJson": false, so add "main": ".opencode/plugins/' + cfg.name + '.js" to your package.json yourself');
    return { files, warnings };
  },
  install(v) {
    return [
      '**OpenCode:** add the plugin to `opencode.json`, then restart OpenCode (details in `.opencode/INSTALL.md`):',
      '',
      '```json',
      `{ "plugin": ["${v.name}@git+https://github.com/${v.ownerRepo}.git"] }`,
      '```',
      '',
      'OpenCode V2 uses the key `"plugins"` instead of `"plugin"`.',
    ].join('\n');
  },
};
