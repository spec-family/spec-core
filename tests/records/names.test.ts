/**
 * The grammar of a record's name, against tables of its edges and an
 * automaton written a character at a time, with no regular expression and
 * the calendar from `Date` (P1).
 */

import { describe, expect, it } from 'vitest';

import { SLUG_MAX_LENGTH, isRealDate, isSlug, parseRecordName, whyNotARecordName } from '../../src/records/index.js';
import { pick, random } from '../markdown/corpus.js';

const b = (count: number): string => 'b'.repeat(count);
/** A slug of exactly `length` characters. */
const slugOf = (length: number): string => `a-${b(length - 2)}`;

describe('isRealDate', () => {
  it.each([
    ['2024-02-29', true],
    ['2026-02-29', false],
    ['2000-02-29', true],
    ['1900-02-29', false],
    ['2100-02-29', false],
    ['2026-02-28', true],
    ['2026-01-31', true],
    ['2026-03-31', true],
    ['2026-04-30', true],
    ['2026-04-31', false],
    ['2026-06-31', false],
    ['2026-09-31', false],
    ['2026-11-31', false],
    ['2026-12-31', true],
    ['2026-01-32', false],
    ['2026-13-01', false],
    ['2026-00-01', false],
    ['2026-01-00', false],
    ['1000-01-01', true],
    ['9999-12-31', true],
    ['0999-01-01', false],
    ['2026-1-01', false],
    ['2026-01-1', false],
    ['20260101', false],
    ['x2026-01-01', false],
    ['2026-01-01x', false],
    ['2026-01-01\n', false],
    ['', false],
  ])('%j is %s', (text, real) => {
    expect(isRealDate(text)).toBe(real);
  });
});

describe('whyNotARecordName', () => {
  it.each([
    ['', 'nothing is written'],
    ['X-y', 'upper case'],
    ['x-Y', 'upper case'],
    ['x-Z', 'upper case'],
    ['x-A', 'upper case'],
    ['x-@', 'a character other than a-z, 0-9 and -'],
    ['x-[', 'a character other than a-z, 0-9 and -'],
    ['x-`', 'a character other than a-z, 0-9 and -'],
    ['x-{', 'a character other than a-z, 0-9 and -'],
    ['x-/', 'a character other than a-z, 0-9 and -'],
    ['x-:', 'a character other than a-z, 0-9 and -'],
    ['x_y-z', 'an underscore'],
    ['x y', 'a character other than a-z, 0-9 and -'],
    ['\u00e9-x', 'a character other than a-z, 0-9 and -'],
    ['\u0130-x', 'a character other than a-z, 0-9 and -'],
    ['x-\uff10', 'a character other than a-z, 0-9 and -'],
    ['\u0430-x', 'a character other than a-z, 0-9 and -'],
    ['-x-y', 'a hyphen at its start'],
    ['x-y-', 'a hyphen at its end'],
    ['x--y', 'two hyphens together'],
    ['con', 'a single word'],
    ['x', 'a single word'],
    ['2026-02-30-x', 'a date that is no day of the calendar'],
    ['2026-11-11', 'no words after its date'],
    ['2026-11-11x-y', 'no hyphen after its date'],
    ['2026-11-11-1x', 'a digit opening the words after its date'],
    [`2026-11-11-${slugOf(SLUG_MAX_LENGTH + 1)}`, 'more than 100 characters after its date'],
    ['0014-a', 'a digit opening it'],
    ['20200925-x', 'a digit opening it'],
    ['2026-11-110-x', 'a digit opening it'],
    ['1-a', 'a digit opening it'],
    [slugOf(SLUG_MAX_LENGTH + 1), 'more than 100 characters'],
  ])('%j: %s', (text, why) => {
    expect(whyNotARecordName(text)).toBe(why);
    expect(parseRecordName(text)).toBeNull();
    expect(isSlug(text)).toBe(false);
  });

  it.each([
    'x-y',
    'a0-9',
    'z9-0',
    'use-postgres',
    'node-22-floor',
    'oauth2-login',
    'phase-1-x',
    'adr-0007',
    'x-2026-12-13-y',
    slugOf(3),
    slugOf(SLUG_MAX_LENGTH),
  ])('%j is a slug', (text) => {
    expect(whyNotARecordName(text)).toBeNull();
    expect(isSlug(text)).toBe(true);
    expect(parseRecordName(text)).toEqual({ kind: 'slug', name: text });
  });

  it.each([
    ['2026-12-13-one-grammar-for-record-names', '2026-12-13', 'one-grammar-for-record-names'],
    ['2024-02-29-leap', '2024-02-29', 'leap'],
    ['2026-11-11-node-22-floor', '2026-11-11', 'node-22-floor'],
    ['1000-01-01-a1', '1000-01-01', 'a1'],
    [`2026-11-11-${slugOf(SLUG_MAX_LENGTH)}`, '2026-11-11', slugOf(SLUG_MAX_LENGTH)],
  ])('%j is a dated name', (text, date, slug) => {
    expect(whyNotARecordName(text)).toBeNull();
    expect(isSlug(text)).toBe(false);
    expect(parseRecordName(text)).toEqual({ kind: 'dated', name: text, date, slug });
  });

  it('holds the longest slug to SLUG_MAX_LENGTH', () => {
    expect(SLUG_MAX_LENGTH).toBe(100);
  });
});

/* ------------------------------------------------------------------------ */
/* The oracle                                                                */
/* ------------------------------------------------------------------------ */

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

/** Words of lower-case letters and digits joined by single hyphens, the first opening with a letter: how many, or 0 where it is not that. */
function wordsFrom(text: string, from: number): number {
  let words = 0;
  let inWord = false;
  for (let i = from; i < text.length; i += 1) {
    const ch = text[i]!;
    if (ch === '-') {
      if (!inWord) return 0;
      inWord = false;
    } else if (LOWER.includes(ch) || DIGITS.includes(ch)) {
      if (!inWord && words === 0 && !LOWER.includes(ch)) return 0;
      if (!inWord) words += 1;
      inWord = true;
    } else {
      return 0;
    }
  }
  return inWord ? words : 0;
}

/** Whether ten characters are a day of the calendar, asked of `Date`. */
function oracleRealDate(text: string): boolean {
  if (text.length !== 10 || text[4] !== '-' || text[7] !== '-' || text[0] === '0') return false;
  for (const at of [0, 1, 2, 3, 5, 6, 8, 9]) if (!DIGITS.includes(text[at]!)) return false;
  const [year, month, day] = [Number(text.slice(0, 4)), Number(text.slice(5, 7)), Number(text.slice(8, 10))];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function oracle(text: string): 'slug' | 'dated' | null {
  if (text.length > 0 && LOWER.includes(text[0]!)) {
    return wordsFrom(text, 0) >= 2 && text.length <= 100 ? 'slug' : null;
  }
  if (oracleRealDate(text.slice(0, 10)) && text[10] === '-' && wordsFrom(text, 11) >= 1 && text.length - 11 <= 100) return 'dated';
  return null;
}

/** Strings near the grammar's edges: its characters and a few beside them, dates real and not, lengths about 100. */
function generate(rand: () => number): string {
  const alphabet = ['a', 'z', 'b', '0', '9', '-', '-', '-', 'A', 'Z', '_', '.', ' ', '\u00e9', '\u0430', '\uff10', '`', '{', '/', ':'];
  const run = (length: number): string => {
    let out = '';
    for (let i = 0; i < length; i += 1) out += pick(rand, alphabet);
    return out;
  };
  const words = (count: number): string => {
    const out: string[] = [];
    for (let i = 0; i < count; i += 1) out.push(pick(rand, ['a', 'x1', 'b2c', '9', 'z', '0a']));
    return out.join('-');
  };
  const date = (): string =>
    `${pick(rand, ['2024', '2026', '2000', '1900', '0999', '1000', '9999'])}-${pick(rand, ['01', '02', '04', '12', '13', '00'])}-${pick(rand, ['01', '28', '29', '30', '31', '00', '32'])}`;
  switch (Math.floor(rand() * 6)) {
    case 0:
      return run(Math.floor(rand() * 8));
    case 1:
      return words(1 + Math.floor(rand() * 4));
    case 2:
      return `${date()}${pick(rand, ['-', '', 'T', '_', '0'])}${pick(rand, [words(1 + Math.floor(rand() * 3)), run(3), ''])}`;
    case 3:
      return `${pick(rand, ['a', '0', 'x-'])}-${b(95 + Math.floor(rand() * 8))}`;
    case 4:
      return `${date()}-a-${b(95 + Math.floor(rand() * 8))}`;
    default:
      return `${words(1 + Math.floor(rand() * 3))}${run(Math.floor(rand() * 3))}`;
  }
}

describe('P1: the grammar equals an automaton', () => {
  it('on 20,000 strings near its edges', () => {
    const rand = random(20261213);
    let names = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const text = generate(rand);
      const expected = oracle(text);
      const record = parseRecordName(text);
      expect(record?.kind ?? null, JSON.stringify(text)).toBe(expected);
      expect(whyNotARecordName(text) === null, JSON.stringify(text)).toBe(expected !== null);
      expect(isSlug(text), JSON.stringify(text)).toBe(expected === 'slug');
      expect(isRealDate(text.slice(0, 10)), JSON.stringify(text)).toBe(oracleRealDate(text.slice(0, 10)));
      if (record !== null) names += 1;
    }
    // The generator is worth something only where it reaches both answers.
    expect(names).toBeGreaterThan(2_000);
    expect(names).toBeLessThan(18_000);
  });
});
