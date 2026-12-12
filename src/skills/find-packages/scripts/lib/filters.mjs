// Filters remove a candidate outright and always say why.
import { licence } from './licence.mjs';

const MAX_MONTHS = 24;

/** Why this candidate is left out, or null when it stays. */
export function reasonToDrop(c, now) {
  if (c.deprecated) return 'abandoned';
  if (c.archived) return 'archived';
  if (licence(c.licence).status === 'closed') return 'no open-source licence';
  const months = monthsSince(c.updated, now);
  if (months !== null && months > MAX_MONTHS) return `last update ${new Date(c.updated).toISOString().slice(0, 7)}`;
  return null;
}

export function monthsSince(date, now) {
  const then = date ? new Date(date).getTime() : NaN;
  return Number.isNaN(then) ? null : (now.getTime() - then) / (30.44 * 24 * 3600 * 1000);
}
