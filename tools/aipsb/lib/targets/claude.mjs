// Claude Code: .claude-plugin/plugin.json + marketplace.json, .mcp.json, hooks/hooks.json, agents/, commands/.
// Docs: https://code.claude.com/docs/en/plugins-reference , https://code.claude.com/docs/en/plugins/marketplace-reference
import { addFrontmatterKeys } from '../frontmatter.mjs';
import { authorObj, agentFiles, claudeStyleMcp, hasMcp, json, skillCopy, claudeHooks, bootstrapHookFiles } from './shared.mjs';

const PLACEHOLDERS = { '${PLUGIN_ROOT}': '${CLAUDE_PLUGIN_ROOT}', '${PLUGIN_DATA}': '${CLAUDE_PLUGIN_DATA}' };

export function claudeCommandDir(model) {
  // Gemini owns commands/ (TOML) when it is a target; Claude Markdown commands then move (platform-standards §5.2 #1).
  return model.cfg.targets.includes('gemini') ? 'claude-commands' : 'commands';
}

function marketplace(model, entry) {
  const { cfg } = model;
  const m = { name: cfg.name, owner: authorObj(cfg) };
  if (cfg.description) m.description = cfg.description;
  m.plugins = [entry];
  return m;
}

export default {
  id: 'claude',
  title: 'Claude Code plugin and marketplace',
  docs: [
    'https://code.claude.com/docs/en/plugins-reference',
    'https://code.claude.com/docs/en/plugins/marketplace-reference',
    'https://code.claude.com/docs/en/skills',
    'https://code.claude.com/docs/en/plugins/cli-reference',
  ],
  emits: [
    '.claude-plugin/plugin.json',
    '.claude-plugin/marketplace.json (one-plugin marketplace, source "./")',
    '.mcp.json (when src/mcp/servers.json has servers)',
    'hooks/hooks.json (from src/hooks/claude/hooks.json, plus the SessionStart bootstrap hook when aipsb.json sets bootstrap)',
    'hooks/run-hook.cmd + hooks/session-start (bootstrap only; also used by Copilot CLI, Grok Build, Droid, Qwen and Muse)',
    'agents/<name>.md (from src/agents)',
    'commands/<name>.md, or claude-commands/<name>.md when gemini is also a target',
    'claude-skills/<name>/ (only for skills with src/overlays/claude/<name>.json)',
    'kind "skills": only .claude-plugin/marketplace.json with strict:false and a skills list',
  ],
  validators: [
    { tool: 'claude', args: (root, _s, model) => ['plugin', 'validate', root, ...(model.cfg.claude.versionStrategy === 'semver' ? ['--strict'] : [])] },
  ],
  schemas: {
    '.claude-plugin/plugin.json': 'claude/plugin.schema.json',
    '.claude-plugin/marketplace.json': 'claude/marketplace.schema.json',
    '.mcp.json': 'claude/mcp.schema.json',
    'hooks/hooks.json': 'claude/hooks.schema.json',
  },
  emit(model) {
    const { cfg } = model;
    const files = {};
    const warnings = [];
    const pinVersion = cfg.claude.versionStrategy === 'semver';

    if (cfg.kind === 'skills') {
      const entry = { name: cfg.name, source: './' };
      if (cfg.description) entry.description = cfg.description;
      if (pinVersion) entry.version = cfg.version;
      entry.strict = false;
      entry.skills = model.skills.map((s) => `./skills/${s.name}`);
      files['.claude-plugin/marketplace.json'] = json(marketplace(model, entry));
      return { files, warnings };
    }

    const manifest = { name: cfg.name, displayName: cfg.displayName };
    if (pinVersion) manifest.version = cfg.version;
    if (cfg.description) manifest.description = cfg.description;
    manifest.author = authorObj(cfg);
    if (cfg.homepage) manifest.homepage = cfg.homepage;
    if (cfg.repository) manifest.repository = cfg.repository;
    if (cfg.license) manifest.license = cfg.license;
    if (cfg.keywords?.length) manifest.keywords = cfg.keywords;

    const overlays = model.overlays.claude || {};
    const overlaid = model.skills.filter((s) => overlays[s.name]);
    for (const s of overlaid) {
      Object.assign(files, skillCopy(s, `claude-skills/${s.name}`, addFrontmatterKeys(s.text, overlays[s.name])));
      warnings.push(`claude: skill "${s.name}" has a Claude overlay, so a second copy is emitted in claude-skills/${s.name}/. The manifest "skills" key adds to skills/; the Claude docs do not say which same-named copy wins.`);
    }
    if (overlaid.length) manifest.skills = ['./claude-skills/'];

    const cmdDir = claudeCommandDir(model);
    for (const c of model.commands) files[`${cmdDir}/${c.name}.md`] = c.text;
    if (model.commands.length && cmdDir !== 'commands') manifest.commands = model.commands.map((c) => `./${cmdDir}/${c.name}.md`);

    files['.claude-plugin/plugin.json'] = json(manifest);
    const entry = { name: cfg.name, source: './' };
    if (cfg.description) entry.description = cfg.description;
    if (pinVersion) entry.version = cfg.version;
    files['.claude-plugin/marketplace.json'] = json(marketplace(model, entry));

    if (hasMcp(model)) {
      if (Object.values(model.mcp).some((s) => s.cwd)) warnings.push('claude: "cwd" is not documented for .mcp.json servers and is left out');
      files['.mcp.json'] = json(claudeStyleMcp(model, PLACEHOLDERS));
    }
    const hooks = claudeHooks(model);
    if (hooks) files['hooks/hooks.json'] = json(hooks);
    Object.assign(files, bootstrapHookFiles(model));
    Object.assign(files, agentFiles(model));
    return { files, warnings };
  },
  install(v) {
    if (v.isSkills)
      return ['**Claude Code:**', '', '```bash', `claude plugin marketplace add ${v.ownerRepo}`, `claude plugin install ${v.name}@${v.name}`, '```'].join('\n');
    return [
      '**Claude Code:**',
      '',
      '```bash',
      `claude plugin marketplace add ${v.ownerRepo}`,
      `claude plugin install ${v.name}@${v.name}`,
      '```',
      '',
      'Inside a session you can also run `/plugin marketplace add` and `/plugin install`.',
    ].join('\n');
  },
};
