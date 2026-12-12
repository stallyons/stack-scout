// What the project already uses, read from its manifest files. Nothing here leaves the machine.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const json = (text) => { try { return JSON.parse(text); } catch { return {}; } };
const pairs = (text, re) => Object.fromEntries([...text.matchAll(re)].map((m) => [m[1], m[2] || '*']));

/** The lines of one TOML table. */
const section = (text, name) => text.split(/^(?=\[)/m).find((s) => s.startsWith(`[${name}]`)) || '';
const TOML = /^([\w.-]+)\s*=\s*(?:\{.*?version\s*=\s*)?["']?([^"'\s{]+)/gm;
const POM = /<dependency>\s*<groupId>([^<]+)<\/groupId>\s*<artifactId>([^<]+)<\/artifactId>(?:\s*<version>([^<]+))?/g;

const MANIFESTS = [
  { ecosystem: 'node', file: /^package\.json$/, uses: (t) => { const p = json(t); return { ...p.dependencies, ...p.devDependencies }; } },
  { ecosystem: 'php', file: /^composer\.json$/, uses: (t) => { const p = json(t); return { ...p.require, ...p['require-dev'] }; } },
  { ecosystem: 'go', file: /^go\.mod$/, uses: (t) => pairs(t, /^\s*(?:require\s+)?([\w.-]+\.[\w.-]+\/\S+)\s+(v\S+)/gm) },
  { ecosystem: 'dotnet', file: /\.(cs|fs|vb)proj$/, uses: (t) => pairs(t, /<PackageReference\s+Include="([^"]+)"(?:\s+Version="([^"]+)")?/g) },
  { ecosystem: 'python', file: /^(requirements[\w.-]*\.txt|Pipfile|setup\.(py|cfg))$/, uses: (t) => pairs(t, /^([A-Za-z][\w.-]*)(?:\[[^\]]*\])?[ \t]*((?:[=<>~!]=?|===)[ \t]*[^\s;#]+)?[ \t]*(?:[;#].*)?$/gm) },
  { ecosystem: 'python', file: /^pyproject\.toml$/, uses: (t) => ({ ...pairs(/^dependencies\s*=\s*\[([\s\S]*?)\]\s*$/m.exec(t)?.[1] || '', /["']([\w.-]+)(?:\[[^\]]*\])?\s*([^"']*)["']/g), ...pairs(section(t, 'tool.poetry.dependencies'), TOML) }) },
  { ecosystem: 'java', file: /^pom\.xml$/, uses: (t) => Object.fromEntries([...t.matchAll(POM)].map((m) => [`${m[1]}:${m[2]}`, m[3] || '*'])) },
  { ecosystem: 'java', file: /^build\.gradle(\.kts)?$/, uses: (t) => pairs(t, /["']([\w.-]+:[\w.-]+)(?::([\w.-]+))?["']/g) },
  { ecosystem: 'rust', file: /^Cargo\.toml$/, uses: (t) => pairs(section(t, 'dependencies'), TOML) },
  { ecosystem: 'ruby', file: /^Gemfile$/, uses: (t) => pairs(t, /^\s*gem\s+['"]([^'"]+)['"](?:\s*,\s*['"]([^'"]+)['"])?/gm) },
];
const SKIP = new Set(['node_modules', 'vendor', 'dist', 'build', 'target', 'bin', 'obj', 'venv']);
const DEPTH = 3; // deep enough for src/App/App.csproj and packages/api/package.json

function manifests(root, dir = root, depth = 0) {
  const found = [];
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (depth < DEPTH - 1 && !e.name.startsWith('.') && !SKIP.has(e.name)) found.push(...manifests(root, full, depth + 1));
    } else {
      const m = e.isFile() && MANIFESTS.find((x) => x.file.test(e.name));
      if (m) found.push({ ecosystem: m.ecosystem, file: path.relative(root, full).replaceAll('\\', '/'), uses: m.uses(readFileSync(full, 'utf8')) });
    }
  }
  return found;
}

export function profile(dir) {
  const found = manifests(dir);
  return { manifests: found, ecosystems: [...new Set(found.map((f) => f.ecosystem))], uses: [...new Set(found.flatMap((f) => Object.keys(f.uses)))] };
}
