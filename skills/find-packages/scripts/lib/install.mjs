// Say the install command in the words of the tool the project already uses.
import { existsSync } from 'node:fs';
import path from 'node:path';

const TOOLS = [
  ['npm install ', [['pnpm-lock.yaml', 'pnpm add '], ['yarn.lock', 'yarn add '], ['bun.lock', 'bun add '], ['bun.lockb', 'bun add ']]],
  ['pip install ', [['uv.lock', 'uv add '], ['poetry.lock', 'poetry add '], ['Pipfile', 'pipenv install ']]],
];

export function installCommand(c, dir) {
  const [usual, others] = TOOLS.find(([prefix]) => c.install.startsWith(prefix)) || [];
  const own = others?.find(([file]) => existsSync(path.join(dir, file)))?.[1];
  return own ? own + c.install.slice(usual.length) : c.install;
}
