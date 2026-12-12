// Read a project's neutral src/ tree into one model that every emitter consumes.
import fs from 'node:fs';
import path from 'node:path';
import { readText, readJson, walk, isDir, exists, fromPosix, AipsbError } from './util.mjs';
import { parseFrontmatter } from './frontmatter.mjs';

function safeParse(text, opts) {
  try {
    return { ...parseFrontmatter(text, opts), error: null };
  } catch (e) {
    return { data: null, body: '', raw: '', hasFrontmatter: false, keyLines: {}, error: e.message };
  }
}

function readSkill(root, dirRel) {
  const abs = fromPosix(root, dirRel);
  const name = dirRel.split('/').pop();
  const { files, links } = walk(abs);
  const mdPath = path.join(abs, 'SKILL.md');
  const text = exists(mdPath) ? readText(mdPath) : null;
  return { name, dir: dirRel, abs, files, links, text, fm: text === null ? null : safeParse(text) };
}

export function listDirs(abs) {
  if (!isDir(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function listFiles(abs, ext) {
  if (!isDir(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(ext))
    .map((e) => e.name)
    .sort();
}

export function readSource(root, cfg) {
  const src = path.join(root, 'src');
  const model = { root, cfg, skills: [], overlays: {}, agents: [], commands: [], mcp: null, hooks: {}, context: null, icon: false, problems: [] };
  for (const d of listDirs(path.join(src, 'skills'))) model.skills.push(readSkill(root, `src/skills/${d}`));

  for (const t of listDirs(path.join(src, 'overlays'))) {
    model.overlays[t] = {};
    for (const f of listFiles(path.join(src, 'overlays', t), '.json')) {
      try {
        model.overlays[t][f.replace(/\.json$/, '')] = readJson(path.join(src, 'overlays', t, f));
      } catch (e) {
        model.problems.push({ file: `src/overlays/${t}/${f}`, message: e.message });
      }
    }
  }
  for (const f of listFiles(path.join(src, 'agents'), '.md')) {
    const text = readText(path.join(src, 'agents', f));
    model.agents.push({ name: f.replace(/\.md$/, ''), file: `src/agents/${f}`, text, fm: safeParse(text, { allowNested: [] }) });
  }
  for (const f of listFiles(path.join(src, 'commands'), '.md')) {
    const text = readText(path.join(src, 'commands', f));
    model.commands.push({ name: f.replace(/\.md$/, ''), file: `src/commands/${f}`, text, fm: safeParse(text, { allowNested: [] }) });
  }
  const mcpFile = path.join(src, 'mcp', 'servers.json');
  if (exists(mcpFile)) {
    try {
      model.mcp = readJson(mcpFile);
    } catch (e) {
      model.problems.push({ file: 'src/mcp/servers.json', message: e.message });
    }
  }
  for (const t of listDirs(path.join(src, 'hooks'))) {
    const f = path.join(src, 'hooks', t, 'hooks.json');
    if (exists(f)) {
      try {
        model.hooks[t] = readJson(f);
      } catch (e) {
        model.problems.push({ file: `src/hooks/${t}/hooks.json`, message: e.message });
      }
    }
  }
  const ctx = path.join(src, 'context.md');
  if (exists(ctx)) model.context = readText(ctx);
  model.icon = exists(path.join(root, 'assets', 'icon.png'));
  return model;
}

/** Read a single skill folder outside a project (lint-skill). */
export function readSkillFolder(abs) {
  if (!isDir(abs)) throw new AipsbError(`${abs} is not a directory`);
  const root = path.dirname(abs);
  return readSkill(root, path.basename(abs));
}
