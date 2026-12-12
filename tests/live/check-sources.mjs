// Asks every source one real question over the network and fails when one gives nothing usable.
// Run: node tests/live/check-sources.mjs [source id ...]
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';
import path from 'node:path';
import { http } from '../../src/skills/find-packages/scripts/lib/http.mjs';
import { SOURCES } from '../../src/skills/find-packages/scripts/lib/sources/index.mjs';

const QUESTIONS = { maven: 'jwt', docker: 'postgres', 'mcp-registry': 'postgres', 'awesome-mcp': 'postgres', selfhosted: 'google analytics', openalternative: 'google analytics', 'skills-sh': 'code review', 'claude-plugins': 'code review', 'github-plugins': 'code review' };
const only = process.argv.slice(2);
const web = http({ fetch, now: () => new Date(), vars: process.env, cacheDir: mkdtempSync(path.join(tmpdir(), 'stack-scout-live-')) });
let failed = 0;
for (const source of SOURCES.filter((s) => !only.length || only.includes(s.id))) {
  const question = QUESTIONS[source.id] || 'pdf';
  const started = Date.now();
  try {
    const found = await source.search(web, question, { ecosystems: ['php', 'node', 'python', 'go', 'dotnet', 'java', 'ruby', 'rust'], kinds: ['repo'] });
    const usable = found.filter((c) => c.name && c.url && c.install);
    if (!usable.length) throw new Error('answered, but with nothing usable');
    if (source.signal && !usable.some((c) => c.popularity > 0)) throw new Error('answered without popularity');
    console.log(`ok    ${source.name}: ${usable.length} for "${question}", first ${usable[0].name} (${Date.now() - started} ms)`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${source.name}: ${e.message}`);
  }
}
console.log(failed ? `${failed} source(s) failed` : 'All sources answered');
process.exitCode = failed ? 1 : 0;
