// Template renderer: {{var}} substitution and {{#if var}}…{{/if}} (nestable) are the only logic.
// Unknown {{tokens}} are left untouched, so target syntax such as Gemini's {{args}} survives.
// Missing template files fall back to the built-in copies in fallbacks.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { TOOL_ROOT } from './util.mjs';
import { FALLBACKS } from './fallbacks.mjs';

export function templatesDir() {
  if (process.env.AIPSB_TEMPLATES_DIR) return path.resolve(process.env.AIPSB_TEMPLATES_DIR);
  return path.join(TOOL_ROOT, 'templates');
}

function truthy(v) {
  if (Array.isArray(v)) return v.length > 0;
  return v !== undefined && v !== null && v !== false && v !== '' && v !== 0;
}

/** Render a template string with vars. */
export function render(tpl, vars) {
  const src = String(tpl).replace(/\r\n?/g, '\n');
  // Resolve #if blocks innermost-first so nesting works.
  const IF = /\{\{#if\s+([A-Za-z_][A-Za-z0-9_]*)\s*\}\}((?:(?!\{\{#if\s)[\s\S])*?)\{\{\/if\}\}/;
  let out = src;
  let guard = 0;
  while (IF.test(out)) {
    out = out.replace(IF, (_, name, body) => (truthy(vars[name]) ? body : ''));
    if (++guard > 10000) throw new Error('template: too many {{#if}} blocks');
  }
  if (/\{\{#if\s|\{\{\/if\}\}/.test(out)) throw new Error('template: unbalanced {{#if}} / {{/if}}');
  return out.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (m, name) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) return m;
    const v = vars[name];
    return v === undefined || v === null ? '' : Array.isArray(v) ? v.join(', ') : String(v);
  });
}

/**
 * Load a template by its path under templates/ (e.g. "skill/SKILL.md.tmpl").
 * Returns { text, source: "file" | "fallback" }.
 */
export function loadTemplate(rel) {
  const p = path.join(templatesDir(), ...rel.split('/'));
  if (fs.existsSync(p)) return { text: fs.readFileSync(p, 'utf8'), source: 'file' };
  if (!(rel in FALLBACKS)) throw new Error(`no template "${rel}" and no built-in fallback`);
  return { text: FALLBACKS[rel], source: 'fallback' };
}

export function renderTemplate(rel, vars) {
  return render(loadTemplate(rel).text, vars);
}
