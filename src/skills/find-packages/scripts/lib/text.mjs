// Text from sources is written by strangers. Everything printed goes through here first.

/** One safe, short line: no control characters, markup, links or table breaks. */
export function clean(value, max = 140) {
  const s = String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e])
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/[|`<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

/** 98000000 -> "98M", 1554 -> "1.6K". */
export function short(n) {
  if (!Number.isFinite(n)) return 'unknown';
  for (const [size, unit] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
    if (n >= size) return `${Number((n / size).toFixed(n / size < 10 ? 1 : 0))}${unit}`;
  }
  return String(Math.round(n));
}

const words = (s) => String(s ?? '').toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter(Boolean);

/** True when every word of the query starts a word of the text. A plural also finds the singular. */
export function matches(text, query) {
  const have = words(text);
  return words(query).every((w) => {
    const stem = w.length > 3 ? w.replace(/s$/, '') : w;
    return have.some((h) => h.startsWith(stem));
  });
}

/** "^9|^10" -> "^9 or ^10". Keeps < and >, which `clean` removes, and nothing that is not part of a version rule. */
export const versionRule = (v) => String(v ?? '').replace(/\s*\|\|?\s*/g, ' or ').replace(/[^\w.^~<>=*+, -]/g, '').slice(0, 60).trim();
