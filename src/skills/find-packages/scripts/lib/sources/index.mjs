// Every source Stack Scout can ask. To add one: write it next to its neighbours and list it here.
import { crates, go, maven, npm, nuget, packagist, rubygems } from './packages.mjs';
import { pypi } from './pypi.mjs';
import { docker, github } from './code.mjs';
import { claudePlugins, githubPlugins, mcpRegistry, skillsSh } from './agents.mjs';
import { awesome, awesomeMcp, bestOfJs, openAlternative, selfhosted } from './curated.mjs';

export const SOURCES = [
  npm, packagist, pypi, go, nuget, maven, rubygems, crates,
  github, docker, skillsSh, claudePlugins, githubPlugins, mcpRegistry,
  awesome, selfhosted, openAlternative, bestOfJs, awesomeMcp,
];
export const ECOSYSTEMS = [...new Set(SOURCES.map((s) => s.ecosystem).filter(Boolean))];
export const KINDS = [...new Set(SOURCES.flatMap((s) => s.kinds))];
export const sourceById = (id) => SOURCES.find((s) => s.id === id);
