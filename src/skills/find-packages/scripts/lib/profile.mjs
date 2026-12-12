// What the project already uses, read from its manifest files. Nothing here leaves the machine.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const json = (text) => { try { return JSON.parse(text); } catch { return {}; } };

const MANIFESTS = [
  { ecosystem: 'node', file: 'package.json', uses: (t) => { const p = json(t); return { ...p.dependencies, ...p.devDependencies }; } },
  { ecosystem: 'php', file: 'composer.json', uses: (t) => { const p = json(t); return { ...p.require, ...p['require-dev'] }; } },
];

export function profile(dir) {
  const found = [];
  for (const m of MANIFESTS) {
    const file = path.join(dir, m.file);
    if (existsSync(file)) found.push({ ecosystem: m.ecosystem, file: m.file, uses: m.uses(readFileSync(file, 'utf8')) });
  }
  return { manifests: found, ecosystems: [...new Set(found.map((f) => f.ecosystem))] };
}
