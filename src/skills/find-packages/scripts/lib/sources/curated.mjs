// Lists kept by people. An entry is a candidate, and it also vouches for a package that comes from the same repository.
import { githubName, matches, words } from '../text.mjs';

const RAW = 'https://raw.githubusercontent.com/';
const BY_LANGUAGE = {
  php: 'ziadoz/awesome-php/HEAD/README.md', node: 'sindresorhus/awesome-nodejs/HEAD/readme.md', python: 'vinta/awesome-python/HEAD/README.md', go: 'avelino/awesome-go/HEAD/README.md',
  dotnet: 'quozd/awesome-dotnet/HEAD/README.md', java: 'akullpp/awesome-java/HEAD/README.md', ruby: 'markets/awesome-ruby/HEAD/README.md', rust: 'rust-unofficial/awesome-rust/HEAD/README.md',
};
const MOST_TOPICS = 2;
const MOST_PAGES = 5;

/** Every line of an awesome list that links to something, with the headings it stands under. */
function entries(markdown) {
  const found = [];
  let heading = '';
  let group = '';
  for (const line of markdown.split('\n')) {
    const h = /^#{1,6}\s+(.*)/.exec(line);
    if (h) { heading = h[1]; group = ''; continue; }
    const link = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/.exec(line);
    const bullet = /^(\s*)[-*]\s+(.*)/.exec(line);
    if (!link) { if (bullet && !bullet[1] && !bullet[2].startsWith('[')) group = bullet[2]; continue; }
    if (!bullet && !line.startsWith('>')) continue;
    found.push({ title: link[1], url: link[2], about: line.slice(link.index + link[0].length).replace(/^[\s\-*:–—]+/, ''), under: `${heading} ${group}`, line });
  }
  return found;
}

/** Entries whose own text matches come before those that only stand under a matching heading. */
function pick(list, query) {
  const own = (e) => matches(`${e.title} ${e.about}`, query);
  return list.filter((e) => matches(`${e.title} ${e.about} ${e.under}`, query)).sort((a, b) => own(b) - own(a));
}

const repository = (name, description, listedBy) => ({
  name, url: `https://github.com/${name}`, repo: `https://github.com/${name}`, description, listedBy: [listedBy], install: `git clone https://github.com/${name}.git`,
});

export const awesome = {
  id: 'awesome', name: 'Awesome lists', site: 'https://github.com/sindresorhus/awesome', kinds: ['repo'], vouchesFor: ['package'], curated: true, unranked: true,
  /** The list for each language of the project, and the lists for topics the query names, such as "laravel". */
  async search(http, query, { ecosystems, kinds }) {
    const jobs = ecosystems.map((e) => listed(http, e, query));
    if (kinds.includes('repo')) jobs.push(topics(http, query));
    const results = await Promise.allSettled(jobs);
    if (results.length && results.every((r) => r.status === 'rejected')) throw results[0].reason;
    return results.flatMap((r) => r.value || []);
  },
};

/** What the list for one language has on this subject. */
export const listed = (http, ecosystem, query) => readList(http, BY_LANGUAGE[ecosystem], query);

async function readList(http, path, query) {
  const list = entries(await http.text(`${RAW}${path}`, { cache: true }));
  return pick(list, query).filter((e) => githubName(e.url)).slice(0, 20).map((e) => repository(githubName(e.url), e.about, path.split('/')[1]));
}

async function topics(http, query) {
  const asked = words(query);
  const index = entries(await http.text(`${RAW}sindresorhus/awesome/HEAD/readme.md`, { cache: true }));
  const named = index.filter((e) => githubName(e.url) && words(e.title).length && words(e.title).every((w) => asked.includes(w))).slice(0, MOST_TOPICS);
  const lists = await Promise.all(named.map(async (e) => {
    const rest = asked.filter((w) => !words(e.title).includes(w)).join(' ');
    if (!rest) return []; // the whole list would be noise
    const path = `${githubName(e.url)}/HEAD/`;
    return readList(http, `${path}README.md`, rest).catch(() => readList(http, `${path}readme.md`, rest)).catch(() => []);
  }));
  return lists.flat();
}

const SELFHOSTED = 'awesome-selfhosted';
export const selfhosted = {
  id: 'selfhosted', name: SELFHOSTED, site: 'https://awesome-selfhosted.net', kinds: ['repo'], curated: true, unranked: true,
  async search(http, query) {
    const list = entries(await http.text(`${RAW}${SELFHOSTED}/${SELFHOSTED}/HEAD/README.md`, { cache: true }));
    return pick(list, query).slice(0, 20).map((e) => {
      const code = /\[Source Code\]\(([^)\s]+)\)/i.exec(e.line)?.[1] || e.url;
      const about = e.about.replace(/\(\[(?:Demo|Source Code|Clients)\].*$/i, '').replace(/`[^`]*`/g, '');
      const base = githubName(code) ? repository(githubName(code), about, SELFHOSTED)
        : { name: e.title, url: e.url, repo: code, description: about, listedBy: [SELFHOSTED], install: `See ${e.url}` };
      return { ...base, licence: /`([^`]+)`/.exec(e.about)?.[1] };
    });
  },
};

export const openAlternative = {
  id: 'openalternative', name: 'OpenAlternative', site: 'https://openalternative.co', kinds: ['repo'], curated: true, unranked: true,
  /** The site lists which product each tool replaces; the repository is on the page of the tool. */
  async search(http, query) {
    const list = entries(await http.text('https://openalternative.co/llms.txt', { cache: true })).filter((e) => e.under.startsWith('Tools'));
    const pages = await openPages(http, pick(list, query), (e) => e.url);
    return pages.map(({ e, page }) => ({ e, name: githubName(/"downloadUrl":"([^"]+)"/.exec(page)?.[1]) })).filter(({ name }) => name).map(({ e, name }) => repository(name, e.about, 'OpenAlternative'));
  },
};

export const bestOfJs = {
  id: 'bestofjs', name: 'Best of JS', site: 'https://bestofjs.org', kinds: ['repo'], vouchesFor: ['package'], ecosystem: 'node', curated: true,
  /** Names the npm package of a project, so it also finds packages that npm's own search misses. */
  async search(http, query) {
    const text = await http.text(`https://bestofjs.org/projects.md?query=${encodeURIComponent(query)}`);
    const list = [...text.matchAll(/^\d+\. \[([^\]]+)\]\((\/projects\/[^)]+)\)\W*(.*)$/gm)].map(([, title, url, about]) => ({ title, url, about }));
    const pages = await openPages(http, list, (e) => `https://bestofjs.org${e.url}`);
    return pages.flatMap(({ e, page }) => {
      const name = githubName(/^- Repository:.*\((\S+)\)/m.exec(page)?.[1]);
      if (!name) return [];
      const project = repository(name, e.about, 'Best of JS');
      const published = /^- Package: \[([^\]]+)\]/m.exec(page)?.[1];
      return published ? [project, { ...project, kind: 'package', source: 'npm', name: published, url: `https://www.npmjs.com/package/${published}`, install: `npm install ${published}` }] : [project];
    });
  },
};

/** Some sites name the repository only on a page of its own, so only the first few are opened. */
const openPages = (http, list, url) => Promise.all(list.slice(0, MOST_PAGES).map(async (e) => ({ e, page: await http.text(url(e), { cache: true }).catch(() => '') })));

const MCP = 'awesome-mcp-servers';
export const awesomeMcp = {
  id: 'awesome-mcp', name: MCP, site: `https://github.com/punkpeye/${MCP}`, kinds: ['mcp'], curated: true, unranked: true,
  async search(http, query) {
    const list = entries(await http.text(`${RAW}punkpeye/${MCP}/HEAD/README.md`, { cache: true }));
    return pick(list, query).filter((e) => githubName(e.url)).slice(0, 60).map((e) => ({
      ...repository(githubName(e.url), e.about.replace(/\[?!\[[^\]]*\]\([^)]*\)(\]\([^)]*\))?/g, '').replace(/^[^\p{L}]+/u, ''), MCP), install: `Read how to start it: ${e.url}`,
    }));
  },
};
