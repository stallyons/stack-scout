// new plugin / new skill / add <component>: create source files from templates and vendor the CLI.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { AipsbError, TOOL_ROOT, checkName, exists, isDir, writeFile, jsonText, readJson, copyDir, which } from './util.mjs';
import { renderTemplate, templatesDir } from './render.mjs';
import { CONFIG_FILE, SKILLS_KIND_TARGETS, loadConfig, normalizeConfig, templateVars, checkConfig } from './config.mjs';
import { TARGET_IDS, TARGET_BY_ID } from './targets/index.mjs';
import { build } from './build.mjs';

export const VENDOR_DIR = 'tools/aipsb';
export const DEFAULT_AUTHOR = { name: 'Stallyons Technologies', url: 'https://github.com/stallyons' };

export function titleCase(name) {
  return name
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function assertName(name, what) {
  const errs = checkName(name, what);
  if (errs.length) throw new AipsbError(errs.join('; '));
}

function prepareDir(dir, force) {
  if (exists(dir)) {
    if (!isDir(dir)) throw new AipsbError(`${dir} exists and is not a directory`);
    if (fs.readdirSync(dir).length && !force) throw new AipsbError(`${dir} is not empty (use --force to write into it anyway)`);
  }
  fs.mkdirSync(dir, { recursive: true });
}

function parseTargets(list, kind) {
  if (!list) return kind === 'skills' ? [...SKILLS_KIND_TARGETS] : [...TARGET_IDS];
  const ids = String(list)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const id of ids) if (!TARGET_BY_ID[id]) throw new AipsbError(`unknown target "${id}" (known: ${TARGET_IDS.join(', ')})`);
  return [...new Set(['agent-skills', ...ids])].sort((a, b) => TARGET_IDS.indexOf(a) - TARGET_IDS.indexOf(b));
}

/** Copy the CLI (bin, lib, schemas, templates, LICENSE) into <project>/tools/aipsb so the project builds on its own. */
export function vendorTool(root) {
  const dest = path.join(root, ...VENDOR_DIR.split('/'));
  if (path.resolve(dest) === path.resolve(TOOL_ROOT)) return [];
  const copied = [];
  for (const d of ['bin', 'lib', 'schemas']) copied.push(...copyDir(path.join(TOOL_ROOT, d), path.join(dest, d)).map((f) => `${d}/${f}`));
  const tdir = templatesDir();
  if (isDir(tdir)) copied.push(...copyDir(tdir, path.join(dest, 'templates')).map((f) => `templates/${f}`));
  for (const f of ['LICENSE', 'package.json']) {
    const p = path.join(TOOL_ROOT, f);
    if (exists(p)) {
      fs.copyFileSync(p, path.join(dest, f));
      copied.push(f);
    }
  }
  return copied;
}

function installSection(cfg, vars) {
  return cfg.targets
    .filter((id) => cfg.kind === 'plugin' || SKILLS_KIND_TARGETS.includes(id))
    .map((id) => TARGET_BY_ID[id].install(vars))
    .join('\n\n');
}

function targetsList(cfg) {
  return cfg.targets.map((id) => `- \`${id}\`: ${TARGET_BY_ID[id].title}`).join('\n');
}

export function projectVars(cfg, extra = {}) {
  const norm = normalizeConfig(cfg);
  const base = templateVars(norm, extra);
  base.installSection = installSection(norm, base);
  base.targetsList = targetsList(norm);
  return base;
}

function writeProjectFiles(root, cfg, { context }) {
  const vars = projectVars(cfg);
  const files = {
    'README.md': 'project/README.md.tmpl',
    'CHANGELOG.md': 'project/CHANGELOG.md.tmpl',
    LICENSE: 'project/LICENSE.tmpl',
    'SECURITY.md': 'project/SECURITY.md.tmpl',
    '.gitignore': 'project/gitignore.tmpl',
    '.github/workflows/validate.yml': 'project/github/validate.yml.tmpl',
    '.gitattributes': 'project/gitattributes.tmpl',
  };
  if (context) files['src/context.md'] = 'project/context.md.tmpl';
  const written = [];
  for (const [out, tpl] of Object.entries(files)) {
    writeFile(path.join(root, ...out.split('/')), renderTemplate(tpl, vars));
    written.push(out);
  }
  // Placeholder icon (Claude, Cursor and Antigravity listings need one); validate --strict asks for a real one.
  const icon = path.join(templatesDir(), 'project', 'assets', 'icon.png');
  if (exists(icon) && !exists(path.join(root, 'assets', 'icon.png'))) {
    fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
    fs.copyFileSync(icon, path.join(root, 'assets', 'icon.png'));
    written.push('assets/icon.png');
  }
  return written;
}

/** aipsb add bootstrap [skill]: a skill injected at the start of every session, plus per-agent tool mappings. */
export function writeBootstrap(root, cfg, skillName) {
  const name = skillName || `using-${cfg.name}`.slice(0, 64).replace(/-+$/, '');
  assertName(name, 'bootstrap skill name');
  if (cfg.kind !== 'plugin') throw new AipsbError('a bootstrap skill needs kind "plugin" (hooks and adapters do not exist for a skills repo)');
  if (cfg.bootstrap?.skill && cfg.bootstrap.skill !== name) throw new AipsbError(`aipsb.json already names "${cfg.bootstrap.skill}" as the bootstrap skill`);
  const dir = path.join(root, 'src', 'skills', name);
  if (exists(dir)) throw new AipsbError(`src/skills/${name} already exists`);
  const vars = projectVars(cfg, { skillName: name });
  const written = [];
  writeFile(path.join(dir, 'SKILL.md'), renderTemplate('bootstrap/SKILL.md.tmpl', vars));
  written.push(`src/skills/${name}/SKILL.md`);
  writeFile(path.join(dir, 'evals', 'evals.json'), renderTemplate('bootstrap/evals/evals.json.tmpl', vars));
  written.push(`src/skills/${name}/evals/evals.json`);
  const refDir = path.join(templatesDir(), 'bootstrap', 'references');
  for (const f of isDir(refDir) ? fs.readdirSync(refDir).sort() : []) {
    writeFile(path.join(dir, 'references', f), renderTemplate(`bootstrap/references/${f}`, vars));
    written.push(`src/skills/${name}/references/${f}`);
  }
  const raw = readJson(path.join(root, CONFIG_FILE));
  raw.bootstrap = { skill: name };
  writeFile(path.join(root, CONFIG_FILE), jsonText(raw));
  written.push(`${CONFIG_FILE} (bootstrap.skill = "${name}")`);
  return written;
}

const CLAUDE_EVENTS = ['SessionStart', 'SessionEnd', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest', 'Notification', 'Stop', 'SubagentStart', 'SubagentStop', 'PreCompact'];
const CAMEL_EVENTS = ['sessionStart', 'sessionEnd', 'userPromptSubmitted', 'preToolUse', 'postToolUse', 'errorOccurred', 'stop', 'beforeShellExecution', 'afterFileEdit', 'beforeSubmitPrompt'];
const TOOL_EVENTS = ['PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest'];

/** Match "session-start", "session_start" or "sessionstart" to the canonical event name. */
function canonicalEvent(name, known) {
  const key = String(name).replace(/[-_\s]/g, '').toLowerCase();
  return known.find((e) => e.toLowerCase() === key) || null;
}

function hookScriptStub(event) {
  return `// Hook script for the ${event} event (created by "aipsb add hook"). Runs with Node 20 or newer.
// The agent sends the event as JSON on stdin. What you print and the exit code decide what happens:
//   exit 0            continue (for SessionStart and UserPromptSubmit, JSON on stdout can add context)
//   exit 2 + stderr   block the action (PreToolUse, UserPromptSubmit, Stop) and show stderr to the agent
// Reference: https://code.claude.com/docs/en/hooks
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  let event = {};
  try {
    event = JSON.parse(input || '{}');
  } catch {
    process.exit(0); // never break the session on bad input
  }
  void event; // REPLACE: inspect event (tool_name, tool_input, ...) and act; delete this line.
  process.exit(0);
});
`;
}

function baseConfig(kind, name, o) {
  const displayName = o.displayName || titleCase(name);
  const cfg = {
    $schema: `./${VENDOR_DIR}/schemas/aipsb.schema.json`,
    kind,
    name,
    displayName,
    description: o.description || (kind === 'plugin' ? `${displayName}, an agent plugin with skills for every major coding agent.` : `${displayName}, a collection of portable agent skills.`),
    version: '0.1.0',
    license: 'MIT',
    author: { ...DEFAULT_AUTHOR },
    repository: `https://github.com/stallyons/${name}`,
    homepage: `https://github.com/stallyons/${name}`,
    keywords: [],
    targets: parseTargets(o.targets, kind),
  };
  if (cfg.targets.includes('claude')) cfg.claude = { versionStrategy: 'semver' };
  const errs = checkConfig(cfg);
  if (errs.length) throw new AipsbError(errs.join('; '));
  return cfg;
}

function maybeGit(root, o) {
  if (o.noGit || o.git === false) return false;
  const git = which('git');
  if (!git) return false;
  const r = spawnSync(git, ['init', '-q'], { cwd: root });
  return r.status === 0;
}

/** aipsb new plugin <name> --dir <target> */
export function newPlugin(name, o = {}) {
  assertName(name, 'plugin name');
  const root = path.resolve(o.dir || name);
  prepareDir(root, o.force);
  const cfg = baseConfig('plugin', name, o);
  writeFile(path.join(root, CONFIG_FILE), jsonText(cfg));
  const vendored = vendorTool(root);
  const written = [CONFIG_FILE, ...writeProjectFiles(root, cfg, { context: true })];
  const skillName = o.skill || name;
  written.push(...writeSkill(root, skillName, { description: o.skillDescription, cfg }));
  if (o.bootstrap) written.push(...writeBootstrap(root, cfg, typeof o.bootstrap === 'string' ? o.bootstrap : undefined));
  const report = build(root, { force: o.force });
  const git = maybeGit(root, o);
  return { root, kind: 'plugin', written, vendored: vendored.length, build: report, git };
}

/** aipsb new skill <name> [--dir]: inside a project adds src/skills/<name>; otherwise creates a standalone skills repo. */
export function newSkill(name, o = {}) {
  assertName(name, 'skill name');
  const root = path.resolve(o.dir || name);
  if (exists(path.join(root, CONFIG_FILE))) {
    const written = writeSkill(root, name, { description: o.description, cfg: loadConfig(root) });
    const report = build(root, { force: o.force });
    return { root, kind: 'skill-in-project', written, build: report };
  }
  prepareDir(root, o.force);
  const base = path.basename(root).toLowerCase();
  const repoName = checkName(base).length ? name : base;
  const cfg = baseConfig('skills', repoName, { ...o, description: o.repoDescription, displayName: o.displayName });
  writeFile(path.join(root, CONFIG_FILE), jsonText(cfg));
  const vendored = vendorTool(root);
  const written = [CONFIG_FILE, ...writeProjectFiles(root, cfg, { context: false })];
  written.push(...writeSkill(root, name, { description: o.description, cfg }));
  const report = build(root, { force: o.force });
  const git = maybeGit(root, o);
  return { root, kind: 'skills', written, vendored: vendored.length, build: report, git };
}

function defaultSkillDescription(name) {
  const t = titleCase(name);
  return `${t} for this project. Use when the user asks for ${t.toLowerCase()} or mentions ${name}. Not for unrelated general questions.`;
}

export function writeSkill(root, name, { description, cfg }) {
  assertName(name, 'skill name');
  const dir = path.join(root, 'src', 'skills', name);
  if (exists(dir)) throw new AipsbError(`src/skills/${name} already exists`);
  const vars = projectVars(cfg, { name, displayName: titleCase(name), description: description || defaultSkillDescription(name), skillName: name });
  const files = {
    'SKILL.md': 'skill/SKILL.md.tmpl',
    'evals/triggers.json': 'skill/evals/triggers.json.tmpl',
    'evals/evals.json': 'skill/evals/evals.json.tmpl',
    'references/README.md': 'skill/references/README.md.tmpl',
  };
  const written = [];
  for (const [out, tpl] of Object.entries(files)) {
    writeFile(path.join(dir, ...out.split('/')), renderTemplate(tpl, vars));
    written.push(`src/skills/${name}/${out}`);
  }
  return written;
}

/** aipsb add skill|agent|command|mcp|hook <name> */
export function addComponent(kind, name, o = {}) {
  const root = o.root;
  const cfg = loadConfig(root);
  let written = [];
  const vars = (extra) => projectVars(cfg, { displayName: titleCase(name), ...extra, name });
  if (kind === 'skill') written = writeSkill(root, name, { description: o.description, cfg });
  else if (kind === 'agent' || kind === 'command') {
    assertName(name, `${kind} name`);
    const rel = `src/${kind}s/${name}.md`;
    const abs = path.join(root, ...rel.split('/'));
    if (exists(abs)) throw new AipsbError(`${rel} already exists`);
    const desc = o.description || (kind === 'agent' ? `${titleCase(name)} subagent. Use when a task needs ${titleCase(name).toLowerCase()}.` : `Run ${titleCase(name).toLowerCase()} on the given input.`);
    writeFile(abs, renderTemplate(`${kind}/${kind}.md.tmpl`, vars({ description: desc })));
    written = [rel];
  } else if (kind === 'mcp') {
    if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new AipsbError('MCP server id may use letters, digits, "-" and "_" only');
    const rel = 'src/mcp/servers.json';
    const abs = path.join(root, 'src', 'mcp', 'servers.json');
    const current = exists(abs) ? readJson(abs) : {};
    if (name in current) throw new AipsbError(`MCP server "${name}" already exists in ${rel}`);
    let entry;
    if (o.url) entry = { type: 'http', url: o.url };
    else if (o.command) entry = { type: 'stdio', command: o.command, ...(o.args ? { args: String(o.args).split(',').map((s) => s.trim()) } : {}) };
    else {
      const rendered = JSON.parse(renderTemplate('mcp/servers.json.tmpl', vars({})));
      entry = rendered[name] || Object.values(rendered)[0];
    }
    current[name] = entry;
    writeFile(abs, jsonText(current));
    written = [rel];
  } else if (kind === 'hook') {
    const target = o.target || 'claude';
    if (!TARGET_BY_ID[target]) throw new AipsbError(`unknown target "${target}"`);
    const camel = target === 'copilot' || target === 'cursor';
    const known = camel ? CAMEL_EVENTS : CLAUDE_EVENTS;
    const event = canonicalEvent(name, known) || (o.force ? name : null);
    if (!event) throw new AipsbError(`unknown ${target} hook event "${name}". Known: ${known.join(', ')} (use --force for a newer event)`);
    const script = event.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    const scriptRel = `scripts/hooks/${script}.mjs`;
    const rel = `src/hooks/${target}/hooks.json`;
    const abs = path.join(root, 'src', 'hooks', target, 'hooks.json');
    const current = exists(abs) ? readJson(abs) : null;
    let addition;
    if (target === 'claude') addition = JSON.parse(renderTemplate('hook/claude.hooks.json.tmpl', vars({ event, script, matcher: TOOL_EVENTS.includes(event) ? 'Write|Edit' : '' })));
    else if (camel) addition = { version: 1, hooks: { [event]: [{ type: 'command', command: `node ./${scriptRel}` }] } };
    else addition = { hooks: { [event]: [{ type: 'command', command: `node ./${scriptRel}` }] } };
    const merged = current || { ...addition, hooks: {} };
    merged.hooks = merged.hooks || {};
    for (const [ev, list] of Object.entries(addition.hooks || {})) merged.hooks[ev] = [...(merged.hooks[ev] || []), ...list];
    writeFile(abs, jsonText(merged));
    written = [rel];
    const scriptAbs = path.join(root, ...scriptRel.split('/'));
    if (!exists(scriptAbs)) {
      writeFile(scriptAbs, hookScriptStub(event));
      written.push(scriptRel);
    }
    if (target !== 'claude') written.push(`(note: check the ${target} hook format in docs/platforms/${target}.md)`);
  } else if (kind === 'bootstrap') {
    written = writeBootstrap(root, cfg, name);
  } else throw new AipsbError(`add: unknown component "${kind}" (skill, agent, command, mcp, hook, bootstrap)`);
  const report = o.noBuild ? null : build(root, { force: o.force });
  return { root, kind, written, build: report };
}
