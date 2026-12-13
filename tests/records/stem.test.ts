/**
 * The reading of a stem and of a title's number, and whether a file is a
 * named record: tables, P2 (each stem reads exactly one way, and the escape
 * needs a foreign number from the stem or the title) and P3 (a stem with no
 * date shape is numbered here exactly where spec-graph 0.29.0 read a number
 * from it, and a title that is no whole slug exactly where it read one from
 * that, with the same prefix and digits).
 */

import { describe, expect, it } from 'vitest';

import {
  FAMILY_DIRECTORIES,
  NOT_A_FAMILY_OF_DOCUMENTS,
  familyFromPath,
  isFamilyDirectory,
  isForeignNumber,
  isSlug,
  numberOfTitle,
  parseNumberedId,
  readStem,
  recordNameOfFile,
  slugReadAsNumber,
} from '../../src/records/index.js';
import { RECORD_VECTOR } from '../../src/records/vector.js';
import { pick, random } from '../markdown/corpus.js';
import * as graph from '../reference/graph-0.29.0-stem.js';
import { titleCandidate } from '../reference/graph-0.29.0-title.js';
import { TRACKED_STEMS } from './corpus.js';

describe('readStem', () => {
  it.each([
    ['2026-12-13-one-grammar', { kind: 'dated', date: '2026-12-13', real: true, record: { kind: 'dated', name: '2026-12-13-one-grammar', date: '2026-12-13', slug: 'one-grammar' } }],
    ['2026-02-29-x', { kind: 'dated', date: '2026-02-29', real: false, record: null }],
    ['2026-04-31-x', { kind: 'dated', date: '2026-04-31', real: false, record: null }],
    ['2026-13-01-x', { kind: 'dated', date: '2026-13-01', real: false, record: null }],
    ['2026-11-11T1030-x', { kind: 'dated', date: '2026-11-11', real: true, record: null }],
    ['2026-11-11', { kind: 'dated', date: '2026-11-11', real: true, record: null }],
    ['2026-11-11_Notes', { kind: 'dated', date: '2026-11-11', real: true, record: null }],
    ['1000-01-01-x', { kind: 'dated', date: '1000-01-01', real: true, record: { kind: 'dated', name: '1000-01-01-x', date: '1000-01-01', slug: 'x' } }],
    ['9999-12-31 notes', { kind: 'dated', date: '9999-12-31', real: true, record: null }],
    ['0999-01-01-x', { kind: 'numbered', prefix: null, digits: '0999', number: 999 }],
    ['2026-11-110-x', { kind: 'numbered', prefix: null, digits: '2026', number: 2026 }],
    ['20200925-x', { kind: 'other' }],
    ['0014-a', { kind: 'numbered', prefix: null, digits: '0014', number: 14 }],
    ['0007', { kind: 'numbered', prefix: null, digits: '0007', number: 7 }],
    ['#7', { kind: 'numbered', prefix: null, digits: '7', number: 7 }],
    [' 7 ', { kind: 'numbered', prefix: null, digits: '7', number: 7 }],
    ['ADR-0007-x', { kind: 'numbered', prefix: 'ADR', digits: '0007', number: 7 }],
    ['adr_7', { kind: 'numbered', prefix: 'adr', digits: '7', number: 7 }],
    ['foo_bar7', { kind: 'numbered', prefix: 'foo_bar', digits: '7', number: 7 }],
    ['kep 1234 title', { kind: 'numbered', prefix: 'kep', digits: '1234', number: 1234 }],
    ['node-22-floor', { kind: 'numbered', prefix: 'node', digits: '22', number: 22 }],
    ['oauth2-login', { kind: 'numbered', prefix: 'oauth', digits: '2', number: 2 }],
    ['wasmtime-50', { kind: 'numbered', prefix: 'wasmtime', digits: '50', number: 50 }],
    ['rfc-2119-notes', { kind: 'numbered', prefix: 'rfc', digits: '2119', number: 2119 }],
    ['phase-1-x', { kind: 'slug', record: { kind: 'slug', name: 'phase-1-x' } }],
    ['sprint-12-review', { kind: 'slug', record: { kind: 'slug', name: 'sprint-12-review' } }],
    ['v1-notes', { kind: 'slug', record: { kind: 'slug', name: 'v1-notes' } }],
    ['Phase-1', { kind: 'other' }],
    ['V2', { kind: 'other' }],
    ['use-postgres', { kind: 'slug', record: { kind: 'slug', name: 'use-postgres' } }],
    ['x-y-2026-12-13', { kind: 'slug', record: { kind: 'slug', name: 'x-y-2026-12-13' } }],
    ['kep-1234foo', { kind: 'slug', record: { kind: 'slug', name: 'kep-1234foo' } }],
    ['Kep-1234foo', { kind: 'other' }],
    ['0007x', { kind: 'other' }],
    ['ADR-0007', { kind: 'numbered', prefix: 'ADR', digits: '0007', number: 7 }],
    ['README', { kind: 'other' }],
    ['Use_Postgres', { kind: 'other' }],
    ['con', { kind: 'other' }],
    ['', { kind: 'other' }],
  ])('%j', (stem, reading) => {
    expect(readStem(stem)).toEqual(reading);
  });
});

describe('parseNumberedId', () => {
  it.each([
    ['ADR-0007', { prefix: 'ADR', digits: '0007', number: 7 }],
    ['KEP 1234', { prefix: 'KEP', digits: '1234', number: 1234 }],
    ['rfc2119', { prefix: 'rfc', digits: '2119', number: 2119 }],
    ['a1234567', { prefix: 'a1', digits: '234567', number: 234567 }],
    [' ADR-7', null],
    ['ADR-7 ', null],
    ['#ADR-7', null],
    ['7', null],
    ['ADR', null],
  ])('%j', (text, parsed) => {
    expect(parseNumberedId(text)).toEqual(parsed);
  });
});

describe('the family directories', () => {
  it('are spec-graph 0.29.0 own, entry for entry', () => {
    expect([...FAMILY_DIRECTORIES]).toEqual([...graph.FAMILY_DIRECTORIES]);
    expect([...NOT_A_FAMILY_OF_DOCUMENTS]).toEqual([...graph.NOT_A_FAMILY_OF_DOCUMENTS]);
  });

  it.each([
    ['docs/adr/0007.md', 'ADR'],
    ['docs/rfcs/adr/0007.md', 'ADR'],
    ['docs/adr/rfcs/0007.md', 'RFC'],
    ['adr/0007.md', 'ADR'],
    ['Docs/Decisions/x.md', 'ADR'],
    ['docs/adr', null],
    ['docs/x.md', null],
    ['0007.md', null],
    ['', null],
  ])('%j is in family %j', (path, family) => {
    expect(familyFromPath(path)).toBe(family);
  });

  it.each([
    ['adrs', true],
    ['Decisions', true],
    ['SPECS', true],
    ['records', false],
    ['constructor', false],
    ['', false],
  ])('%j names a family: %s', (name, family) => {
    expect(isFamilyDirectory(name)).toBe(family);
  });

  it.each([
    ['ADR', false],
    ['adr', false],
    ['Adr', false],
    ['RFC', false],
    ['kep', false],
    ['Proposal', false],
    ['design', false],
    ['PRD', false],
    ['spec', false],
    ['oauth', true],
    ['dec', true],
    ['prop', true],
    ['pep', true],
    // A directory's name is not its family's prefix.
    ['adrs', true],
    ['decisions', true],
    ['', true],
    [null, false],
  ])('%j is foreign: %s', (prefix, foreign) => {
    expect(isForeignNumber(prefix)).toBe(foreign);
  });

  it('knows exactly the families the directories name, in any case', () => {
    for (const family of new Set(graph.FAMILY_DIRECTORIES.values())) {
      expect(isForeignNumber(family), family).toBe(false);
      expect(isForeignNumber(family.toLowerCase()), family).toBe(false);
      expect(isForeignNumber(`${family}S`), family).toBe(true);
    }
  });
});

describe('recordNameOfFile', () => {
  it.each([
    ['docs/records/2026-12-13-x.md', null, { kind: 'dated', name: '2026-12-13-x', date: '2026-12-13', slug: 'x' }],
    ['docs/records/2026-02-30-x.md', null, null],
    ['docs/records/use-postgres.md', null, { kind: 'slug', name: 'use-postgres' }],
    ['use-postgres', null, { kind: 'slug', name: 'use-postgres' }],
    ['docs/records/use-postgres', null, { kind: 'slug', name: 'use-postgres' }],
    ['docs/records/use-postgres.draft.md', null, null],
    ['docs/records/.use-postgres', null, null],
    ['docs/records/README.md', 'README', null],
    // The escape: a whole slug, a foreign number, and its stem declared.
    ['docs/records/oauth2-login.md', 'oauth2-login', { kind: 'slug', name: 'oauth2-login' }],
    ['docs/records/oauth2-login.md', null, null],
    ['docs/records/oauth2-login.md', 'oauth2-login.md', null],
    ['docs/records/oauth2-login.md', 'OAUTH-2', null],
    // Docusaurus repeats the file's name as its `id`: the number is a known family's, so nothing changes, in any directory.
    ['docs/adr/adr-0001-use-postgres.md', 'adr-0001-use-postgres', null],
    ['docs/records/adr-0001-use-postgres.md', 'adr-0001-use-postgres', null],
    ['docs/architecture/adr-0001-use-postgres.md', 'adr-0001-use-postgres', null],
    ['adr-0003-root.md', 'adr-0003-root', null],
    ['docs/rfcs/adr-0007.md', 'adr-0007', null],
    // A prefix of no family core knows is foreign wherever it stands.
    ['docs/decisions/dec-0002-y.md', 'dec-0002-y', { kind: 'slug', name: 'dec-0002-y' }],
    ['docs/adr/oauth2-login.md', 'oauth2-login', { kind: 'slug', name: 'oauth2-login' }],
    // A number that is no whole slug, or a bare one, is never escaped.
    ['docs/records/ADR-0007-x.md', 'ADR-0007-x', null],
    ['docs/records/Node-22-floor.md', 'Node-22-floor', null],
    ['docs/records/0014-a.md', '0014-a', null],
  ])('%j declared %j', (path, declared, record) => {
    expect(recordNameOfFile(path, declared)).toEqual(record);
  });
});

describe('numberOfTitle', () => {
  it.each([
    ['ADR-0007: Use Postgres', { prefix: 'ADR', digits: '0007', number: 7 }],
    ['OAuth2 sessions', { prefix: 'OAuth', digits: '2', number: 2 }],
    ['KEP 1234: x', { prefix: 'KEP', digits: '1234', number: 1234 }],
    ['ADR.7 x', { prefix: 'ADR', digits: '7', number: 7 }],
    ['ADR_7 x', { prefix: 'ADR', digits: '7', number: 7 }],
    [' \tADR-7: x', { prefix: 'ADR', digits: '7', number: 7 }],
    ['X-7: x', { prefix: 'X', digits: '7', number: 7 }],
    ['abcdefghijklmno-1 x', { prefix: 'abcdefghijklmno', digits: '1', number: 1 }],
    ['ADR-123456 x', { prefix: 'ADR', digits: '123456', number: 123456 }],
    ['adr-0007: Sharding', { prefix: 'adr', digits: '0007', number: 7 }],
    ['ADR-0007', { prefix: 'ADR', digits: '0007', number: 7 }],
    // A whole slug is a name, trimmed or not.
    ['adr-0007', null],
    [' adr-0007 ', null],
    ['oauth2-login', null],
    // A part, not a document, in any case.
    ['Phase 2 plan', null],
    ['phase 2', null],
    ['v1 notes', null],
    // No number where it opens.
    ['see ADR-7', null],
    ['Use Postgres', null],
    ['7 days', null],
    ['abcdefghijklmnop-1 x', null],
    ['ADR-1234567 x', null],
    ['ADR-0007x', null],
    ['ADR--7', null],
    ['', null],
    [null, null],
  ])('%j', (title, number) => {
    expect(numberOfTitle(title)).toEqual(number);
  });
});

describe('slugReadAsNumber', () => {
  it.each([
    // From the stem, with and without the escape.
    ['docs/rules/oauth2-login.md', null, null, { name: 'oauth2-login', from: 'stem', prefix: 'oauth', digits: '2', number: 2, escaped: false }],
    ['docs/rules/oauth2-login.md', null, 'oauth2-login', { name: 'oauth2-login', from: 'stem', prefix: 'oauth', digits: '2', number: 2, escaped: true }],
    ['docs/rules/oauth2-login.md', '# OAuth2', 'OAUTH-2', { name: 'oauth2-login', from: 'stem', prefix: 'oauth', digits: '2', number: 2, escaped: false }],
    // A stem read as a number has no title read, whatever it says.
    ['docs/rules/oauth2-login.md', 'Node 22', null, { name: 'oauth2-login', from: 'stem', prefix: 'oauth', digits: '2', number: 2, escaped: false }],
    ['docs/records/adr-0007-x.md', 'OAuth2 sessions', 'adr-0007-x', null],
    // From the title of a slug stem.
    ['auth-sessions.md', 'OAuth2 sessions', 'auth-sessions', { name: 'auth-sessions', from: 'title', prefix: 'OAuth', digits: '2', number: 2, escaped: true }],
    ['auth-sessions.md', 'OAuth2 sessions', null, { name: 'auth-sessions', from: 'title', prefix: 'OAuth', digits: '2', number: 2, escaped: false }],
    ['auth-sessions.md', null, 'auth-sessions', null],
    // A known family's number, from the stem or the title, in any directory.
    ['docs/adr/adr-0001-use-postgres.md', null, 'adr-0001-use-postgres', null],
    ['docs/architecture/adr-0001-use-postgres.md', null, 'adr-0001-use-postgres', null],
    ['docs/adr/use-postgres.md', 'ADR-0007: Use Postgres', 'use-postgres', null],
    ['docs/architecture/use-postgres.md', 'ADR-0007: Use Postgres', 'use-postgres', null],
    // A name that took no number.
    ['docs/sprints/sprint-12.md', null, 'sprint-12', null],
    ['docs/sprints/sprint-12.md', 'Sprint 12', 'sprint-12', null],
    ['docs/records/use-postgres.md', 'Use Postgres', 'use-postgres', null],
    ['docs/records/sharding.md', 'adr-0007', 'sharding', null],
    // A stem that is no whole slug, or no slug at all, gives no name to escape to.
    ['docs/records/Node-22-floor.md', null, 'Node-22-floor', null],
    ['docs/records/foo_bar7.md', null, 'foo_bar7', null],
    ['docs/records/2026-12-13-x.md', 'OAuth2 sessions', '2026-12-13-x', null],
    ['docs/records/Use_Postgres.md', 'OAuth2 sessions', 'Use_Postgres', null],
    ['docs/records/0014-a.md', 'OAuth2 sessions', '0014-a', null],
  ])('%j titled %j declared %j', (path, title, declared, read) => {
    expect(slugReadAsNumber(path, title, declared)).toEqual(read);
  });

  it('is the escape recordNameOfFile takes', () => {
    expect(recordNameOfFile('docs/rules/oauth2-login.md', 'oauth2-login')).toEqual({ kind: 'slug', name: 'oauth2-login' });
    expect(recordNameOfFile('docs/rules/oauth2-login.md', null)).toBeNull();
    // A slug stem names itself, whatever its title or its declaration.
    expect(recordNameOfFile('auth-sessions.md', null)).toEqual({ kind: 'slug', name: 'auth-sessions' });
  });
});

/* ------------------------------------------------------------------------ */
/* P2 and P3                                                                 */
/* ------------------------------------------------------------------------ */

/** Stems near the readings' edges: numbers with and without prefixes and separators, dates, slugs, parts. */
function generateStem(rand: () => number): string {
  const pieces = ['adr', 'ADR', 'rfc', 'Kep', 'oauth', 'node', 'phase', 'sprint', 'v', 'V', 'part', 'x', 'use', 'postgres', 'a_b', 'abcdefghijklmnop'];
  const numbers = ['0', '7', '0007', '22', '2119', '123456', '1234567', '2026', '20200925'];
  const separators = ['-', '-', '_', '.', ' ', '', '#', '--'];
  const dates = ['2026-12-13', '2026-02-29', '2024-02-29', '2026-13-01', '0999-01-01'];
  let out = rand() < 0.15 ? pick(rand, dates) : '';
  const count = 1 + Math.floor(rand() * 4);
  for (let i = 0; i < count; i += 1) {
    if (out !== '' || rand() < 0.3) out += pick(rand, separators);
    out += rand() < 0.5 ? pick(rand, pieces) : pick(rand, numbers);
  }
  if (rand() < 0.1) out = ` ${out}`;
  if (rand() < 0.1) out += pick(rand, ['x', ' ', '-']);
  return out;
}

const DIRECTORIES = ['docs/adr/', 'docs/records/', 'docs/rfcs/', 'Docs/Decisions/', 'adr/', '', 'docs/adr/sub/', 'proposals/x/', 'docs/architecture/'];

/** The families spec-graph 0.29.0's directories name: a number of one of them is never foreign. */
const KNOWN: ReadonlySet<string> = new Set(graph.FAMILY_DIRECTORIES.values());

/** Titles near the title reading's edges: prefixes and numbers with and without separators, parts, slugs, prose. */
function generateTitle(rand: () => number): string {
  const pieces = ['ADR', 'adr', 'OAuth', 'Node', 'node', 'Phase', 'phase', 'v', 'X', 'Use', 'postgres', 'abcdefghijklmno', 'abcdefghijklmnop', 'see'];
  const numbers = ['0', '7', '0007', '22', '123456', '1234567'];
  const separators = ['-', ' ', '.', '_', '', ': ', '--', '-'];
  let out = rand() < 0.1 ? pick(rand, [' ', '\t', '  ']) : '';
  // Half open with a prefix and a number, the shape the reading looks for.
  if (rand() < 0.5) out += pick(rand, pieces) + pick(rand, separators) + pick(rand, numbers);
  const count = Math.floor(rand() * 4);
  for (let i = 0; i < count; i += 1) {
    if (out.trim() !== '' || rand() < 0.1) out += pick(rand, separators);
    out += rand() < 0.5 ? pick(rand, pieces) : pick(rand, numbers);
  }
  if (rand() < 0.1) out += pick(rand, [' ', 'x', ':']);
  return out;
}

/** Stems that are whole slugs more often than not, near the numbered reading's edges. */
function generateSlugStem(rand: () => number): string {
  const prefixes = ['oauth', 'node', 'adr', 'rfc', 'dec', 'sprint', 'phase', 'v', 'use', 'x', 'abcdefghijklmno', 'abcdefghijklmnop'];
  const numbers = ['2', '7', '0007', '22', '123456', '1234567'];
  const tails = ['', '-login', '-x', '-2', '-floor-x', 'x', '_x'];
  return pick(rand, prefixes) + pick(rand, ['-', '', '-', '_']) + (rand() < 0.8 ? pick(rand, numbers) : pick(rand, prefixes)) + pick(rand, tails);
}

describe('P2: every stem reads exactly one way', () => {
  it('on generated stems in generated directories', () => {
    const rand = random(31);
    for (let i = 0; i < 20_000; i += 1) {
      const stem = generateStem(rand);
      const directory = pick(rand, DIRECTORIES);
      const path = `${directory}${stem}.md`;
      const reading = readStem(stem);
      expect(['dated', 'numbered', 'slug', 'other']).toContain(reading.kind);
      if (/^[1-9]\d{3}-\d{2}-\d{2}(?!\d)/.test(stem)) expect(reading.kind, stem).toBe('dated');
      expect(familyFromPath(path)).toBe(graph.familyFromPath(path));
      expect(isFamilyDirectory(directory.split('/')[0]!)).toBe(graph.isFamilyDirectory(directory.split('/')[0]!));

      const plain = recordNameOfFile(path, null);
      const declared = recordNameOfFile(path, stem);
      if (reading.kind === 'numbered') {
        expect(plain, path).toBeNull();
        const escaped = isSlug(stem) && reading.prefix !== null && !KNOWN.has(reading.prefix.toUpperCase());
        expect(declared, path).toEqual(escaped ? { kind: 'slug', name: stem } : null);
      } else {
        expect(plain, path).toEqual(reading.kind === 'other' ? null : reading.record);
        expect(declared, path).toEqual(plain);
      }
    }
  });

  it('and a foreign number is read from a whole-slug stem, or else from its title, and taken back exactly by its stem declared', () => {
    const rand = random(37);
    let read = 0;
    let fromTitle = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const stem = rand() < 0.5 ? generateStem(rand) : generateSlugStem(rand);
      const path = `${pick(rand, DIRECTORIES)}${stem}.md`;
      const title = rand() < 0.2 ? null : generateTitle(rand);
      const declared = pick(rand, [null, stem, stem.toUpperCase(), `${stem}.md`]);
      const reading = readStem(stem);
      const number = reading.kind === 'numbered' && isSlug(stem) ? reading : reading.kind === 'slug' ? numberOfTitle(title) : null;
      const expected =
        number !== null && number.prefix !== null && !KNOWN.has(number.prefix.toUpperCase())
          ? { name: stem, from: reading.kind === 'numbered' ? 'stem' : 'title', prefix: number.prefix, digits: number.digits, number: number.number, escaped: declared === stem }
          : null;
      expect(slugReadAsNumber(path, title, declared), JSON.stringify([path, title, declared])).toEqual(expected);
      if (reading.kind === 'numbered') expect(recordNameOfFile(path, declared), path).toEqual(expected?.escaped === true ? { kind: 'slug', name: stem } : null);
      if (expected !== null) read += 1;
      if (expected?.from === 'title') fromTitle += 1;
    }
    expect(read).toBeGreaterThan(1_000);
    expect(fromTitle).toBeGreaterThan(100);
  });
});

/** What the frozen reading gives a stem, in this module's terms. */
function numberHere(stem: string): { family: string | null; digits: string } | null {
  const reading = readStem(stem);
  return reading.kind === 'numbered' ? { family: reading.prefix?.toUpperCase() ?? null, digits: reading.digits } : null;
}

describe('P3: numbered here exactly where spec-graph 0.29.0 read a number', () => {
  const differs = (stem: string): boolean =>
    !/^[1-9]\d{3}-\d{2}-\d{2}(?!\d)/.test(stem) && JSON.stringify(numberHere(stem)) !== JSON.stringify(graph.stemCandidate(stem));

  it('on 20,000 generated stems', () => {
    const rand = random(29);
    let numbered = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const stem = generateStem(rand);
      expect(differs(stem), JSON.stringify(stem)).toBe(false);
      if (numberHere(stem) !== null) numbered += 1;
    }
    expect(numbered).toBeGreaterThan(2_000);
    expect(numbered).toBeLessThan(18_000);
  });

  it("on the vector's stems, every .md stem the five repositories track, and spec-graph's fixtures", () => {
    const stems = [...RECORD_VECTOR.stem.map((c) => c.path.slice(c.path.lastIndexOf('/') + 1, c.path.lastIndexOf('.'))), ...TRACKED_STEMS];
    expect(stems.length).toBeGreaterThan(200);
    expect(stems.filter(differs)).toEqual([]);
  });

  it('and a stem with a date shape, which graph read as a number, is dated here', () => {
    expect(graph.stemCandidate('2026-11-11-vendor-the-checks')).toEqual({ family: null, digits: '2026' });
    expect(readStem('2026-11-11-vendor-the-checks').kind).toBe('dated');
  });
});

/** What `numberOfTitle` gives a title, in the frozen reading's terms. */
function titleHere(title: string): { family: string; digits: string } | null {
  const number = numberOfTitle(title);
  return number === null ? null : { family: number.prefix.toUpperCase(), digits: number.digits };
}

describe('P3: a title is numbered here exactly where spec-graph 0.29.0 read a number from it, unless it is a whole slug', () => {
  const expected = (title: string): { family: string; digits: string } | null => (isSlug(title.trim()) ? null : titleCandidate(title));

  it('on 20,000 generated titles', () => {
    const rand = random(41);
    let numbered = 0;
    let slugs = 0;
    for (let i = 0; i < 20_000; i += 1) {
      const title = generateTitle(rand);
      expect(titleHere(title), JSON.stringify(title)).toEqual(expected(title));
      if (titleHere(title) !== null) numbered += 1;
      if (isSlug(title.trim()) && titleCandidate(title) !== null) slugs += 1;
    }
    expect(numbered).toBeGreaterThan(2_000);
    expect(numbered).toBeLessThan(18_000);
    // The one rule in front of the frozen reading is tried too.
    expect(slugs).toBeGreaterThan(100);
  });

  it("on the vector's titles and headings", () => {
    const titles = [...RECORD_VECTOR.stem.flatMap((c) => (c.title === undefined ? [] : [c.title])), ...RECORD_VECTOR.heading.map((c) => c.text)];
    expect(titles.filter((title) => JSON.stringify(titleHere(title)) !== JSON.stringify(expected(title)))).toEqual([]);
    expect(titles.filter((title) => titleHere(title) !== null)).toEqual(['ADR-0007: Use Postgres', 'ADR-0007: Use Postgres', 'OAuth2 sessions', 'Node 22 is the floor', 'ADR-0007: Use Postgres']);
  });
});
