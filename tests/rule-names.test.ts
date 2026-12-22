/**
 * A name stands for one rule, one todo or one record.
 *
 * A comment cites a decision as a name between two pairs of brackets, and
 * spec-guard's `cites` finds the name in the places `.spec-guard.json` lists:
 * the headings of the rules, the headings of the todos and the file names of
 * the records. It reads a name only when something cites it. So a name that
 * two places have, a heading that is no name and a folder spelt wrong all
 * pass until somebody writes the citation, and it is that change that fails.
 * This file asks on the day the name is written.
 *
 * It reads a document with spec-core's own Markdown scanner and judges a name
 * by the grammar in `src/records`, so a heading here is what the tools take
 * for one. A name never stands under a line of hyphens or below level 2:
 * `cites` finds neither.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { scanMarkdown } from '../src/markdown/index.js';
import { isSlug, whyNotARecordName } from '../src/records/index.js';

const ROOT = join(import.meta.dirname, '..');

function json(name: string): unknown {
  return JSON.parse(readFileSync(join(ROOT, name), 'utf8'));
}

/** Where `.spec-guard.json` has spec-guard look for a name: in the file's name, or in its level-2 headings. */
interface Place {
  readonly id: string;
  readonly files?: string;
  readonly headings?: string;
  readonly level?: number;
}

const PLACES = (json('.spec-guard.json') as { readonly cites: readonly Place[] }).cites;

/** The documents a pattern names, by path. A folder that is not there throws. */
function documents(pattern: string): string[] {
  const slash = pattern.lastIndexOf('/');
  const folder = pattern.slice(0, slash);
  const name = pattern.slice(slash + 1);
  if (name !== '*.md' && name !== '{slug}.md') return [pattern];
  return readdirSync(join(ROOT, folder)).map((file) => `${folder}/${file}`);
}

const RECORDS = PLACES.flatMap((place) => (place.files === undefined ? [] : documents(place.files)));
const HEADED = PLACES.flatMap((place) => (place.headings === undefined ? [] : documents(place.headings)));
const RULES = HEADED.filter((path) => path.startsWith('docs/rules/'));

/** The name a record's file gives it. */
function recordName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1).replace(/\.md$/, '');
}

/** The names a document's level-2 headings give, and what is wrong with a heading. */
function read(text: string): { readonly names: readonly string[]; readonly wrong: readonly string[] } {
  const names: string[] = [];
  const wrong: string[] = [];
  for (const { form, level, line, text: heading } of scanMarkdown(text).headings) {
    if (level === 1) continue;
    if (level > 2) wrong.push(`line ${line}: a heading below level 2: ${heading}`);
    else if (form === 'setext') wrong.push(`line ${line}: a heading made by the line under it: ${heading}`);
    else if (!isSlug(heading)) wrong.push(`line ${line}: ${whyNotARecordName(heading) ?? 'a date opening it'}: ${heading}`);
    else names.push(heading);
  }
  return { names, wrong };
}

/** Each name that is there more than once. */
function twice(names: readonly string[]): string[] {
  return [...new Set(names.filter((name, at) => names.indexOf(name) !== at))];
}

function textOf(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

describe('reading a document for its names', () => {
  it('takes a level-2 heading for a name, and none inside a code block', () => {
    expect(read('# Rules\n\n## first-rule\n\n```text\n## not-a-rule\n```\n\n## second-rule ##\n')).toEqual({ names: ['first-rule', 'second-rule'], wrong: [] });
  });

  it('refuses a heading that is no name', () => {
    expect(read('## Exit codes\n').wrong).toEqual(['line 1: upper case: Exit codes']);
    expect(read('## exits\n').wrong).toEqual(['line 1: a single word: exits']);
    expect(read('## 2026-12-23-exit-codes\n').wrong).toEqual(['line 1: a date opening it: 2026-12-23-exit-codes']);
  });

  it('refuses a heading made by the line under it', () => {
    expect(read('exit-codes\n---\n')).toEqual({ names: [], wrong: ['line 1: a heading made by the line under it: exit-codes'] });
  });

  it('refuses a heading below level 2', () => {
    expect(read('## exit-codes\n\n### more-codes\n')).toEqual({ names: ['exit-codes'], wrong: ['line 3: a heading below level 2: more-codes'] });
  });

  it('counts a name in two places as there twice', () => {
    expect(twice(['exit-codes', 'one-value', 'exit-codes'])).toEqual(['exit-codes']);
  });
});

describe('the names of this repository', () => {
  it('stand where .spec-guard.json has spec-guard look', () => {
    expect(PLACES.map((place) => place.files ?? `${place.headings}, level ${place.level}`)).toEqual([
      'docs/records/{slug}.md',
      'docs/rules/*.md, level 2',
      'docs/todo.md, level 2',
    ]);
    expect(PLACES.map((place) => place.id)).toEqual(PLACES.map(() => '[[{slug}]]'));
    expect(RECORDS).not.toEqual([]);
    expect(RULES).not.toEqual([]);
  });

  it.each(HEADED)('%s: every heading under its title is a name', (path) => {
    expect(read(textOf(path)).wrong).toEqual([]);
  });

  it.each(RULES)('%s: has a rule', (path) => {
    expect(path).toMatch(/\.md$/);
    expect(read(textOf(path)).names).not.toEqual([]);
  });

  it.each(RECORDS)('%s: its file name is a name', (path) => {
    expect(path).toMatch(/\.md$/);
    expect(whyNotARecordName(recordName(path))).toBeNull();
  });

  it('are each there once, over the rules, the todos and the records together', () => {
    expect(twice([...RECORDS.map(recordName), ...HEADED.flatMap((path) => read(textOf(path)).names)])).toEqual([]);
  });
});

describe("spec-graph's configuration", () => {
  it('leaves out the numbered decisions and nothing else', () => {
    expect((json('.spec-graph.json') as { readonly ignore: unknown }).ignore).toEqual(['docs/adr/**']);
  });
});
