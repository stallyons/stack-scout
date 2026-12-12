// stack-scout.md in the project: filters and sources people can edit, then every search with its decision.
// Only the two tables and the decision lines are read. Everything else people write is left alone.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SOURCES } from './sources/index.mjs';

export const FILE = 'stack-scout.md';

const whole = (min, max) => ({ read: (v) => (/^\d+$/.test(v) && +v >= min && +v <= max ? +v : undefined), say: `a whole number from ${min} to ${max}` });
const choice = (...words) => ({ read: (v) => (words.includes(v.toLowerCase()) ? v.toLowerCase() : undefined), say: words.map((w) => `"${w}"`).join(' or ') });
const months = { read: (v) => { const m = /^(\d+)\s*months?$/i.exec(v); return m ? +m[1] : undefined; }, say: 'a number of months, for example "24 months"' };

const FILTERS = [
  { key: 'results', name: 'Results shown', start: '10', type: whole(1, 10), about: 'At most this many recommendations (1 to 10)' },
  { key: 'minFit', name: 'Minimum fit', start: '2', type: whole(0, 5), about: 'Leave out anything that fits the need less than this (0 to 5)' },
  { key: 'maxMonths', name: 'Last update within', start: '24 months', type: months, about: 'Leave out anything not updated for longer' },
  { key: 'copyleft', name: 'Copyleft licences', start: 'show', type: choice('show', 'weak', 'hide'), about: 'show: all. weak: only LGPL, MPL, EPL and similar, which leave your own code alone. hide: none' },
  { key: 'unknownLicence', name: 'Unknown licences', start: 'show', type: choice('show', 'hide'), about: 'Things whose licence no source could confirm: show or hide' },
];
const USE = choice('yes', 'no');

const row = (cells) => `| ${cells.join(' | ')} |`;
const plain = (cell) => cell.replace(/[*`_]/g, '').trim();
const cellsOf = (line) => line.trim().split('|').slice(1, -1).map(plain);

const fresh = () => `# Stack Scout

Settings and search history of the \`find-packages\` skill ([Stack Scout](https://github.com/stallyons/stack-scout)). Edit the Value and Use columns and the next search obeys them. Notes you add anywhere in this file are kept. Archived, abandoned and closed-source candidates are always left out.

## Filters

${row(['Filter', 'Value', 'What it does'])}
${row(['---', '---', '---'])}
${FILTERS.map((f) => row([f.name, f.start, f.about])).join('\n')}

## Sources

${sourceTable(() => 'yes')}

## Searches
`;
const PLURAL = { package: 'packages', repo: 'repositories', image: 'Docker images', skill: 'agent skills', plugin: 'agent plugins', mcp: 'MCP servers' };
function sourceRow(s, use = 'yes') {
  return row([s.name, s.kinds.map((k) => PLURAL[k]).join(', ') + (s.ecosystem ? ` (${s.ecosystem})` : ''), use]);
}

const sourceTable = (use) => [row(['Source', 'Finds', 'Use']), row(['---', '---', '---']), ...SOURCES.map((s) => sourceRow(s, use(s)))].join('\n');

/** Read the file if there is one. The returned object is the only way the rest of the code sees it. */
export function openScoutFile(dir) {
  const file = path.join(dir, FILE);
  const raw = existsSync(file) ? readFileSync(file, 'utf8') : null;
  const eol = raw?.includes('\r\n') ? '\r\n' : '\n';
  let text = raw === null ? null : raw.replaceAll('\r\n', '\n');

  const setting = (name, type, start) => {
    const line = text?.split('\n').find((l) => l.trim().startsWith('|') && cellsOf(l)[0]?.toLowerCase() === plain(name).toLowerCase());
    if (!line) return type.read(start);
    const cells = cellsOf(line);
    const value = type === USE ? cells.at(-1) : cells[1];
    const read = type.read(value);
    if (read === undefined) throw new Error(`${FILE}: "${name}" is set to "${value}", but it must be ${type.say}`);
    return read;
  };
  const save = () => writeFileSync(file, text.replaceAll('\n', eol));

  return {
    /** "results shown 10, minimum fit 2, ..." */
    describe: () => FILTERS.map((f) => `${f.name.toLowerCase()} ${setting(f.name, f.type, f.start)}${f.type === months ? ' months' : ''}`).join(', '),
    sourceTable: () => sourceTable((s) => setting(s.name, USE, 'yes')),
    filters: Object.fromEntries(FILTERS.map((f) => [f.key, setting(f.name, f.type, f.start)])),
    uses: (source) => setting(source.name, USE, 'yes') === 'yes',

    /** Returns true when the file was made now. */
    create() {
      if (text !== null) return false;
      text = fresh();
      save();
      return true;
    },

    /** Newest first. Reporting the same search again replaces its entry. */
    addSearch({ id, date, need, body }) {
      text ??= fresh();
      const entry = `### ${date}: ${need}\n\n${body}\n\nDecision: pending (search ${id})\n`;
      const old = entries(text).find((e) => e.text.includes(`search ${id})`));
      if (old) text = text.slice(0, old.start) + entry + notes(old.text) + text.slice(old.start + old.text.trimEnd().length + 1);
      else {
        if (!/^## Searches *$/m.test(text)) text = `${text.trimEnd()}\n\n## Searches\n`;
        const first = entries(text)[0]?.start;
        if (first !== undefined) text = `${text.slice(0, first)}${entry}\n${text.slice(first)}`;
        else text = text.replace(/^## Searches *\n((?:(?!## ).*\n?)*)/m, (section) => `${section.trimEnd()}\n\n${entry}${text.endsWith(section) ? '' : '\n'}`);
      }
      save();
    },

    /** A decision can be changed: the line names the search it belongs to. */
    decide(id, date, { what, note }) {
      const line = new RegExp(`^Decision: .*search ${id}\\).*$`, 'm');
      if (!line.test(text || '')) throw new Error(`${FILE} has no entry for search ${id}. Run \`report\` for it first.`);
      text = text.replace(line, () => `Decision: ${what} (${date}, search ${id})${note ? `. ${note}` : ''}`);
      save();
    },

    /** "2026-12-12: need -> decision", newest first. */
    decisions: () => entries(text || '').map((e) => {
      const made = /^Decision: (?!pending)(.*)$/m.exec(e.text)?.[1];
      return made && `${e.text.split('\n')[0].slice(4)} -> ${made}`;
    }).filter(Boolean),
  };
}

/** What people wrote inside an entry: everything the script did not. */
function notes(entry) {
  const own = entry.split('\n').slice(1).filter((l) => !/^(\||Searched |Decision: )/.test(l)).join('\n').trim();
  return own ? `\n${own}\n` : '';
}

/** Search entries: from a "### 2026-..." heading to the next heading. */
function entries(text) {
  return [...text.matchAll(/^### \d{4}-\d\d-\d\d: .*\n(?:(?!#{1,3} ).*(?:\n|$))*/gm)].map((m) => ({ start: m.index, text: m[0] }));
}
