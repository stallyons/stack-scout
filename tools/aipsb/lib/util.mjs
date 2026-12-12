// Small filesystem and string helpers. Zero dependencies, Windows-safe (path.join everywhere, LF writes).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const TOOL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export class AipsbError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'AipsbError';
    this.details = details;
  }
}

/** Convert an OS path to a forward-slash relative path. */
export function toPosix(p) {
  return p.split(path.sep).join('/');
}

/** Join forward-slash segments into an OS path under root. */
export function fromPosix(root, rel) {
  return path.join(root, ...rel.split('/'));
}

export function exists(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

export function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function readText(p) {
  return fs.readFileSync(p, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
}

export function readJson(p) {
  const text = readText(p);
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new AipsbError(`${p}: invalid JSON (${e.message})`);
  }
}

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

/** Normalise text to LF with exactly one trailing newline. */
export function lf(text) {
  const t = String(text).replace(/\r\n?/g, '\n');
  return t.endsWith('\n') ? t : t + '\n';
}

export function writeFile(p, content) {
  ensureDir(path.dirname(p));
  if (Buffer.isBuffer(content)) fs.writeFileSync(p, content);
  else fs.writeFileSync(p, lf(content), 'utf8');
}

export function jsonText(obj) {
  return JSON.stringify(obj, null, 2) + '\n';
}

export function sha256(content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(lf(content), 'utf8');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/** Bytes as they would be written to disk. */
export function toBytes(content) {
  return Buffer.isBuffer(content) ? content : Buffer.from(lf(content), 'utf8');
}

export function isTextBuffer(buf) {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return false;
  return true;
}

/**
 * Walk a directory and return relative posix paths of files.
 * Symlinks are reported in `links` and never followed.
 */
export function walk(root, { skip = [] } = {}) {
  const files = [];
  const links = [];
  const visit = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const e of entries) {
      const abs = path.join(dir, e.name);
      const rel = toPosix(path.relative(root, abs));
      if (skip.some((s) => rel === s || rel.startsWith(s + '/'))) continue;
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) {
        links.push(rel);
        continue;
      }
      if (st.isDirectory()) visit(abs);
      else if (st.isFile()) files.push(rel);
    }
  };
  if (isDir(root)) visit(root);
  return { files, links };
}

/** Remove empty parent directories of rel up to (not including) root. */
export function pruneEmptyDirs(root, rel) {
  let dir = path.dirname(fromPosix(root, rel));
  const stop = path.resolve(root);
  while (path.resolve(dir) !== stop && path.resolve(dir).startsWith(stop)) {
    try {
      if (fs.readdirSync(dir).length) return;
      fs.rmdirSync(dir);
    } catch {
      return;
    }
    dir = path.dirname(dir);
  }
}

export function copyDir(src, dest, { skip = [] } = {}) {
  const { files } = walk(src, { skip });
  for (const rel of files) {
    const from = fromPosix(src, rel);
    const to = fromPosix(dest, rel);
    ensureDir(path.dirname(to));
    fs.copyFileSync(from, to);
  }
  return files;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Find an executable on PATH (no shell). Returns the full path or null. */
export function which(cmd) {
  const exts = process.platform === 'win32' ? (process.env.PATHEXT || '.EXE;.CMD;.BAT;.COM').split(';') : [''];
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const d of dirs) {
    for (const ext of exts) {
      const p = path.join(d, cmd + ext.toLowerCase());
      const q = path.join(d, cmd + ext);
      for (const c of [p, q]) {
        try {
          if (fs.statSync(c).isFile()) return c;
        } catch {
          /* not here */
        }
      }
    }
  }
  return null;
}

export const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Shared name rule for skills, plugins and agents (platform-standards §5.3). */
export function checkName(name, what = 'name') {
  const errs = [];
  if (typeof name !== 'string' || !name) return [`${what} is missing`];
  if (name.length > 64) errs.push(`${what} "${name}" is longer than 64 characters`);
  if (!NAME_RE.test(name)) errs.push(`${what} "${name}" must match ^[a-z0-9]+(-[a-z0-9]+)*$ (lowercase letters, digits, single hyphens)`);
  if (/claude|anthropic/.test(name)) errs.push(`${what} "${name}" must not contain "claude" or "anthropic" (reserved by Anthropic)`);
  return errs;
}
