// "Free" means an open-source licence. Identifiers follow https://spdx.org/licenses/.
const PERMISSIVE = ['MIT', 'MIT-0', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'Zlib', 'Unlicense', 'CC0-1.0', 'BSL-1.0', 'PostgreSQL',
  'Python-2.0', 'PSF-2.0', 'Ruby', 'PHP-3.01', 'Artistic-2.0', 'NCSA', 'WTFPL', 'BlueOak-1.0.0', 'UPL-1.0', 'HPND', 'X11', 'MulanPSL-2.0', 'Unicode-3.0', 'OFL-1.1', 'MS-PL', 'CC-BY-4.0', 'AFL-3.0', 'ECL-2.0'];
const COPYLEFT = ['GPL-2.0', 'GPL-3.0', 'AGPL-3.0', 'LGPL-2.1', 'LGPL-3.0', 'LGPL-2.0', 'MPL-2.0', 'MPL-1.1', 'EPL-1.0', 'EPL-2.0', 'CDDL-1.0', 'CDDL-1.1', 'EUPL-1.2', 'EUPL-1.1', 'OSL-3.0', 'MS-RL', 'CC-BY-SA-4.0', 'CECILL-2.1'];
// These ask for changes to the library itself, not for the code that uses it.
const WEAK = /^(LGPL|MPL|EPL|CDDL|MS-RL)/;
const CLOSED = /^(UNLICENSED|PROPRIETARY|COMMERCIAL|BUSL|SSPL|ELASTIC|CC-BY-NC|CC-BY-ND|FSL|POLYFORM|COMMONS-CLAUSE|CONFLUENT|RSAL)/i;
const ALIAS = { 'APACHE': 'Apache-2.0', 'APACHE2': 'Apache-2.0', 'APACHE-2': 'Apache-2.0', 'APACHE-LICENSE-2.0': 'Apache-2.0', 'APACHE-LICENSE-VERSION-2.0': 'Apache-2.0', 'APACHE-SOFTWARE-LICENSE': 'Apache-2.0',
  'MIT-LICENSE': 'MIT', 'THE-MIT-LICENSE': 'MIT', 'EXPAT': 'MIT', 'BSD': 'BSD-3-Clause', 'NEW-BSD': 'BSD-3-Clause', 'BSD-LICENSE': 'BSD-3-Clause', 'GPLV2': 'GPL-2.0', 'GPLV3': 'GPL-3.0', 'AGPLV3': 'AGPL-3.0', 'LGPLV3': 'LGPL-3.0', 'GPL-2': 'GPL-2.0', 'GPL-3': 'GPL-3.0' };
const BY_NAME = new Map([...PERMISSIVE, ...COPYLEFT].map((id) => [id.toUpperCase(), id]));

// Licence names people write by hand, such as "GNU GPL v3".
const FAMILIES = [['AGPL', /\bAGPL|AFFERO/i], ['LGPL', /\bLGPL|LESSER|LIBRARY GENERAL PUBLIC/i], ['GPL', /\bGPL|GENERAL PUBLIC/i], ['MPL', /\bMPL|MOZILLA PUBLIC/i]];
const RANK = { open: 0, copyleft: 1, unknown: 2, closed: 3 };
const NAMES = Object.keys(RANK);

function one(text) {
  const key = text.trim().replace(/[,\s]+/g, '-').replace(/-(only|or-later)$/i, '').replace(/\+$/, '').toUpperCase();
  const id = BY_NAME.get(key) || ALIAS[key];
  if (id) return { id, rank: COPYLEFT.includes(id) ? RANK.copyleft : RANK.open };
  if (CLOSED.test(key)) return { id: null, rank: RANK.closed };
  const family = FAMILIES.find(([, re]) => re.test(text))?.[0];
  const version = /\d(?:\.\d)?/.exec(text)?.[0];
  return family ? { id: version ? `${family}-${version.includes('.') ? version : `${version}.0`}` : family, rank: RANK.copyleft } : { id: null, rank: RANK.unknown };
}

/** Reads "(MIT OR Apache-2.0) AND GPL-3.0". With OR the user may pick, so the most open choice counts; with AND all apply, so the strictest counts. */
function read(tokens) {
  const strictest = (a, b) => (b.rank > a.rank ? b : a);
  const mostOpen = (a, b) => (b.rank < a.rank ? b : a);
  const term = () => {
    if (tokens[0] !== '(') return one(tokens.shift() ?? '');
    tokens.shift();
    const inner = choice();
    if (tokens[0] === ')') tokens.shift();
    return inner;
  };
  const all = () => { let r = term(); while (tokens[0] === 'AND') { tokens.shift(); r = strictest(r, term()); } return r; };
  const choice = () => { let r = all(); while (tokens[0] === 'OR') { tokens.shift(); r = mostOpen(r, all()); } return r; };
  return choice();
}

/**
 * "(MIT OR GPL-3.0-only)" -> { status: 'open', label: 'MIT' }. status: open | copyleft | unknown | closed.
 * `strong` copyleft can reach the code that uses the library.
 */
export function licence(value) {
  const tokens = String(value ?? '').split(/(\(|\)|\s+(?:OR|AND)\s+|\s*\/\s*)/i).map((t) => t.trim()).filter(Boolean).map((t) => (/^(or|\/)$/i.test(t) ? 'OR' : /^and$/i.test(t) ? 'AND' : t));
  const { id, rank } = read(tokens);
  const status = NAMES[rank];
  return { strong: status === 'copyleft' && !WEAK.test(id), status, label: status === 'copyleft' ? `${id} (copyleft)` : id || 'licence unknown' };
}
