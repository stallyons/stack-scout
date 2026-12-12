// Qwen Code: installs plugins from Claude Code marketplaces directly; no files of its own. Requires the claude target.
// Source: obra/superpowers README (Qwen Code).
export default {
  id: 'qwen',
  title: 'Qwen Code (rides on the Claude plugin)',
  docs: ['https://github.com/obra/superpowers/blob/main/README.md'],
  emits: ['nothing of its own; uses .claude-plugin/ from the claude target'],
  validators: [],
  schemas: {},
  emit(model) {
    const warnings = model.cfg.targets.includes('claude') ? [] : ['qwen: Qwen Code installs the Claude plugin; add the "claude" target'];
    return { files: {}, warnings };
  },
  install(v) {
    return ['**Qwen Code:** pick the plugin when prompted.', '', '```bash', `qwen extensions install ${v.ownerRepo}`, '```'].join('\n');
  },
};
