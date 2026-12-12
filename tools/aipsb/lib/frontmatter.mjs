// Minimal YAML-subset parser for SKILL.md / agent / command frontmatter.
// Supported: `key: value` scalars (plain, "double", 'single'), block scalars (| |- |+ > >- >+),
// full-line and trailing comments, and ONE level of nested map (e.g. `metadata:`).
// Anything else (lists, flow collections, anchors, tags, deeper nesting, multi-line quotes) is an error,
// because the Agent Skills spec needs nothing more and anything more is a portability risk.

export class FrontmatterError extends Error {
  constructor(message, line) {
    super(line ? `frontmatter line ${line}: ${message}` : message);
    this.name = 'FrontmatterError';
    this.line = line;
  }
}

/** Split a Markdown document into { hasFrontmatter, raw, body, bodyStartLine }. */
export function splitFrontmatter(text) {
  const src = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  if (!src.startsWith('---\n') && src !== '---') return { hasFrontmatter: false, raw: '', body: src, bodyStartLine: 1 };
  const lines = src.split('\n');
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---' || lines[i] === '...') {
      return {
        hasFrontmatter: true,
        raw: lines.slice(1, i).join('\n'),
        body: lines.slice(i + 1).join('\n'),
        bodyStartLine: i + 2,
      };
    }
  }
  throw new FrontmatterError('frontmatter starts with --- but has no closing --- line');
}

const KEY_RE = /^([A-Za-z0-9_][A-Za-z0-9_.-]*)\s*:(?:\s+(.*)|)$/;

function stripTrailingComment(s) {
  // only for plain scalars: " #" starts a comment
  const i = s.search(/\s#/);
  return i === -1 ? s : s.slice(0, i);
}

function parseDoubleQuoted(s, lineNo) {
  let out = '';
  let i = 1;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '"') break;
    if (c === '\\') {
      const n = s[++i];
      const map = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '/': '/', '0': '\0', b: '\b', f: '\f', ' ': ' ' };
      if (n in map) out += map[n];
      else if (n === 'u') {
        out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16));
        i += 4;
      } else throw new FrontmatterError(`unsupported escape \\${n}`, lineNo);
    } else out += c;
  }
  if (i >= s.length) throw new FrontmatterError('unterminated double-quoted string (multi-line quoted strings are not supported; use a > block)', lineNo);
  const rest = s.slice(i + 1).trim();
  if (rest && !rest.startsWith('#')) throw new FrontmatterError(`unexpected text after quoted string: ${rest}`, lineNo);
  return out;
}

function parseSingleQuoted(s, lineNo) {
  let out = '';
  let i = 1;
  for (; i < s.length; i++) {
    if (s[i] === "'") {
      if (s[i + 1] === "'") {
        out += "'";
        i++;
        continue;
      }
      break;
    }
    out += s[i];
  }
  if (i >= s.length) throw new FrontmatterError('unterminated single-quoted string', lineNo);
  const rest = s.slice(i + 1).trim();
  if (rest && !rest.startsWith('#')) throw new FrontmatterError(`unexpected text after quoted string: ${rest}`, lineNo);
  return out;
}

function parsePlain(s, lineNo) {
  const v = stripTrailingComment(s).trim();
  if (v === '') return null;
  if (/^[[{]/.test(v)) throw new FrontmatterError('flow collections ([...] or {...}) are not supported; use a quoted string', lineNo);
  if (/^[&*!%@`]/.test(v)) throw new FrontmatterError(`unsupported YAML syntax at "${v[0]}" (anchors, aliases, tags); quote the value`, lineNo);
  if (/^- /.test(v) || v === '-') throw new FrontmatterError('lists are not supported in frontmatter', lineNo);
  if (/:\s/.test(v) || v.endsWith(':')) throw new FrontmatterError('plain value contains ": "; wrap the value in double quotes', lineNo);
  if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true';
  if (/^(null|~)$/i.test(v)) return null;
  if (/^[-+]?(\d+|\d*\.\d+)([eE][-+]?\d+)?$/.test(v)) return Number(v);
  return v;
}

function parseValue(s, lineNo) {
  if (s.startsWith('"')) return parseDoubleQuoted(s, lineNo);
  if (s.startsWith("'")) return parseSingleQuoted(s, lineNo);
  return parsePlain(s, lineNo);
}

function readBlock(lines, start, header, parentIndent, lineOffset) {
  const m = /^([|>])([+-]?)(\d?)\s*(#.*)?$/.exec(header);
  if (!m) throw new FrontmatterError(`bad block scalar header "${header}"`, start + lineOffset);
  const [, style, chomp] = m;
  const body = [];
  let indent = null;
  let i = start + 1;
  for (; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') {
      body.push('');
      continue;
    }
    const ind = line.length - line.trimStart().length;
    if (/^\t/.test(line)) throw new FrontmatterError('tabs are not allowed for indentation', i + lineOffset);
    if (indent === null) {
      if (ind <= parentIndent) break;
      indent = ind;
    }
    if (ind < indent) break;
    body.push(line.slice(indent));
  }
  // trailing blank lines belong to chomping (the empty string after a final newline is not a blank line)
  if (i === lines.length && body.length && body[body.length - 1] === '') body.pop();
  let trailing = 0;
  while (body.length && body[body.length - 1] === '') {
    body.pop();
    trailing++;
  }
  let text;
  if (style === '|') text = body.join('\n');
  else {
    text = '';
    for (let k = 0; k < body.length; k++) {
      const cur = body[k];
      if (k === 0) {
        text = cur;
        continue;
      }
      const prev = body[k - 1];
      if (cur === '') text += '\n';
      else if (prev === '' || /^\s/.test(cur) || /^\s/.test(prev)) text += (prev === '' ? '' : '\n') + cur;
      else text += ' ' + cur;
    }
  }
  if (chomp === '-') {
    /* strip */
  } else if (chomp === '+') text += '\n'.repeat(trailing + 1);
  else if (text !== '') text += '\n';
  return { value: text, next: i };
}

/**
 * Parse frontmatter text. Returns { data, keys:[{key, line}] }.
 * `allowNested` lists keys that may hold a one-level map (default: metadata only).
 */
export function parseYamlSubset(raw, { allowNested = ['metadata'], lineOffset = 2 } = {}) {
  const lines = String(raw).split('\n');
  const data = {};
  const keyLines = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const ln = i + lineOffset;
    if (line.trim() === '' || /^\s*#/.test(line)) {
      i++;
      continue;
    }
    if (/^\s/.test(line)) throw new FrontmatterError('unexpected indentation (only one nested map such as metadata: is supported)', ln);
    const m = KEY_RE.exec(line);
    if (!m) throw new FrontmatterError(`expected "key: value", got "${line}"`, ln);
    const key = m[1];
    const rest = (m[2] ?? '').trim();
    if (Object.prototype.hasOwnProperty.call(data, key)) throw new FrontmatterError(`duplicate key "${key}"`, ln);
    keyLines[key] = ln;
    if (rest === '' || rest.startsWith('#')) {
      // nested map or empty value
      const children = {};
      let j = i + 1;
      let childIndent = null;
      for (; j < lines.length; j++) {
        const cl = lines[j];
        if (cl.trim() === '' || /^\s*#/.test(cl)) continue;
        const ind = cl.length - cl.trimStart().length;
        if (ind === 0) break;
        if (/^\t/.test(cl)) throw new FrontmatterError('tabs are not allowed for indentation', j + lineOffset);
        if (!allowNested.includes(key)) throw new FrontmatterError(`"${key}" cannot hold a nested map (only ${allowNested.join(', ')} may)`, j + lineOffset);
        if (childIndent === null) childIndent = ind;
        if (ind !== childIndent) throw new FrontmatterError(`nesting deeper than one level is not supported under "${key}"`, j + lineOffset);
        const cm = KEY_RE.exec(cl.trim());
        if (!cm) {
          if (/^-\s/.test(cl.trim())) throw new FrontmatterError(`lists are not supported (under "${key}")`, j + lineOffset);
          throw new FrontmatterError(`expected "key: value" under "${key}", got "${cl.trim()}"`, j + lineOffset);
        }
        const ck = cm[1];
        const cr = (cm[2] ?? '').trim();
        if (Object.prototype.hasOwnProperty.call(children, ck)) throw new FrontmatterError(`duplicate key "${key}.${ck}"`, j + lineOffset);
        if (cr === '' || cr.startsWith('#')) {
          // a child with nothing after it would open a second level
          const nxt = lines.slice(j + 1).find((x) => x.trim() !== '' && !/^\s*#/.test(x));
          if (nxt && nxt.length - nxt.trimStart().length > childIndent) throw new FrontmatterError(`nesting deeper than one level is not supported under "${key}.${ck}"`, j + lineOffset);
          children[ck] = null;
        } else if (/^[|>]/.test(cr)) {
          const b = readBlock(lines, j, cr, childIndent, lineOffset);
          children[ck] = b.value;
          j = b.next - 1;
        } else children[ck] = parseValue(cr, j + lineOffset);
      }
      data[key] = Object.keys(children).length ? children : null;
      i = j;
      continue;
    }
    if (/^[|>]/.test(rest)) {
      const b = readBlock(lines, i, rest, 0, lineOffset);
      data[key] = b.value;
      i = b.next;
      continue;
    }
    data[key] = parseValue(rest, ln);
    i++;
  }
  return { data, keyLines };
}

/** Parse a Markdown file with frontmatter. */
export function parseFrontmatter(text, opts) {
  const parts = splitFrontmatter(text);
  if (!parts.hasFrontmatter) return { ...parts, data: null, keyLines: {} };
  const { data, keyLines } = parseYamlSubset(parts.raw, opts);
  return { ...parts, data, keyLines };
}

/** Serialise one scalar value as YAML (JSON-compatible quoting is valid YAML). */
export function yamlScalar(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  return JSON.stringify(v); // arrays and objects as flow (JSON is valid YAML)
}

/** Serialise a plain object as block YAML (maps, arrays, scalars). */
export function toYaml(obj, indent = 0) {
  const pad = ' '.repeat(indent);
  let out = '';
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out += `${pad}${k}:\n${toYaml(v, indent + 2)}`;
    } else if (Array.isArray(v)) {
      if (!v.length) {
        out += `${pad}${k}: []\n`;
        continue;
      }
      out += `${pad}${k}:\n`;
      for (const item of v) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const inner = toYaml(item, indent + 4).replace(/^\s+/, '');
          out += `${pad}  - ${inner}`;
        } else out += `${pad}  - ${yamlScalar(item)}\n`;
      }
    } else out += `${pad}${k}: ${yamlScalar(v)}\n`;
  }
  return out;
}

/** Append extra keys to an existing frontmatter block, keeping the original text and comments. */
export function addFrontmatterKeys(text, extra) {
  const parts = splitFrontmatter(text);
  if (!parts.hasFrontmatter) throw new FrontmatterError('file has no frontmatter');
  const add = Object.entries(extra)
    .map(([k, v]) => `${k}: ${yamlScalar(v)}`)
    .join('\n');
  return `---\n${parts.raw}${parts.raw ? '\n' : ''}${add}\n---\n${parts.body}`;
}

/**
 * Set metadata.<key> in frontmatter text, editing in place so comments survive.
 * Adds a metadata block when missing.
 */
export function setMetadataValue(text, key, value) {
  const parts = splitFrontmatter(text);
  if (!parts.hasFrontmatter) throw new FrontmatterError('file has no frontmatter');
  const lines = parts.raw.split('\n');
  const mi = lines.findIndex((l) => /^metadata\s*:\s*(#.*)?$/.test(l));
  const newLine = (ind) => `${' '.repeat(ind)}${key}: ${JSON.stringify(value)}`;
  if (mi === -1) {
    lines.push('metadata:', newLine(2));
  } else {
    let j = mi + 1;
    let ind = 2;
    let done = false;
    for (; j < lines.length; j++) {
      const l = lines[j];
      if (l.trim() === '' || /^\s*#/.test(l)) continue;
      if (!/^\s/.test(l)) break;
      ind = l.length - l.trimStart().length;
      const re = new RegExp(`^\\s+${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`);
      if (re.test(l)) {
        const comment = /\s+#.*$/.exec(l.replace(/"[^"]*"|'[^']*'/g, (s) => 'x'.repeat(s.length)));
        lines[j] = newLine(ind) + (comment ? l.slice(comment.index) : '');
        done = true;
        break;
      }
    }
    if (!done) lines.splice(mi + 1, 0, newLine(ind));
  }
  return `---\n${lines.join('\n')}\n---\n${parts.body}`;
}
