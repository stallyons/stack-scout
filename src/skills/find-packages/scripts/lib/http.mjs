// The only place that talks to the network.
const AGENT = 'stack-scout/1.0 (+https://github.com/stallyons/stack-scout)';
const TIMEOUT_MS = 15000;

export function http(env) {
  const token = env.vars.GITHUB_TOKEN || env.vars.GH_TOKEN;
  async function request(url, { headers = {}, cache, ...init } = {}) {
    if (token && new URL(url).origin === 'https://api.github.com') headers = { ...headers, authorization: `Bearer ${token}` };
    let res;
    try {
      res = await env.fetch(url, { ...init, headers: { 'user-agent': AGENT, ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (e) {
      throw new Error(e?.name === 'TimeoutError' ? `no answer in ${TIMEOUT_MS / 1000} seconds` : `could not connect (${e?.cause?.code || e?.message || e})`);
    }
    if (!res.ok) throw Object.assign(new Error(`answered ${res.status}`), { status: res.status });
    return res;
  }
  return {
    json: async (url, init) => (await request(url, init)).json(),
    text: async (url, init) => (await request(url, init)).text(),
  };
}
