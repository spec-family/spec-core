/**
 * The conformance vector agrees with the module it is copied with, case by
 * case, so that a tool's suite that disagrees with it disagrees with
 * `records` itself.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isSlug, makeNameTemplate, readStem, recordNameOfFile, scanNameCitations } from '../../src/records/index.js';
import { RECORD_VECTOR, type VectorException, type VectorStem } from '../../src/records/vector.js';

/** Each table's keys, as an exception names a row. */
const KEYS = {
  stem: RECORD_VECTOR.stem.map((c) => c.path),
  heading: RECORD_VECTOR.heading.map((c) => c.text),
  comment: RECORD_VECTOR.comment.map((c) => c.text),
  branch: RECORD_VECTOR.branch.map((c) => c.branch),
};

const stemOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));

describe('RECORD_VECTOR', () => {
  it('has the cases it was written with, each once', () => {
    expect(RECORD_VECTOR.stem).toHaveLength(45);
    expect(RECORD_VECTOR.heading).toHaveLength(9);
    expect(RECORD_VECTOR.comment).toHaveLength(24);
    expect(RECORD_VECTOR.branch).toHaveLength(8);
    expect(RECORD_VECTOR.exception).toHaveLength(25);
    for (const keys of Object.values(KEYS)) expect(new Set(keys).size).toBe(keys.length);
  });

  it('is frozen through and through', () => {
    const open: string[] = [];
    const walk = (value: unknown, at: string): void => {
      if (typeof value !== 'object' || value === null) return;
      if (!Object.isFrozen(value)) open.push(at);
      for (const [key, inner] of Object.entries(value)) walk(inner, `${at}.${key}`);
    };
    walk(RECORD_VECTOR, 'RECORD_VECTOR');
    expect(open).toEqual([]);
  });

  it.each(RECORD_VECTOR.stem.map((c) => [c.path, c]))('%s', (path, c) => {
    expect(path.endsWith('.md')).toBe(true);
    const stem = stemOf(path);
    const reading = readStem(stem);
    expect(reading.kind).toBe(c.reading);
    expect(reading.kind === 'numbered' ? { prefix: reading.prefix, digits: reading.digits } : null).toEqual(c.number);
    expect(recordNameOfFile(path, null)?.name ?? null).toBe(c.named);
    expect(recordNameOfFile(path, stem)?.name ?? null).toBe(c.declared);
    expect(['front matter', 'directive']).toContain(c.declaredBy);
  });

  it('declares one escape in a directive, for the tools that read only front matter', () => {
    expect(RECORD_VECTOR.stem.filter((c) => c.declaredBy === 'directive').map((c) => c.path)).toEqual(['docs/records/http2-push.md']);
  });

  it('holds the Docusaurus case: an id that repeats a numbered file name changes nothing', () => {
    const docusaurus = RECORD_VECTOR.stem.find((c) => c.path === 'docs/adr/adr-0001-use-postgres.md');
    expect(docusaurus).toMatchObject({ reading: 'numbered', named: null, declared: null });
  });

  it.each(RECORD_VECTOR.heading.map((c) => [c.text, c.slug]))('heading %j is a whole slug: %s', (text, slug) => {
    expect(text).not.toBe('');
    expect(isSlug(text)).toBe(slug);
  });

  const wiki = makeNameTemplate('[[{slug}]]');
  it.each(RECORD_VECTOR.comment.map((c) => [c.text, c]))('comment %j', (text, c) => {
    expect(text).toContain('[[');
    if (!('template' in wiki)) throw new Error(wiki.error);
    const found = scanNameCitations(text, wiki.template).map((s) =>
      s.kind === 'citation' ? { kind: s.kind, written: s.written, name: s.record.name } : { kind: s.kind, written: s.written, why: s.why },
    );
    expect(found).toEqual(c.found);
  });

  /** The rule the branch cases are written to, as spec-harness will read it under `brief/{id}`. */
  function candidates(branch: string): string[] {
    if (!branch.startsWith('brief/')) return [];
    const run = /^[A-Za-z0-9-]*/.exec(branch.slice('brief/'.length))![0];
    const out: string[] = [];
    for (let end = 1; end <= run.length; end += 1) {
      if ((end === run.length || run[end] === '-') && /^[A-Za-z0-9]/.test(run)) out.push(run.slice(0, end));
    }
    return out;
  }

  it.each(RECORD_VECTOR.branch.map((c) => [c.branch, c.candidates]))('branch %j', (branch, expected) => {
    expect(branch).not.toBe('');
    expect(candidates(branch)).toEqual(expected);
  });

  it('keys each exception to one row of its table, or names a class no row can hold', () => {
    const seen = new Set<string>();
    for (const e of RECORD_VECTOR.exception) {
      expect(['spec-brief', 'spec-graph', 'spec-guard', 'spec-harness']).toContain(e.tool);
      expect(e.reason.length).toBeGreaterThan(40);
      // A class names no row, so it can excuse no disagreement on one.
      expect(e.table === 'class', `${e.table} ${e.key}`).toBe(e.aspect === 'prose');
      if (e.table === 'class') expect(e.key).toMatch(/^[a-z]+(?:-[a-z]+)+$/);
      else expect(KEYS[e.table], `${e.table} ${e.key}`).toContain(e.key);
      const id = `${e.tool} ${e.table} ${e.key} ${e.aspect}`;
      expect(seen.has(id), id).toBe(false);
      seen.add(id);
    }
    expect(RECORD_VECTOR.exception.filter((e) => e.table === 'class').map((e) => `${e.tool} ${e.key}`)).toEqual(['spec-graph prose-slug-read-as-number']);
    // Each tool's aspects are the comparisons its suite makes.
    const aspects = (tool: string): string[] => [...new Set(RECORD_VECTOR.exception.filter((e) => e.tool === tool).map((e) => e.aspect))].sort();
    expect(aspects('spec-guard')).toEqual(['n-glob', 'slug-glob']);
    expect(aspects('spec-graph')).toEqual(['prose', 'title']);
    expect(aspects('spec-brief')).toEqual(['file-name-id']);
    expect(aspects('spec-harness')).toEqual([]);
  });

  /** The stem rows `tool` lists as exceptions for one of its comparisons. */
  const listed = (tool: string, aspect: VectorException['aspect']): string[] =>
    RECORD_VECTOR.exception.filter((e) => e.tool === tool && e.table === 'stem' && e.aspect === aspect).map((e) => e.key).sort();

  /** The digits a `{n}` files glob reads from a path, as spec-guard reads them: `{n}` is digits, `*` any name characters. */
  function digitsUnder(glob: string, path: string): string | null {
    const pattern = glob.replace(/[.+?^$()|[\]\\]/g, '\\$&').replace('{n}', '(\\d+)').replace(/\*/g, '[^/]*');
    return new RegExp(`^${pattern}$`).exec(path)?.[1] ?? null;
  }

  it("lists guard's exceptions on exactly the stems where guard's reading differs from core's", () => {
    const refused = (c: VectorStem): boolean => c.reading === 'numbered' && isSlug(stemOf(c.path));
    const otherDigits = (c: VectorStem): boolean => {
      if (c.numberedFiles === undefined) return false;
      const digits = digitsUnder(c.numberedFiles, c.path);
      expect(digits, c.path).not.toBeNull();
      return c.number?.digits !== digits;
    };
    for (const c of RECORD_VECTOR.stem) expect(refused(c) && otherDigits(c), c.path).toBe(false);
    expect(RECORD_VECTOR.stem.filter(refused).map((c) => c.path).sort()).toEqual(listed('spec-guard', 'slug-glob'));
    expect(RECORD_VECTOR.stem.filter(otherDigits).map((c) => c.path).sort()).toEqual(listed('spec-guard', 'n-glob'));
    // And the {n} rows where the two agree are there too, so the rule is tried both ways.
    expect(RECORD_VECTOR.stem.filter((c) => c.numberedFiles !== undefined && !otherDigits(c)).map((c) => c.path)).toEqual([
      'docs/adr/0007-sharding.md',
      'docs/notes/abcdefghijklmno-1-x.md',
      'docs/notes/abcdefghijklmnop-1.md',
    ]);
  });

  it("lists graph's exception on exactly the stems a title numbers while core reads no number", () => {
    const numberedTitle = (c: VectorStem): boolean => c.title !== undefined && /^\s*[A-Za-z]{1,15}[\s._-]?\d{1,6}\b/.test(c.title) && c.reading !== 'numbered';
    expect(RECORD_VECTOR.stem.filter(numberedTitle).map((c) => c.path).sort()).toEqual(listed('spec-graph', 'title'));
    expect(listed('spec-graph', 'title')).toEqual(['docs/adr/use-postgres.md']);
  });

  it("lists brief's exception on exactly the stems where an id cut at a '.' is a slug core does not read", () => {
    // Under the separators a slug id allows, brief reads the id up to the first
    // one: '_' never stands in a slug, so only '.' can cut one short.
    const cut = (c: VectorStem): boolean => {
      const stem = stemOf(c.path);
      const dot = stem.indexOf('.');
      return dot !== -1 && isSlug(stem.slice(0, dot)) && c.reading !== 'slug';
    };
    expect(RECORD_VECTOR.stem.filter(cut).map((c) => c.path).sort()).toEqual(listed('spec-brief', 'file-name-id'));
    expect(listed('spec-brief', 'file-name-id')).toEqual(['docs/records/use-postgres.draft.md']);
  });

  it('is not exported from the module, only copied with it', () => {
    const index = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'records', 'index.ts'), 'utf8');
    expect(index).not.toContain('vector');
  });
});
