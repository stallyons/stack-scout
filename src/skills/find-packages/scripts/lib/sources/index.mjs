// Every source Stack Scout can ask. To add one: write it next to its neighbours and list it here.
import { npm, packagist } from './packages.mjs';

export const SOURCES = [npm, packagist];
export const ECOSYSTEMS = [...new Set(SOURCES.map((s) => s.ecosystem).filter(Boolean))];
export const sourceById = (id) => SOURCES.find((s) => s.id === id);
