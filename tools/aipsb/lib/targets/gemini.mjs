// Gemini CLI extension (legacy; superseded by Antigravity): gemini-extension.json, GEMINI.md, commands/*.toml, hooks/hooks.json.
// Docs: https://geminicli.com/docs/extensions/reference/ , https://geminicli.com/docs/cli/custom-commands/
import { hasMcp, json, MD_HEADER, HASH_HEADER, bootstrapSkill, toolMap } from './shared.mjs';

/** ${PLUGIN_ROOT}/a/b -> ${extensionPath}${/}a${/}b */
function mapGemini(s, warn) {
  if (typeof s !== 'string') return s;
  if (s.includes('${PLUGIN_DATA}')) warn();
  const i = s.indexOf('${PLUGIN_ROOT}');
  if (i === -1) return s;
  const before = s.slice(0, i);
  const after = s.slice(i + '${PLUGIN_ROOT}'.length).split('/').join('${/}');
  return `${before}\${extensionPath}${after}`;
}

function tomlString(s) {
  return JSON.stringify(String(s));
}

function tomlMultiline(s) {
  const body = String(s).replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"');
  return `"""\n${body}"""`;
}

export function commandToml(cmd) {
  const desc = cmd.fm.data?.description;
  const prompt = (cmd.fm.body || '').trim().replace(/\$ARGUMENTS/g, '{{args}}') + '\n';
  const lines = [HASH_HEADER(cmd.file)];
  if (desc) lines.push(`description = ${tomlString(desc)}`);
  lines.push(`prompt = ${tomlMultiline(prompt)}`);
  return lines.join('\n') + '\n';
}

export default {
  id: 'gemini',
  title: 'Gemini CLI extension (legacy)',
  docs: ['https://geminicli.com/docs/extensions/reference/', 'https://geminicli.com/docs/extensions/releasing/', 'https://geminicli.com/docs/cli/custom-commands/'],
  emits: [
    'gemini-extension.json',
    'GEMINI.md (from src/context.md; a hand-written GEMINI.md is kept)',
    'commands/<name>.toml (from src/commands)',
    'hooks/hooks.json (from src/hooks/gemini/hooks.json; collides with claude hooks)',
  ],
  validators: [],
  schemas: { 'gemini-extension.json': 'gemini/extension.schema.json' },
  soft: ['GEMINI.md'],
  emit(model) {
    const { cfg } = model;
    const files = {};
    const warnings = [];
    const m = { name: cfg.name, version: cfg.version };
    if (cfg.description) m.description = cfg.description;
    if (hasMcp(model)) {
      let warned = false;
      const warn = () => {
        if (!warned) warnings.push('gemini: no ${PLUGIN_DATA} equivalent is documented for extensions; the placeholder is written unchanged');
        warned = true;
      };
      const servers = {};
      for (const [id, s] of Object.entries(model.mcp)) {
        if (s.type === 'http') servers[id] = { httpUrl: s.url, ...(s.headers ? { headers: s.headers } : {}) };
        else {
          const o = { command: s.command };
          if (s.args) o.args = s.args.map((a) => mapGemini(a, warn));
          if (s.env) o.env = Object.fromEntries(Object.entries(s.env).map(([k, v]) => [k, mapGemini(v, warn)]));
          if (s.cwd) o.cwd = mapGemini(s.cwd, warn);
          servers[id] = o;
        }
      }
      m.mcpServers = servers;
    }
    // GEMINI.md is the extension's context file, loaded every session: the bootstrap rides on it through @-includes.
    const boot = bootstrapSkill(model);
    const parts = [];
    if (model.context) parts.push(model.context.trimEnd());
    if (boot) {
      parts.push(`@./skills/${boot.name}/SKILL.md`);
      if (toolMap(model, 'gemini')) parts.push(`@./skills/${boot.name}/references/gemini-tools.md`);
    }
    if (parts.length) {
      m.contextFileName = 'GEMINI.md';
      files['GEMINI.md'] = `${MD_HEADER(boot ? `src/context.md and the ${boot.name} skill` : 'src/context.md')}\n\n${parts.join('\n\n')}\n`;
    }
    files['gemini-extension.json'] = json(m);
    for (const c of model.commands) files[`commands/${c.name}.toml`] = commandToml(c);
    if (model.hooks.gemini) files['hooks/hooks.json'] = json(model.hooks.gemini);
    return { files, warnings };
  },
  install(v) {
    return ['**Gemini CLI:**', '', '```bash', `gemini extensions install https://github.com/${v.ownerRepo}`, '```'].join('\n');
  },
};
