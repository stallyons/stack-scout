// Agent Skills (agentskills.io): the portable skills/<name>/SKILL.md tree. Always on.
// Also owns package.json (OpenCode reads "main", Pi reads "pi"); set "packageJson": false in aipsb.json to keep a
// hand-written one.
import { portableSkillFiles, packageJson, json } from './shared.mjs';

export default {
  id: 'agent-skills',
  title: 'Agent Skills (portable SKILL.md)',
  alwaysOn: true,
  docs: ['https://agentskills.io/specification', 'https://github.com/agentskills/agentskills', 'https://github.com/vercel-labs/skills'],
  emits: ['skills/<name>/** (copy of src/skills/<name>/ without evals/)', 'package.json (from aipsb.json; skipped when "packageJson": false)'],
  soft: ['package.json'],
  validators: [
    { tool: 'skills-ref', perSkill: true, args: (root, skillDir) => ['validate', skillDir] },
  ],
  schemas: {},
  emit(model) {
    const files = portableSkillFiles(model);
    if (model.cfg.packageJson !== false) files['package.json'] = json(packageJson(model));
    return { files, warnings: [] };
  },
  install(v) {
    return [
      '**Any agent that reads Agent Skills** (OpenCode, Devin, Kimi, Amp, Windsurf, Pi and others), skills only:',
      '',
      '```bash',
      `npx skills add ${v.ownerRepo}`,
      '```',
    ].join('\n');
  },
};
