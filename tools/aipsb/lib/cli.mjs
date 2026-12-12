// aipsb command-line interface (design §5). Every command accepts --json and exits non-zero on failure.
import path from 'node:path';
import { AipsbError, readJson, TOOL_ROOT } from './util.mjs';
import { resolveProject, findProjectRoot } from './config.mjs';
import { build, checkDrift } from './build.mjs';
import { validateProject, lintSkill } from './validate.mjs';
import { release } from './release.mjs';
import { newPlugin, newSkill, addComponent } from './scaffold.mjs';
import { doctor, targetsInfo } from './doctor.mjs';
import { readSkillFolder } from './source.mjs';

const BOOLEAN_FLAGS = new Set(['json', 'strict', 'external', 'force', 'install-local', 'no-git', 'check', 'help', 'version', 'no-build', 'bootstrap']);

export function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      pos.push(...argv.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) flags[key] = a.slice(eq + 1);
      else if (BOOLEAN_FLAGS.has(key)) flags[key] = true;
      else {
        const v = argv[i + 1];
        if (v === undefined || v.startsWith('--')) throw new AipsbError(`option --${key} needs a value`);
        flags[key] = v;
        i++;
      }
    } else if (a === '-h') flags.help = true;
    else pos.push(a);
  }
  return { pos, flags };
}

export const USAGE = `aipsb - AI Plugin & Skill Builder

Usage:
  aipsb new plugin <name> --dir <target> [--targets a,b] [--description "..."] [--display-name "..."] [--skill <name>] [--bootstrap] [--no-git] [--force]
  aipsb new skill <name> [--dir <target>] [--description "..."]
  aipsb add bootstrap [<skill-name>] [--project <dir>]   (session-start skill, default using-<plugin>)
  aipsb add skill|agent|command|mcp|hook <name> [--project <dir>] [--target t] [--description "..."] [--url u | --command c --args a,b]
  aipsb build [--project <dir>] [--install-local] [--check] [--force]
  aipsb validate [--project <dir>] [--strict] [--external]
  aipsb release <major|minor|patch|x.y.z> [--project <dir>] [--strict]
  aipsb targets
  aipsb doctor [--project <dir>]
  aipsb lint-skill <path> [--strict]

Every command accepts --json. Docs: docs/cli.md`;

function printIssues(res, log) {
  for (const e of res.errors) log(`  error   ${e.file}: ${e.message}`);
  for (const w of res.warnings) log(`  warning ${w.file}: ${w.message}`);
}

/** Run the CLI. Returns { code, output } where output is the JSON result (for --json) or text. */
export async function run(argv, { cwd = process.cwd(), log = console.log, logErr = console.error } = {}) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (e) {
    logErr(`aipsb: ${e.message}`);
    return { code: 2 };
  }
  const { pos, flags } = parsed;
  const json = Boolean(flags.json);
  const emit = (obj, text) => {
    if (json) {
      // every JSON result carries ok, errors and warnings (builder skills rely on these three keys)
      const full = { ok: obj.ok ?? true, ...obj };
      if (!Array.isArray(full.errors)) full.errors = [];
      const ws = Array.isArray(obj.warnings) ? obj.warnings : obj.build?.warnings || [];
      full.warnings = ws.map((m) => (typeof m === 'string' ? { level: 'warning', file: 'build', message: m } : m));
      log(JSON.stringify(full, null, 2));
    }
    else if (text) log(text);
  };
  const project = () => (flags.project ? resolveProject(path.resolve(cwd, flags.project)) : resolveProjectFrom(cwd));
  const cmd = pos[0];
  try {
    if (flags.version) {
      const v = readJson(path.join(TOOL_ROOT, 'package.json')).version;
      emit({ ok: true, version: v }, v);
      return { code: 0 };
    }
    if (!cmd || flags.help || cmd === 'help') {
      emit({ ok: true, usage: USAGE }, USAGE);
      return { code: cmd || flags.help ? 0 : 1 };
    }
    switch (cmd) {
      case 'new': {
        const [, what, name] = pos;
        if (!name || !['plugin', 'skill'].includes(what)) throw new AipsbError('usage: aipsb new plugin|skill <name> [--dir <target>]');
        const o = {
          dir: flags.dir ? path.resolve(cwd, flags.dir) : path.resolve(cwd, name),
          targets: flags.targets,
          description: flags.description,
          displayName: flags['display-name'],
          skill: flags.skill,
          bootstrap: Boolean(flags.bootstrap),
          noGit: Boolean(flags['no-git']),
          force: Boolean(flags.force),
        };
        const res = what === 'plugin' ? newPlugin(name, o) : newSkill(name, o);
        emit({ ok: true, ...res }, `Created ${res.kind === 'skill-in-project' ? `skill ${name} in` : `${res.kind} project at`} ${res.root}\n  ${res.written.join('\n  ')}\nBuilt: ${res.build.written.length} written, ${res.build.unchanged.length} unchanged.${warnText(res.build.warnings)}`);
        return { code: 0 };
      }
      case 'add': {
        const [, kind, name] = pos;
        if (!kind || (!name && kind !== 'bootstrap')) throw new AipsbError('usage: aipsb add skill|agent|command|mcp|hook <name>, or aipsb add bootstrap [<skill-name>]');
        const res = addComponent(kind, name, {
          root: project(),
          target: flags.target,
          description: flags.description,
          url: flags.url,
          command: flags.command,
          args: flags.args,
          force: Boolean(flags.force),
          noBuild: Boolean(flags['no-build']),
        });
        emit({ ok: true, ...res }, `Added ${kind}${name ? ` ${name}` : ''}:\n  ${res.written.join('\n  ')}${res.build ? `\nBuilt: ${res.build.written.length} written.${warnText(res.build.warnings)}` : ''}`);
        return { code: 0 };
      }
      case 'build': {
        const root = project();
        if (flags.check) {
          const drift = checkDrift(root);
          emit({ ok: drift.length === 0, root, drift }, drift.length ? `Generated files are out of date:\n${drift.map((d) => `  ${d.path}: ${d.problem}`).join('\n')}\nRun "aipsb build".` : 'Generated files are up to date.');
          return { code: drift.length ? 1 : 0 };
        }
        const res = build(root, { installLocal: Boolean(flags['install-local']), force: Boolean(flags.force) });
        emit({ ok: true, root, ...res }, `Built ${root}: ${res.written.length} written, ${res.unchanged.length} unchanged, ${res.deleted.length} deleted${res.skipped.length ? `, ${res.skipped.length} skipped` : ''}.${warnText(res.warnings)}`);
        return { code: 0 };
      }
      case 'validate': {
        const root = project();
        const res = validateProject(root, { strict: Boolean(flags.strict), external: Boolean(flags.external) });
        if (json) emit({ root, ...res });
        else {
          log(`${res.ok ? 'PASS' : 'FAIL'} ${root} (${res.errors.length} errors, ${res.warnings.length} warnings)`);
          printIssues(res, log);
          for (const x of res.external) log(`  external ${x.status.padEnd(7)} ${x.command}${x.reason ? ` (${x.reason})` : ''}`);
        }
        return { code: res.ok ? 0 : 1 };
      }
      case 'release': {
        const bump = pos[1];
        if (!bump) throw new AipsbError('usage: aipsb release <major|minor|patch|x.y.z>');
        const res = release(project(), bump, { strict: Boolean(flags.strict), force: Boolean(flags.force) });
        if (json) emit({ ok: res.validation.ok, ...res });
        else {
          log(`Released ${res.from} -> ${res.to}. Changed: ${res.changed.join(', ')}. Rebuilt ${res.build.written.length} files.`);
          log(`Validation: ${res.validation.ok ? 'PASS' : 'FAIL'}`);
          printIssues(res.validation, log);
          log('No git operations were run. Commit, tag and publish when ready.');
        }
        return { code: res.validation.ok ? 0 : 1 };
      }
      case 'targets': {
        const info = targetsInfo();
        emit(
          { ok: true, targets: info },
          info
            .map((t) => `${t.id}${t.alwaysOn ? ' (always on)' : ''}: ${t.title}\n  emits: ${t.emits.join('\n         ')}\n  validators: ${t.validators.join(', ') || 'none documented (JSON Schema only)'}\n  docs: ${t.docs.join(' ')}`)
            .join('\n\n'),
        );
        return { code: 0 };
      }
      case 'doctor': {
        const res = doctor(cwd, flags.project ? path.resolve(cwd, flags.project) : null);
        if (json) emit(res);
        else {
          log(`node ${res.node.version} ${res.node.ok ? 'ok' : 'TOO OLD (need >= 20)'}`);
          for (const t of res.tools) log(`  ${t.path ? 'found  ' : 'missing'} ${t.tool.padEnd(10)} ${t.purpose}`);
          if (res.project) {
            log(`project ${res.project.root}: ${res.project.ok ? 'builds cleanly' : 'NOT clean'}`);
            if (res.project.error) log(`  ${res.project.error}`);
            for (const e of res.project.buildErrors || []) log(`  build error: ${e}`);
            for (const d of res.project.drift || []) log(`  drift: ${d.path} (${d.problem})`);
          } else log('no aipsb project in the current directory');
        }
        return { code: res.ok ? 0 : 1 };
      }
      case 'lint-skill': {
        if (!pos[1]) throw new AipsbError('usage: aipsb lint-skill <path-to-skill-folder>');
        const abs = path.resolve(cwd, pos[1]);
        const skill = readSkillFolder(abs);
        const issues = lintSkill(skill, { prefix: skill.name }).map((i) => (flags.strict && i.level === 'warning' && i.strict ? { ...i, level: 'error' } : i));
        const res = { ok: !issues.some((i) => i.level === 'error'), errors: issues.filter((i) => i.level === 'error'), warnings: issues.filter((i) => i.level === 'warning') };
        if (json) emit({ path: abs, ...res });
        else {
          log(`${res.ok ? 'PASS' : 'FAIL'} ${abs} (${res.errors.length} errors, ${res.warnings.length} warnings)`);
          printIssues(res, log);
        }
        return { code: res.ok ? 0 : 1 };
      }
      default:
        throw new AipsbError(`unknown command "${cmd}"\n\n${USAGE}`);
    }
  } catch (e) {
    if (json) log(JSON.stringify({ ok: false, error: e.message, details: e.details }, null, 2));
    else logErr(`aipsb: ${e.message}`);
    if (!(e instanceof AipsbError) && process.env.AIPSB_DEBUG) logErr(e.stack);
    return { code: 1 };
  }
}

function resolveProjectFrom(cwd) {
  const root = findProjectRoot(cwd);
  if (!root) throw new AipsbError(`no aipsb.json found in ${cwd} or its parents (run "aipsb new plugin" first, or pass --project)`);
  return root;
}

function warnText(ws) {
  return ws && ws.length ? `\nWarnings:\n  ${ws.join('\n  ')}` : '';
}
