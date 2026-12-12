// Factory Droid: installs the Claude plugin from its marketplace (.claude-plugin/marketplace.json); no files of its own.
// Requires the claude target. Source: obra/superpowers README (Factory Droid) and docs/porting-to-a-new-harness.md.
export default {
  id: 'droid',
  title: 'Factory Droid (rides on the Claude plugin)',
  docs: ['https://github.com/obra/superpowers/blob/main/README.md', 'https://github.com/obra/superpowers/blob/main/docs/porting-to-a-new-harness.md'],
  emits: ['nothing of its own; uses .claude-plugin/ from the claude target'],
  validators: [],
  schemas: {},
  emit(model) {
    const warnings = model.cfg.targets.includes('claude') ? [] : ['droid: Factory Droid installs the Claude plugin; add the "claude" target'];
    return { files: {}, warnings };
  },
  install(v) {
    return ['**Factory Droid:**', '', '```bash', `droid plugin marketplace add https://github.com/${v.ownerRepo}`, `droid plugin install ${v.name}@${v.name}`, '```'].join('\n');
  },
};
