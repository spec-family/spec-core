/**
 * The conformance vector agrees with the module it is copied with, case by
 * case, so that a tool's suite that disagrees with it disagrees with
 * `records` itself.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isSlug, makeNameTemplate, readStem, recordNameOfFile, scanNameCitations } from '../../src/records/index.js';
import { RECORD_VECTOR } from '../../src/records/vector.js';

const stemOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));

describe('RECORD_VECTOR', () => {
  it('has the cases it was written with', () => {
    expect(RECORD_VECTOR.stem).toHaveLength(33);
    expect(RECORD_VECTOR.heading).toHaveLength(9);
    expect(RECORD_VECTOR.comment).toHaveLength(24);
    expect(RECORD_VECTOR.branch).toHaveLength(8);
    expect(RECORD_VECTOR.exception).toHaveLength(13);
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

  it('lists each exception with its tool and a reason', () => {
    expect(RECORD_VECTOR.exception.map((e) => `${e.tool}: ${e.subject}`)).toEqual([
      'spec-graph: docs/adr/use-postgres.md titled # ADR-0007: Use Postgres',
      'spec-graph: a slug in prose whose leading token reads as a number of a family that exists',
      'spec-guard: a file a {slug} glob reaches whose stem reads as numbered',
      'spec-guard: docs/records/http2-push.md',
      'spec-guard: sprint-12',
      'spec-guard: phase-1',
      'spec-guard: week-3',
      'spec-guard: v2',
      'spec-guard: decision-record-7',
      'spec-guard: abcdefghijklmnopq-1',
      'spec-guard: 1234567-x',
      'spec-guard: 0001x',
      'spec-brief: idFromName',
    ]);
    for (const e of RECORD_VECTOR.exception) expect(e.reason.length).toBeGreaterThan(40);
  });

  it("lists, as guard's {n} exceptions, stems that core does not read as numbered with those digits", () => {
    const guardShapes = RECORD_VECTOR.exception.filter((e) => e.tool === 'spec-guard' && /^[a-z0-9-]+$/.test(e.subject));
    expect(guardShapes).toHaveLength(8);
    for (const e of guardShapes) {
      const digits = /\d+/.exec(e.subject)![0];
      const reading = readStem(e.subject);
      expect(reading.kind === 'numbered' && reading.digits === digits, e.subject).toBe(false);
    }
  });

  it('is not exported from the module, only copied with it', () => {
    const index = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'records', 'index.ts'), 'utf8');
    expect(index).not.toContain('vector');
  });
});
