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
 *
 * A rule is more than its name: it has a status, a check and a text, and a
 * test file of this repository that it names is there. No other check asks for
 * that, and two of them read only what a configuration gives them, so what
 * each configuration leaves out is held here too.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
    if (level === 1 && line === 1) continue;
    if (level === 1) wrong.push(`line ${line}: a title that is not the first line: ${heading}`);
    else if (level > 2) wrong.push(`line ${line}: a heading below level 2: ${heading}`);
    else if (form === 'setext') wrong.push(`line ${line}: a heading made by the line under it: ${heading}`);
    else if (!isSlug(heading)) wrong.push(`line ${line}: ${whyNotARecordName(heading) ?? 'a date opening it'}: ${heading}`);
    else names.push(heading);
  }
  return { names, wrong };
}

/** The rules of a document that lack a one line, a status, a check or a text. The only status a rule here has is `active`: the document says what holds today. */
function unfinished(text: string): string[] {
  const lines = text.split('\n');
  const heads = scanMarkdown(text).headings.filter(({ level }) => level === 2);
  return heads.flatMap(({ line, text: name }, at) => {
    const [says = '', state = '', ...below] = lines
      .slice(line, (heads[at + 1]?.line ?? lines.length + 1) - 1)
      .join('\n')
      .trim()
      .split(/\n{2,}/);
    const [status = '', ...check] = state.split('\n');
    const wrong: string[] = [];
    if (!/^\*\*[^*\n]+\.\*\*$/.test(says)) wrong.push('its one line');
    if (status.trimEnd() !== '**Status:** active') wrong.push('its status');
    if (!/^\*\*Check:\*\* \S/.test(check.join('\n'))) wrong.push('its check');
    if (below.length === 0) wrong.push('its text');
    return wrong.map((what) => `${name}: ${what}`);
  });
}

/** The test files of this repository that a document names. One without the folder is a tool's own. */
function testFiles(text: string): string[] {
  return [...text.matchAll(/\btests\/[\w./-]*\.test\.ts\b/g)].map(([path]) => path);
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

  it('refuses a second title', () => {
    expect(read('# Rules\n\n# More\n').wrong).toEqual(['line 3: a title that is not the first line: More']);
  });

  it('counts a name in two places as there twice', () => {
    expect(twice(['exit-codes', 'one-value', 'exit-codes'])).toEqual(['exit-codes']);
  });
});

describe('reading a document for its rules', () => {
  const rule = '## first-rule\n\n**It runs.**\n\n**Status:** active  \n**Check:** `tests/runs.test.ts`\n\nIt runs every day.\n';

  it('takes a rule with a one line, a status, a check and a text', () => {
    expect(unfinished(`# Rules\n\n${rule}\n${rule.replace('first', 'second')}`)).toEqual([]);
  });

  it.each([
    ['its one line', '**It runs.**\n\n', ''],
    ['its status', 'active', 'retired'],
    ['its check', 'Check', 'Chek'],
    ['its status', '**Status:** active  \n', ''],
    ['its check', ' `tests/runs.test.ts`', ''],
    ['its text', 'It runs every day.\n', ''],
  ])('says that a rule lacks %s', (what, from, to) => {
    expect(unfinished(`${rule.replace(from, to)}\n${rule.replace('first', 'second')}`)).toContain(`first-rule: ${what}`);
    expect(unfinished(rule.replace(from, to))).toContain(`first-rule: ${what}`);
  });

  it("finds this repository's test files, and not a tool's", () => {
    expect(testFiles("`tests/runs.test.ts`, and guard's `cli.test.ts` and `unit/usage.test.ts`")).toEqual(['tests/runs.test.ts']);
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

  it.each(RULES)('%s: every rule has a one line, a status, a check and a text', (path) => {
    expect(unfinished(textOf(path))).toEqual([]);
  });

  it.each(RULES)('%s: a test file of this repository that it names is there', (path) => {
    expect(testFiles(textOf(path)).filter((file) => !existsSync(join(ROOT, file)))).toEqual([]);
  });

  it.each(RECORDS)('%s: its file name is a name', (path) => {
    expect(path).toMatch(/\.md$/);
    expect(whyNotARecordName(recordName(path))).toBeNull();
  });

  it('are each there once, over the rules, the todos and the records together', () => {
    expect(twice([...RECORDS.map(recordName), ...HEADED.flatMap((path) => read(textOf(path)).names)])).toEqual([]);
  });
});

describe('what the other checks read', () => {
  it('is every document for spec-graph, and of docs/ only the numbered decisions are left out', () => {
    expect(json('.spec-graph.json')).toEqual({ patterns: ['*.md', 'docs/**/*.md'], ignore: ['docs/adr/**'] });
  });

  it('is every document for spec-guard, which leaves out nothing of docs/', () => {
    expect((json('.spec-guard.json') as { readonly exclude: unknown }).exclude).toEqual(['dist', 'src/records/scan.ts', 'tests/markdown/reference']);
  });
});
