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

function one(text) {
  const key = text.trim().replace(/[,\s]+/g, '-').replace(/-(only|or-later)$/i, '').replace(/\+$/, '').toUpperCase();
  const id = BY_NAME.get(key) || ALIAS[key];
  if (id) return { id, rank: COPYLEFT.includes(id) ? 1 : 0 };
  return CLOSED.test(key) ? { id: null, rank: 3 } : { id: null, rank: 2 };
}

/**
 * "(MIT OR GPL-3.0-only)" -> { status: 'open', label: 'MIT' }. With OR the user may pick, so the most open choice counts;
 * with AND all apply, so the strictest counts. status: open | copyleft | unknown | closed. `strong` copyleft can reach the code that uses the library.
 */
export function licence(value) {
  const choices = String(value ?? '').replace(/[()]/g, ' ').split(/\s+OR\s+|\s*\/\s*/i)
    .map((c) => c.split(/\s+AND\s+/i).map(one).sort((a, b) => b.rank - a.rank)[0]).sort((a, b) => a.rank - b.rank);
  const { id, rank } = choices[0];
  return { strong: rank === 1 && !WEAK.test(id), status: ['open', 'copyleft', 'unknown', 'closed'][rank], label: rank === 1 ? `${id} (copyleft)` : id || 'licence unknown' };
}
