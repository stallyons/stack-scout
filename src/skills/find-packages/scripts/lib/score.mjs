// Score = half fit, the rest evidence. See docs/adr/0002 and 0003.
import { sourceById } from './sources/index.mjs';

/** 0 to 1 on a log scale, where 1 means "strong for this source". */
export function popularity(c) {
  const strong = sourceById(c.source).signal?.strong;
  if (!strong || !Number.isFinite(c.popularity) || c.popularity <= 0) return 0;
  return Math.min(1, Math.log10(1 + c.popularity) / Math.log10(1 + strong));
}

export const score = (c, fit) => Math.round(100 * (0.5 * (fit / 5) + 0.5 * popularity(c)));
