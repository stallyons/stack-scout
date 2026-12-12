// Filters remove a candidate outright and always say why.
import { licence } from './licence.mjs';

/** Why this candidate is left out, or null when it stays. */
export function reasonToDrop(c, filters, now) {
  if (c.unusual) return 'unusual name';
  if (c.deprecated) return 'abandoned';
  if (c.archived) return 'archived';
  const { status, strong } = licence(c.licence);
  if (status === 'closed') return 'no open-source licence';
  if (status === 'copyleft' && filters.copyleft === 'hide') return 'copyleft licence';
  if (strong && filters.copyleft === 'weak') return 'strong copyleft licence';
  if (status === 'unknown' && filters.unknownLicence === 'hide') return 'licence unknown';
  const months = monthsSince(c.updated, now);
  if (months !== null && months > filters.maxMonths) return `last update ${new Date(c.updated).toISOString().slice(0, 7)}`;
  return null;
}

export function monthsSince(date, now) {
  const then = date ? new Date(date).getTime() : NaN;
  return Number.isNaN(then) ? null : (now.getTime() - then) / (30.44 * 24 * 3600 * 1000);
}
