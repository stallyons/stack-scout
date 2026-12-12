// Release: bump aipsb.json, package.json and every skill's metadata.version, add a CHANGELOG section,
// then rebuild (which rewrites every emitted manifest) and validate. No git operations.
import path from 'node:path';
import { loadConfig, saveConfig } from './config.mjs';
import { readSource } from './source.mjs';
import { setMetadataValue } from './frontmatter.mjs';
import { build } from './build.mjs';
import { validateProject } from './validate.mjs';
import { AipsbError, readJson, readText, exists, writeFile, jsonText, today } from './util.mjs';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

export function bumpVersion(current, bump) {
  if (SEMVER.test(bump)) return bump;
  const m = SEMVER.exec(current);
  if (!m) throw new AipsbError(`current version "${current}" is not SemVer`);
  let [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const pre = Boolean(m[4]);
  if (bump === 'major') return pre && min === 0 && pat === 0 ? `${maj}.0.0` : `${maj + 1}.0.0`;
  if (bump === 'minor') return pre && pat === 0 ? `${maj}.${min}.0` : `${maj}.${min + 1}.0`;
  if (bump === 'patch') return pre ? `${maj}.${min}.${pat}` : `${maj}.${min}.${pat + 1}`;
  throw new AipsbError(`release needs major, minor, patch or an x.y.z version, got "${bump}"`);
}

function compare(a, b) {
  const pa = a.split(/[-+]/)[0].split('.').map(Number);
  const pb = b.split(/[-+]/)[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** Insert a Keep a Changelog section for version. Unreleased notes move under it. */
export function changelogWithRelease(text, version, date = today()) {
  const heading = `## [${version}] - ${date}`;
  if (text.includes(`## [${version}]`)) return text;
  const lines = text.split('\n');
  const ui = lines.findIndex((l) => /^## \[Unreleased\]/i.test(l));
  if (ui !== -1) {
    let end = lines.findIndex((l, i) => i > ui && /^## /.test(l));
    if (end === -1) end = lines.length;
    const notes = lines.slice(ui + 1, end).filter((l, i, arr) => !(l.trim() === '' && (i === 0 || i === arr.length - 1)));
    const body = notes.some((l) => l.trim()) ? notes : ['### Changed', '- Version bump.'];
    lines.splice(ui + 1, end - ui - 1, '', heading, ...body, '');
    return lines.join('\n');
  }
  const first = lines.findIndex((l) => /^## /.test(l));
  const block = [heading, '### Changed', '- Version bump.', ''];
  if (first === -1) return `${text.replace(/\n*$/, '\n\n')}${block.join('\n')}\n`;
  lines.splice(first, 0, ...block);
  return lines.join('\n');
}

export function release(root, bump, opts = {}) {
  const cfg = loadConfig(root);
  const next = bumpVersion(cfg.version, bump);
  if (compare(next, cfg.version) < 0 && !opts.force) throw new AipsbError(`new version ${next} is lower than ${cfg.version} (use --force to allow)`);
  const raw = readJson(path.join(root, 'aipsb.json'));
  raw.version = next;
  saveConfig(root, raw);
  const changed = ['aipsb.json'];

  const pkg = path.join(root, 'package.json');
  if (exists(pkg)) {
    const p = readJson(pkg);
    if (p.version !== undefined) {
      p.version = next;
      writeFile(pkg, jsonText(p));
      changed.push('package.json');
    }
  }
  const model = readSource(root, { ...cfg, version: next });
  for (const s of model.skills) {
    if (s.text === null || s.fm?.error || !s.fm?.hasFrontmatter) continue;
    const file = path.join(s.abs, 'SKILL.md');
    const updated = setMetadataValue(s.text, 'version', next);
    if (updated !== s.text) {
      writeFile(file, updated);
      changed.push(`${s.dir}/SKILL.md`);
    }
  }
  const cl = path.join(root, 'CHANGELOG.md');
  const before = exists(cl) ? readText(cl) : '# Changelog\n\n## [Unreleased]\n';
  writeFile(cl, changelogWithRelease(before, next));
  changed.push('CHANGELOG.md');

  const report = build(root, { force: opts.force });
  const validation = validateProject(root, { strict: Boolean(opts.strict) });
  return { from: cfg.version, to: next, changed, build: report, validation };
}
