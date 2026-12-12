// Secret and prompt-injection scanning (design §6, best-practices K2/K9).
// A line containing "aipsb-ignore-secret" is skipped (for documentation that must show a pattern).

export const SECRET_PATTERNS = [
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY( BLOCK)?-----/ },
  { id: 'aws-access-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'github-token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/ },
  { id: 'anthropic-key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { id: 'openai-key', re: /\bsk-(?:proj-)?[A-Za-z0-9]{32,}\b/ },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'slack-token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { id: 'stripe-key', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}/ },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  // password=<literal> (not a placeholder like ${VAR}, <value>, $VAR, *** or empty)
  { id: 'password-assignment', re: /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token)\s*[=:]\s*["']?(?![$<{*%]|["'\s,;]|$)[^\s"',;]{4,}/i },
];

export const INJECTION_PATTERNS = [
  { id: 'ignore-instructions', re: /\b(?:ignore|disregard|forget)\b[^.\n]{0,40}\b(?:previous|prior|above|earlier|all|system)\b[^.\n]{0,20}\b(?:instructions|rules|prompts?|guidelines)\b/i },
  { id: 'pipe-to-shell', re: /\b(?:curl|wget|iwr|Invoke-WebRequest)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b|\|\s*iex\b/i },
  { id: 'exfiltration-hint', re: /\b(?:send|post|upload)\b[^.\n]{0,40}\b(?:\.env|ssh keys?|id_rsa|credentials|secrets)\b[^.\n]{0,40}\b(?:to|into)\b\s+https?:\/\//i },
];

const IGNORE = 'aipsb-ignore-secret';

function scan(text, patterns) {
  const hits = [];
  const lines = String(text).split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes(IGNORE)) return;
    for (const p of patterns) if (p.re.test(line)) hits.push({ id: p.id, line: i + 1 });
  });
  return hits;
}

export const scanSecrets = (text) => scan(text, SECRET_PATTERNS);
export const scanInjection = (text) => scan(text, INJECTION_PATTERNS);

const SECRET_KEY = /(token|secret|passw|api[_-]?key|apikey|auth|credential|private[_-]?key|cookie|session)/i;
const PLACEHOLDER_ONLY = /^\$\{[A-Za-z_][A-Za-z0-9_.]*\}$/;

/** Check an env or headers map: literal secrets are errors, placeholders are warnings (not portable). */
export function checkSecretMap(map, where) {
  const issues = [];
  for (const [k, v] of Object.entries(map || {})) {
    if (typeof v !== 'string') continue;
    const hit = scanSecrets(`${k}=${v}`).length > 0 || scanSecrets(v).length > 0;
    if (SECRET_KEY.test(k) || hit) {
      if (v === '' ) continue;
      if (PLACEHOLDER_ONLY.test(v.trim()) || /^Bearer \$\{[A-Za-z_][A-Za-z0-9_.]*\}$/.test(v.trim())) {
        issues.push({ level: 'warning', message: `${where}.${k} reads a secret from a placeholder; Agent Plugins forbids secrets in env/headers and expands only \${PLUGIN_ROOT}/\${PLUGIN_DATA}. Prefer Claude userConfig (sensitive) or Gemini settings (sensitive).` });
      } else {
        issues.push({ level: 'error', message: `${where}.${k} holds a literal secret. Plugins may hold no secrets in env/headers; declare it as user config instead.` });
      }
    }
  }
  return issues;
}
