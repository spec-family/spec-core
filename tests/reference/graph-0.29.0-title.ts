/**
 * spec-graph 0.29.0's reading of a number from a file's title, frozen: the
 * oracle `numberOfTitle` is held to (P3). Copied from spec-graph's
 * `src/identity.ts` at v0.29.0 (76b8b16), lines 92, 98, 185-198, 233 and
 * 472-484, with only what reads a title kept and nothing rewritten. Never
 * edit it to agree with `records`: a difference is the finding.
 */

const NOT_A_FAMILY_OF_DOCUMENTS: ReadonlySet<string> = new Set(['phase', 'stage', 'sprint', 'week', 'part', 'chapter', 'v']);

const PREFIXED_ID = /^([A-Za-z][A-Za-z0-9_]{0,15}?)[\s._-]*(\d{1,6})$/;

function unlessAPart(token: string | null): string | null {
  if (token === null) return null;
  const family = PREFIXED_ID.exec(token.trim())?.[1];
  return family !== undefined && NOT_A_FAMILY_OF_DOCUMENTS.has(family.toLowerCase()) ? null : token;
}

function headingId(heading: string | null): string | null {
  if (!heading) return null;
  const match = /^\s*([A-Za-z]{1,15}[\s._-]?\d{1,6})\b/.exec(heading);
  return match ? (match[1] as string) : null;
}

/**
 * The candidate `identify` takes from a file's title:
 * `consider(unlessAPart(headingId(heading)), false)`, with the family as the
 * prefix matched upper-cased. `false` reads no bare number, and a token a
 * heading opens with never is one.
 */
export function titleCandidate(heading: string | null): { family: string; digits: string } | null {
  const raw = unlessAPart(headingId(heading));
  if (!raw) return null;
  const cleaned = raw.trim();
  const prefixed = PREFIXED_ID.exec(cleaned);
  if (prefixed) return { family: (prefixed[1] as string).toUpperCase(), digits: prefixed[2] as string };
  return null;
}
