// Python. PyPI has no search, so this asks the public PyPI dataset that ClickHouse hosts (https://github.com/ClickHouse/clickpy),
// and falls back to the names of the most downloaded packages (https://hugovk.dev/top-pypi-packages/).
import { githubName, singular, words } from '../text.mjs';

const DATASET = 'https://sql-clickhouse.clickhouse.com/?user=demo&database=pypi';
const TOP = 'https://hugovk.dev/top-pypi-packages/top-pypi-packages.min.json';
const MOST_WORDS = 4;
// The server stops reading at 1 billion rows and then answers with part of the result, without an error.
const PARTIAL = 990e6;

/** Words travel as parameters, never as part of the SQL. `least` words must match; the exact name comes first, then more words, then more downloads. */
function sql(count) {
  const each = Array.from({ length: count }, (_, i) => {
    const inText = (column) => [`w${i}`, `s${i}`, `p${i}`].map((p) => `hasTokenCaseInsensitive(${column},{${p}:String})`).join(' OR ');
    return `max(positionCaseInsensitive(name,{s${i}:String})>0 OR ${inText('summary')} OR ${inText('keywords')})`;
  });
  return `WITH c AS (
  SELECT lower(replaceRegexpAll(name,'[-_.]+','-')) AS n, argMax(summary,upload_time) AS s, ${each.join(' + ')} AS matched
  FROM projects GROUP BY n HAVING matched >= {least:UInt8})
SELECT c.n AS package, c.s AS summary, d.dl AS downloads_30d
FROM c INNER JOIN (
  SELECT project, sum(count) AS dl FROM pypi_downloads_per_day
  WHERE date > today()-31 AND project IN (SELECT n FROM c) GROUP BY project) d ON d.project = c.n
ORDER BY c.n = {exact:String} DESC, 2 * c.matched + log10(downloads_30d) DESC LIMIT 20 FORMAT JSON`;
}

const candidate = (name, description, popularity) => ({ name, url: `https://pypi.org/project/${name}/`, description, popularity, install: `pip install ${name}` });

export const pypi = {
  id: 'pypi', name: 'PyPI', site: 'https://pypi.org', kinds: ['package'], ecosystem: 'python',
  osv: 'PyPI', signal: { unit: 'downloads a month', strong: 50e6 },
  async search(http, query, { warn }) {
    const asked = words(query).flatMap((w) => w.split(/[^a-z0-9]+/)).filter(Boolean).slice(0, MOST_WORDS);
    if (!asked.length) return [];
    const least = asked.length > 2 ? Math.ceil(asked.length / 2) : asked.length;
    const params = `${asked.map((w, i) => `&param_w${i}=${w}&param_s${i}=${singular(w)}&param_p${i}=${singular(w)}s`).join('')}&param_least=${least}&param_exact=${asked.join('-')}`;
    try {
      const { data, statistics } = await http.json(`${DATASET}${params}`, { method: 'POST', body: sql(asked.length) });
      if (statistics.rows_read >= PARTIAL) throw new Error('gave a partial answer');
      return data.map((p) => candidate(p.package, p.summary, Number(p.downloads_30d)));
    } catch (e) {
      warn(`the full search ${e.message}, so these are matches on names only`);
      const { rows } = await http.json(TOP, { cache: true });
      return rows.filter((p) => asked.every((w) => p.project.includes(singular(w)))).slice(0, 20)
        .map((p) => candidate(p.project, 'Found by name only', p.download_count));
    }
  },
  async details(http, { name }) {
    const { info, urls } = await http.json(`https://pypi.org/pypi/${name}/json`);
    const isCode = (label) => /source|code|repo|github/i.test(label);
    const links = Object.entries(info.project_urls || {}).sort(([a], [b]) => isCode(b) - isCode(a)).map(([, url]) => url);
    return {
      version: info.version, licence: licenceOf(info), updated: urls?.[0]?.upload_time_iso_8601,
      brings: (info.requires_dist || []).filter((d) => !/;.*extra\s*==/.test(d)).map((d) => /^[\w.-]+/.exec(d)?.[0]).filter(Boolean),
      requires: info.requires_python ? { python: info.requires_python } : undefined, repo: [...links, info.home_page].find(githubName),
    };
  },
};

const CLASSIFIERS = [[/AGPLv3/, 'AGPL-3.0'], [/LGPLv3/, 'LGPL-3.0'], [/LGPLv2/, 'LGPL-2.1'], [/GPLv3/, 'GPL-3.0'], [/GPLv2/, 'GPL-2.0'], [/MPL 2\.0/, 'MPL-2.0'], [/Apache/, 'Apache-2.0'],
  [/MIT License/, 'MIT'], [/BSD License/, 'BSD-3-Clause'], [/ISC/, 'ISC'], [/Python Software Foundation/, 'PSF-2.0'], [/Unlicense/, 'Unlicense'], [/Proprietary/, 'Proprietary']];

/** Newer packages name an SPDX expression, older ones a classifier, and some paste the whole licence text. */
function licenceOf({ license_expression: expression, license, classifiers = [] }) {
  if (expression) return expression;
  const named = classifiers.filter((c) => c.startsWith('License ::')).map((c) => CLASSIFIERS.find(([re]) => re.test(c))?.[1]).filter(Boolean);
  if (named.length) return named.join(' OR ');
  return license && license.length < 60 ? license : undefined;
}
