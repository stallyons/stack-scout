// Every source Stack Scout can ask. To add one: write it next to its neighbours and list it here.
import { go, npm, nuget, packagist, rubygems } from './packages.mjs';
import { docker, github } from './code.mjs';
import { claudePlugins, mcpRegistry, skillsSh } from './agents.mjs';

export const SOURCES = [npm, packagist, go, nuget, rubygems, github, docker, skillsSh, claudePlugins, mcpRegistry];
export const ECOSYSTEMS = [...new Set(SOURCES.map((s) => s.ecosystem).filter(Boolean))];
export const KINDS = [...new Set(SOURCES.flatMap((s) => s.kinds))];
export const sourceById = (id) => SOURCES.find((s) => s.id === id);
