// doctor: environment and project health. targets: the target catalogue.
import { which } from './util.mjs';
import { findProjectRoot, loadConfig } from './config.mjs';
import { computeOutputs, checkDrift } from './build.mjs';
import { TARGETS } from './targets/index.mjs';

export const EXTERNAL_TOOLS = [
  { tool: 'skills-ref', purpose: 'Agent Skills reference validator' },
  { tool: 'claude', purpose: 'Claude Code (claude plugin validate)' },
  { tool: 'agy', purpose: 'Antigravity CLI (agy plugin validate)' },
  { tool: 'hermes', purpose: 'Hermes Agent (hermes plugins validate)' },
  { tool: 'codex', purpose: 'OpenAI Codex CLI' },
  { tool: 'gemini', purpose: 'Gemini CLI' },
  { tool: 'copilot', purpose: 'GitHub Copilot CLI' },
  { tool: 'git', purpose: 'git' },
  { tool: 'npx', purpose: 'npx (skills CLI: npx skills add)' },
];

export function doctor(cwd, projectOpt) {
  const major = Number(process.versions.node.split('.')[0]);
  const result = {
    node: { version: process.versions.node, ok: major >= 20 },
    tools: EXTERNAL_TOOLS.map((t) => ({ ...t, path: which(t.tool) })),
    project: null,
  };
  const root = projectOpt || findProjectRoot(cwd);
  if (root) {
    try {
      const cfg = loadConfig(root);
      const out = computeOutputs(root, cfg);
      const drift = checkDrift(root, out);
      result.project = { root, name: cfg.name, version: cfg.version, targets: cfg.targets, buildErrors: out.errors, drift, ok: out.errors.length === 0 && drift.length === 0 };
    } catch (e) {
      result.project = { root, ok: false, error: e.message };
    }
  }
  result.ok = result.node.ok && (!result.project || result.project.ok);
  return result;
}

export function targetsInfo() {
  return TARGETS.map((t) => ({
    id: t.id,
    title: t.title,
    alwaysOn: Boolean(t.alwaysOn),
    emits: t.emits,
    schemas: t.schemas,
    validators: (t.validators || []).map((v) => v.tool),
    docs: t.docs,
  }));
}
