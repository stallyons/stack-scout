// Project config (aipsb.json): load, default, validate, and template variables.
import path from 'node:path';
import fs from 'node:fs';
import { AipsbError, readJson, exists, checkName, today, jsonText } from './util.mjs';
import { validateSchema, loadSchema } from './schema.mjs';
import { TARGET_IDS } from './targets/index.mjs';

export const CONFIG_FILE = 'aipsb.json';
export const SKILLS_KIND_TARGETS = ['agent-skills', 'claude'];

/** Walk up from dir to find aipsb.json. Returns the project root or null. */
export function findProjectRoot(dir) {
  let cur = path.resolve(dir);
  for (;;) {
    if (exists(path.join(cur, CONFIG_FILE))) return cur;
    const up = path.dirname(cur);
    if (up === cur) return null;
    cur = up;
  }
}

export function resolveProject(opt) {
  const start = opt ? path.resolve(opt) : process.cwd();
  const root = opt ? (exists(path.join(start, CONFIG_FILE)) ? start : null) : findProjectRoot(start);
  if (!root) throw new AipsbError(`no ${CONFIG_FILE} found ${opt ? `in ${start}` : `in ${start} or its parents`} (run "aipsb new plugin" first)`);
  return root;
}

/** Validate a raw config object. Returns error strings. */
export function checkConfig(cfg) {
  const errs = validateSchema(loadSchema('aipsb.schema.json'), cfg).map((e) => `aipsb.json ${e}`);
  if (typeof cfg?.name === 'string') errs.push(...checkName(cfg.name, 'aipsb.json name'));
  if (Array.isArray(cfg?.targets) && !cfg.targets.includes('agent-skills')) errs.push('aipsb.json targets must include "agent-skills" (always on)');
  return [...new Set(errs)];
}

export function loadConfig(root) {
  const file = path.join(root, CONFIG_FILE);
  const cfg = readJson(file);
  const errs = checkConfig(cfg);
  if (errs.length) throw new AipsbError(`invalid ${CONFIG_FILE}:\n  - ${errs.join('\n  - ')}`, errs);
  return normalizeConfig(cfg);
}

export function normalizeConfig(cfg) {
  const kind = cfg.kind || 'plugin';
  const targets = [...new Set(['agent-skills', ...(cfg.targets || (kind === 'skills' ? SKILLS_KIND_TARGETS : TARGET_IDS))])];
  targets.sort((a, b) => TARGET_IDS.indexOf(a) - TARGET_IDS.indexOf(b));
  return {
    ...cfg,
    kind,
    displayName: cfg.displayName || cfg.name,
    description: cfg.description || '',
    license: cfg.license || 'MIT',
    author: cfg.author || { name: 'unknown' },
    keywords: cfg.keywords || [],
    targets,
    claude: { versionStrategy: 'semver', ...(cfg.claude || {}) },
    codex: { category: 'Productivity', ...(cfg.codex || {}) },
  };
}

export function saveConfig(root, cfg) {
  fs.writeFileSync(path.join(root, CONFIG_FILE), jsonText(cfg), 'utf8');
}

/** Make a value safe to drop inside a JSON or YAML double-quoted string in a template. */
export function safe(v) {
  return String(v ?? '').replace(/\\/g, '/').replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}

/** Build the template variables of design §7 (plus a few extras, documented in docs/architecture.md). */
export function templateVars(cfg, extra = {}) {
  const repo = cfg.repository || '';
  const repoName = repo ? repo.replace(/\.git$/, '').split('/').filter(Boolean).pop() : cfg.name;
  const owner = repo ? (repo.replace(/\.git$/, '').split('/').filter(Boolean).slice(-2, -1)[0] || 'stallyons') : 'stallyons';
  const ownerRepo = `${owner}/${repoName}`;
  const v = {
    name: cfg.name,
    projectName: cfg.name,
    displayName: safe(cfg.displayName || cfg.name),
    description: safe(cfg.description),
    version: cfg.version || '0.1.0',
    license: cfg.license || 'MIT',
    year: String(new Date().getFullYear()),
    date: today(),
    owner,
    ownerRepo,
    repoName,
    repository: repo,
    homepage: cfg.homepage || repo,
    authorName: safe(cfg.author?.name || owner),
    authorUrl: cfg.author?.url || '',
    keywords: (cfg.keywords || []).map(safe).join(', '),
    kind: cfg.kind || 'plugin',
    isPlugin: (cfg.kind || 'plugin') === 'plugin',
    isSkills: cfg.kind === 'skills',
    aipsb: 'node tools/aipsb/bin/aipsb.mjs',
    ...extra,
  };
  for (const k of ['description', 'displayName']) if (k in extra) v[k] = safe(extra[k]);
  return v;
}
