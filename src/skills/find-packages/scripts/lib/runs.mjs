// A search is kept in the cache folder so that later commands can refer to it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const file = (env, id) => path.join(env.cacheDir, 'runs', `${id}.json`);

export function saveRun(env, run) {
  mkdirSync(path.dirname(file(env, run.id)), { recursive: true });
  writeFileSync(file(env, run.id), JSON.stringify(run));
}

export function loadRun(env, id) {
  if (!/^[a-z0-9-]+$/.test(id || '')) throw new Error('Give the run id that `search` printed: --run <id>');
  try {
    return JSON.parse(readFileSync(file(env, id), 'utf8'));
  } catch {
    throw new Error(`No search with id ${id} is stored here. Run \`search\` again.`);
  }
}
