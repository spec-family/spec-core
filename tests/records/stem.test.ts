/**
 * The reading of a stem and whether a file is a named record: tables, P2
 * (each stem reads exactly one way, and the escape needs a foreign number)
 * and P3 (a stem with no date shape is numbered here exactly where spec-graph
 * 0.29.0 read a number from it, with the same prefix and digits).
 */

import { describe, expect, it } from 'vitest';

import {
  FAMILY_DIRECTORIES,
  NOT_A_FAMILY_OF_DOCUMENTS,
  familyFromPath,
  isFamilyDirectory,
  isForeignNumber,
  isSlug,
  parseNumberedId,
  readStem,
  recordNameOfFile,
} from '../../src/records/index.js';
import { RECORD_VECTOR } from '../../src/records/vector.js';
import { pick, random } from '../markdown/corpus.js';
import * as graph from '../reference/graph-0.29.0-stem.js';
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
    ['ADR', 'docs/adr/x.md', false],
    ['adr', 'docs/adr/x.md', false],
    ['Adr', 'docs/adrs/x.md', false],
    ['RFC', 'docs/adr/x.md', true],
    ['oauth', 'docs/records/x.md', true],
    ['ADR', 'docs/records/x.md', true],
    [null, 'docs/records/x.md', false],
    [null, 'docs/adr/x.md', false],
  ])('%j in %j is foreign: %s', (prefix, path, foreign) => {
    expect(isForeignNumber(prefix, path)).toBe(foreign);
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
    // Docusaurus repeats the file's name as its `id`: the number is its directory's, so nothing changes.
    ['docs/adr/adr-0001-use-postgres.md', 'adr-0001-use-postgres', null],
    ['docs/records/adr-0001-use-postgres.md', 'adr-0001-use-postgres', { kind: 'slug', name: 'adr-0001-use-postgres' }],
    // A number that is no whole slug, or a bare one, is never escaped.
    ['docs/records/ADR-0007-x.md', 'ADR-0007-x', null],
    ['docs/records/0014-a.md', '0014-a', null],
  ])('%j declared %j', (path, declared, record) => {
    expect(recordNameOfFile(path, declared)).toEqual(record);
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

const DIRECTORIES = ['docs/adr/', 'docs/records/', 'docs/rfcs/', 'Docs/Decisions/', 'adr/', '', 'docs/adr/sub/', 'proposals/x/'];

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
        const escaped = isSlug(stem) && reading.prefix !== null && reading.prefix.toUpperCase() !== graph.familyFromPath(path);
        expect(declared, path).toEqual(escaped ? { kind: 'slug', name: stem } : null);
      } else {
        expect(plain, path).toEqual(reading.kind === 'other' ? null : reading.record);
        expect(declared, path).toEqual(plain);
      }
    }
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
