// Score = mostly fit, the rest evidence. See docs/adr/0002 and 0003.
import { monthsSince } from './filters.mjs';
import { sourceById } from './sources/index.mjs';
import { STRONG_STARS } from './sources/code.mjs';

// One level of fit is worth 14 points, two are worth 29: more than popularity, reputation and upkeep together.
const WEIGHT = { fit: 0.72, popularity: 0.12, reputation: 0.08, upkeep: 0.08 };
const ISSUE_PENALTY = 10;
const FRESH_MONTHS = 3;
const UNKNOWN_UPKEEP = 0.3;

/** 0 to 1 on a log scale, where 1 means "strong for this source". */
const strength = (value, strong) => (Number.isFinite(value) && value > 0 ? Math.min(1, Math.log10(1 + value) / Math.log10(1 + strong)) : 0);

export function popularity(c) {
  const own = sourceById(c.source).signal;
  return own && Number.isFinite(c.popularity) ? strength(c.popularity, own.strong) : strength(c.stars, STRONG_STARS);
}

/** Stars of the repository, or being vouched for: an official or verified publisher, or a curated list. */
const reputation = (c) => Math.min(1, 0.7 * strength(c.stars, STRONG_STARS) + (c.verified ? 0.6 : 0) + (c.listedBy?.length ? 0.3 : 0));

function upkeep(c, filters, now) {
  const months = monthsSince(c.updated, now);
  if (months === null) return UNKNOWN_UPKEEP;
  return Math.max(0, Math.min(1, 1 - (months - FRESH_MONTHS) / Math.max(1, filters.maxMonths - FRESH_MONTHS)));
}

export function score(c, fit, filters, now) {
  const parts = WEIGHT.fit * (fit / 5) + WEIGHT.popularity * popularity(c) + WEIGHT.reputation * reputation(c) + WEIGHT.upkeep * upkeep(c, filters, now);
  return Math.max(0, Math.round(100 * parts) - (c.issues > 0 ? ISSUE_PENALTY : 0));
}
