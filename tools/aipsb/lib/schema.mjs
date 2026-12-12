// Tiny JSON Schema checker: a subset of draft 2020-12, enough for the bundled schemas.
// Supported: type, const, enum, pattern, minLength, maxLength, minimum, maximum, minItems, maxItems,
// uniqueItems, items, properties, required, additionalProperties, propertyNames, not, oneOf, anyOf,
// allOf, $ref (local "#/..." pointers only), $defs/definitions. Annotations ($id, title, description,
// $comment, format, examples, default) are ignored.
import fs from 'node:fs';
import path from 'node:path';
import { TOOL_ROOT } from './util.mjs';

const SUPPORTED = new Set([
  '$schema', '$id', '$comment', '$defs', 'definitions', '$ref', 'title', 'description', 'format', 'examples', 'default',
  'type', 'const', 'enum', 'pattern', 'minLength', 'maxLength', 'minimum', 'maximum', 'minItems', 'maxItems', 'uniqueItems',
  'items', 'properties', 'required', 'additionalProperties', 'propertyNames', 'not', 'oneOf', 'anyOf', 'allOf',
]);

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function typeMatches(v, t) {
  const actual = typeOf(v);
  if (t === 'number') return actual === 'number' || actual === 'integer';
  return actual === t;
}

function resolveRef(root, ref) {
  if (!ref.startsWith('#')) throw new Error(`schema: only local $ref is supported, got ${ref}`);
  const parts = ref.slice(1).split('/').filter(Boolean).map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur = root;
  for (const p of parts) {
    cur = cur?.[p];
    if (cur === undefined) throw new Error(`schema: unresolved $ref ${ref}`);
  }
  return cur;
}

function fmt(p) {
  return p === '' ? '(root)' : p;
}

function check(schema, value, at, root, errors) {
  if (schema === true || schema === undefined) return;
  if (schema === false) {
    errors.push(`${fmt(at)}: not allowed`);
    return;
  }
  for (const k of Object.keys(schema)) {
    if (!SUPPORTED.has(k)) throw new Error(`schema: unsupported keyword "${k}"`);
  }
  if (schema.$ref) check(resolveRef(root, schema.$ref), value, at, root, errors);
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(`${fmt(at)}: expected ${types.join(' or ')}, got ${typeOf(value)}`);
      return;
    }
  }
  if ('const' in schema && JSON.stringify(value) !== JSON.stringify(schema.const)) errors.push(`${fmt(at)}: must equal ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) errors.push(`${fmt(at)}: must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(', ')}`);
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && [...value].length < schema.minLength) errors.push(`${fmt(at)}: shorter than ${schema.minLength} characters`);
    if (schema.maxLength !== undefined && [...value].length > schema.maxLength) errors.push(`${fmt(at)}: longer than ${schema.maxLength} characters`);
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${fmt(at)}: "${value}" does not match ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${fmt(at)}: below minimum ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${fmt(at)}: above maximum ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${fmt(at)}: needs at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${fmt(at)}: allows at most ${schema.maxItems} items`);
    if (schema.uniqueItems) {
      const seen = new Set(value.map((v) => JSON.stringify(v)));
      if (seen.size !== value.length) errors.push(`${fmt(at)}: items must be unique`);
    }
    if (schema.items && typeof schema.items === 'object') value.forEach((v, i) => check(schema.items, v, `${at}[${i}]`, root, errors));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const r of schema.required || []) if (!(r in value)) errors.push(`${fmt(at)}: missing required property "${r}"`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      const child = at ? `${at}.${k}` : k;
      if (schema.propertyNames) {
        const sub = [];
        check(schema.propertyNames, k, child, root, sub);
        if (sub.length) errors.push(`${child}: property name not allowed`);
      }
      if (k in props) check(props[k], v, child, root, errors);
      else if (schema.additionalProperties === false) errors.push(`${child}: unknown property (not allowed by the schema)`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') check(schema.additionalProperties, v, child, root, errors);
    }
  }
  if (schema.allOf) for (const s of schema.allOf) check(s, value, at, root, errors);
  if (schema.anyOf) {
    const ok = schema.anyOf.some((s) => {
      const e = [];
      check(s, value, at, root, e);
      return e.length === 0;
    });
    if (!ok) errors.push(`${fmt(at)}: does not match any allowed form`);
  }
  if (schema.oneOf) {
    const results = schema.oneOf.map((s) => {
      const e = [];
      check(s, value, at, root, e);
      return e;
    });
    const n = results.filter((e) => e.length === 0).length;
    if (n !== 1) {
      if (n === 0) {
        const best = results.reduce((a, b) => (b.length < a.length ? b : a));
        errors.push(`${fmt(at)}: does not match exactly one allowed form (closest: ${best.slice(0, 3).join('; ')})`);
      } else errors.push(`${fmt(at)}: matches more than one allowed form`);
    }
  }
  if (schema.not) {
    const e = [];
    check(schema.not, value, at, root, e);
    if (e.length === 0) errors.push(`${fmt(at)}: matches a forbidden form`);
  }
}

/** Validate value against schema. Returns an array of error strings (empty = valid). */
export function validateSchema(schema, value) {
  const errors = [];
  check(schema, value, '', schema, errors);
  return errors;
}

const cache = new Map();
/** Load a bundled schema by relative path under schemas/ (e.g. "claude/plugin.schema.json"). */
export function loadSchema(rel, schemasDir = path.join(TOOL_ROOT, 'schemas')) {
  const p = path.join(schemasDir, ...rel.split('/'));
  if (!cache.has(p)) cache.set(p, JSON.parse(fs.readFileSync(p, 'utf8')));
  return cache.get(p);
}
