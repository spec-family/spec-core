/**
 * No number of a decision is left in this repository, but for what is on the
 * list in `leave-alone.ts`, and the list has nothing that is gone.
 *
 * The finder in `numbered-ids.ts` reads every file git tracks, and its name,
 * alike: titles, strings, comments, workflows and configuration. The rest of
 * this file holds the finder and the comparison to cases of their own.
 *
 * It cannot see a small number after another word than ADR, a number in words
 * or a wrong name that exists, nor a padded number that a circled or raised
 * digit in front makes longer or that reads as a short hash. The cases under
 * "does not see" write that down, so that whoever closes one changes the claim
 * with it.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { BASE, LIST } from './leave-alone.js';
import { type Entry, leftovers, message, numberedIds, SHAPES, tracked } from './numbered-ids.js';

const ROOT = join(import.meta.dirname, '..');
const FILES = tracked(execFileSync('git', ['ls-files', '-s', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }), (file) => readFileSync(join(ROOT, file)));

/** The files of this test. */
const OWN = ['tests/leave-alone.ts', 'tests/numbered-ids.test.ts', 'tests/numbered-ids.ts'];

/** A commit of another tool, and one of this repository that is not the base commit. */
const COMMIT = '0f'.repeat(20);
const at = (repository: string, commit: string, path: string): string => `https://github.com/spec-family/${repository}/blob/${commit}/${path}`;
const CONTRACT = at('spec-core', BASE, 'docs/adr/0005-the-family-contract.md');

const ids = (text: string): string[] => numberedIds(text).map(({ id }) => id);
const lines = (text: string): number[] => numberedIds(text).map(({ line }) => line);

describe('this repository', () => {
  it('cites its decisions by name, but for what the list leaves alone', () => {
    const left = leftovers(FILES, LIST, BASE);
    expect(left.miscounts.length + left.stale.length, message(left, LIST, BASE)).toBe(0);
  });

  it('needs every shape: each takes out a number that names no document', () => {
    expect(OWN.filter((file) => !FILES.has(file))).toEqual([]);
    const spared = (shape: RegExp): boolean => {
      const others = [...SHAPES.values()].filter((other) => other !== shape);
      // Its own cases would keep any shape.
      return [...FILES].some(([file, text]) => !OWN.includes(file) && numberedIds(text, others).length > numberedIds(text).length);
    };
    expect([...SHAPES].filter(([, shape]) => !spared(shape)).map(([name]) => name)).toEqual([]);
  });
});

describe('a numbered id', () => {
  it.each([
    ['0005-the-family-contract.md', '0005-the-family-contract'],
    ['see decision 0005', '0005'],
    ['a ruling_0005 of it', 'ruling_0005'],
    ['docs/adr/0005', 'adr/0005'],
    ['readAdr0005()', 'readAdr0005'],
    ['x0005y', 'x0005y'],
    ['step 05', '05'],
    ['ADR-000', 'ADR-000'],
  ])('is a run of digits with a zero in front, wherever it stands: %j', (text, id) => {
    expect(ids(text)).toEqual([id]);
  });

  it.each([
    ['ADR 5', 'ADR 5'],
    ['ADR-5', 'ADR-5'],
    ['adr:5', 'adr:5'],
    ['ADR #5', 'ADR 5'],
    ['ADRs-12', 'ADRs-12'],
    ['an ADR has it', 'ADR'],
    ['ADR five', 'ADR'],
    ["the ADRs' words", 'ADRs'],
    ['ADR-${n}', 'ADR'],
    ['docs/adr/', 'adr'],
    ['aDr 7', 'aDr 7'],
    ['adrPath', 'adrPath'],
    ['readAdr()', 'readAdr'],
    ['the_ADR_file', 'the_ADR_file'],
  ])('is the word ADR, with or without a number: %j', (text, id) => {
    expect(ids(text)).toEqual([id]);
  });

  it('is a digit of another script', () => {
    expect(ids('ADR-٥, decision ٥ and 〇')).toEqual(['ADR-٥', '٥', '〇']);
  });

  it.each(['madr', 'MADR', 'quadratic', 'readRange', 'ReadRange', 'squadron', 'adrift'])('is no word with these letters in it: %j', (text) => {
    expect(ids(text)).toEqual([]);
  });

  it('is one id over the end of a comment line, on the line it begins', () => {
    expect(numberedIds('/**\n * as ADR-\n * 0005 has it, and ADR\n * 7\n */')).toEqual([
      { line: 2, id: 'ADR- 0005' },
      { line: 3, id: 'ADR 7' },
    ]);
    expect(numberedIds('// see ADR\n// 0005')).toEqual([{ line: 1, id: 'ADR 0005' }]);
    expect(ids('> see ADR\n> 5')).toEqual(['ADR 5']);
    expect(ids('| see ADR\n| 5')).toEqual(['ADR | 5']);
    expect(ids(`see ADR\n${' '.repeat(10)}5`)).toEqual(['ADR 5']);
  });

  it('is each of two numbers, on its own line', () => {
    expect(numberedIds('ADR-0005 and\nADR-0007, 0008\n')).toEqual([
      { line: 1, id: 'ADR-0005' },
      { line: 2, id: 'ADR-0007' },
      { line: 2, id: '0008' },
    ]);
  });

  it.each([
    ['full-width digits', 'decision ００05'],
    ['a percent escape', 'decision %30005'],
    ['a character reference', 'decision &#48;005'],
    ['a character reference in hexadecimal', 'decision &#x30;005'],
    ['a soft hyphen', 'decision 00\u00ad05'],
    ['a zero-width space', 'decision 00\u200b05'],
    ['a reference to a full-width digit', 'decision &#65296;005'],
    ['a reference to a soft hyphen', 'decision 00&#173;05'],
    ['a soft hyphen inside a percent escape', 'decision %\u00ad30005'],
    ['a zero-width space inside a character reference', 'decision &\u200b#48;005'],
    ['a percent sign that is full-width', 'decision ％30005'],
  ])('is read through %s, and leaves the lines as they are', (_, text) => {
    expect(numberedIds(`\n\r\n${text}\nADR-0007`)).toEqual([
      { line: 3, id: '0005' },
      { line: 4, id: 'ADR-0007' },
    ]);
  });

  it('is read through an escaped slash', () => {
    expect(ids('docs%2Fadr%2F5')).toEqual(['adr/5']);
  });

  it('is no less on its line where a reference stands for a line end', () => {
    expect(lines('&#10;&#13;&#x0a;\nADR-0005')).toEqual([2]);
  });
});

describe('a shape', () => {
  it.each([
    ['a character escape', '\\u0009 \\x07 \\u{00a0} \\U0001f600', '\\0005', '0005'],
    ['a character escape', 'U+00A0', 'U+0005x', '0005x'],
    ['a hexadecimal number', '0x0005', '0005x', '0005x'],
    ['the hash of a package', `sha512-${'00aZ'.repeat(22)}==`, 'sha512-0005', '0005'],
    ['a commit or a hash', '00a1b2c', '0001234', '0001234'],
    ['a commit or a hash', '00a1b2c', '00a1b2', '00a1b2'],
    ['a commit or a hash', `00${'a1'.repeat(19)}`, 'x00a1b2c', 'x00a1b2c'],
    ['a date', '2026-12-05', '2026-13-0005', '0005'],
    ['a date', '2026-05', '2026-13-05', '05'],
    ['a date', '2026-12-05', '2026-12-050', '050'],
    ['a date', '2026-01-01T09:05:00.05', '2026-0005', '0005'],
    ['a time or a duration', '09:05 and 1h05m', '09:75', '09'],
    ['a fraction or thousands', '0.05, 24.04, 60_000 and 1,005', '#0005', '0005'],
    ['a fraction or thousands', '0.0005', '.0005', '0005'],
    ['a fraction or thousands', '1,005', '1,0005', '0005'],
  ])('is %s: %j, and not %j', (name, spared, found, id) => {
    expect(ids(spared)).toEqual([]);
    expect(numberedIds(spared, [...SHAPES].filter(([other]) => other !== name).map(([, shape]) => shape))).not.toEqual([]);
    expect(ids(found)).toEqual([id]);
  });

  it.each([
    ['another number behind a comma', `${CONTRACT},ADR-0006`, ['ADR-0006']],
    ['another number in a query', `${CONTRACT}?x=ADR-0006`, ['ADR-0006']],
    ['another number in the words behind it', `(${CONTRACT}) ADR-0006`, ['ADR-0006']],
    ['a number behind the anchor', `${CONTRACT}#names_0006`, ['names_0006']],
    ['a branch', at('spec-core', 'main', 'docs/adr/0005-x.md'), ['adr/0005-x']],
    ['a short commit', at('spec-core', BASE.slice(0, 39), 'docs/adr/0005-x.md'), ['adr/0005-x']],
    ['the page of a folder', CONTRACT.replace('/blob/', '/tree/'), ['adr/0005-the-family-contract']],
    ['the raw text', CONTRACT.replace('/blob/', '/raw/'), ['adr/0005-the-family-contract']],
    ['another repository', at('example', COMMIT, 'docs/adr/0005-x.md'), ['adr/0005-x']],
    ['another owner', CONTRACT.replace('/spec-family/', '/someone/'), ['adr/0005-the-family-contract']],
    ['a file that is no Markdown', at('spec-core', COMMIT, 'docs/adr/0005-x.png'), ['adr/0005-x']],
  ])('is the address of a document at a full commit, up to its end, and not %s', (_, text, found) => {
    expect(ids(CONTRACT)).toEqual([]);
    expect(ids(`${CONTRACT}#adr-0005-the-family-contract`)).toEqual([]);
    expect(ids(text)).toEqual(found);
  });
});

describe('the finder does not see', () => {
  it.each(['decision 5', 'decision #5', 'the fifth decision', '5th decision', '1.0005', 'ADRNumber', 'readADRFile', 'XADR-5', 'A.D.R. 5', '①0005', 'x²0005', '0005bad', '0005add'])('%j', (text) => {
    expect(ids(text)).toEqual([]);
  });
});

/** The faults of files against a list, each in a few words. */
function faults(files: Readonly<Record<string, string>>, ...list: readonly Omit<Entry, 'why'>[]): string[] {
  const { miscounts, stale } = leftovers(new Map(Object.entries(files)), list.map((entry) => ({ why: 'a reason', ...entry })), BASE);
  return [...miscounts.map(({ file, id, lines: on, listed }) => `${file}:${on.join()} ${id} ${on.length}/${listed}`), ...stale];
}

describe('a link to an ADR', () => {
  const linked = (text: string, ...others: string[]): string[] => faults({ 'a.md': `${text}\n[ADR-0005](${CONTRACT})\n` }, { linked: { 'a.md': ['spec-core', ...others] } });

  it.each([
    `[ADR-0005](${CONTRACT})`,
    `[ADR-0005](${CONTRACT}#adr-0005-the-family-contract)`,
    `[ADR-0005, amended 2026-11-12](${CONTRACT})`,
    `[ADR-0005,\n  amended 2026-10-09, 2026-10-11\n  and 2026-10-12](${CONTRACT})`,
  ])('may have its number as its text: %j', (text) => {
    expect(linked(text)).toEqual([]);
  });

  it.each([
    ['another number', `[ADR-0006](${CONTRACT})`, 'ADR-0006'],
    ['a folder in front', `[ADR-0005](${at('spec-core', BASE, 'old/docs/adr/0005-x.md')})`, 'ADR-0005'],
    ['a longer number', `[ADR-00051](${CONTRACT})`, 'ADR-00051'],
    ['a longer word', `[xADR-0005](${CONTRACT})`, 'xADR-0005'],
    ['a range', `[ADR-0005 to 7](${CONTRACT})`, 'ADR-0005'],
    ['more words', `[ADR-0005 and the sixth](${CONTRACT})`, 'ADR-0005'],
    ['words in front', `[see ADR-0005](${CONTRACT})`, 'ADR-0005'],
    ['the number outside', `ADR-0005 (${CONTRACT})`, 'ADR-0005'],
    ['an image', `![ADR-0005](${CONTRACT})`, 'ADR-0005'],
    ['another commit of this repository', `[ADR-0005](${CONTRACT.replace(BASE, COMMIT)})`, 'ADR-0005'],
    ['a longer number of the file', `[ADR-0005](${at('spec-core', BASE, 'docs/adr/00051-x.md')})`, 'ADR-0005'],
    ['a path that goes on', `[ADR-0005](${at('spec-core', BASE, 'docs/adr/0005-x/../0006-y.md')})`, 'ADR-0005'],
    ['a repository that the entry does not name', `[ADR-0005](${at('spec-graph', COMMIT, 'docs/adr/0005-x.md')})`, 'ADR-0005'],
  ])('is not %s', (_, text, id) => {
    expect(linked(text)).toEqual([`a.md:1 ${id} 1/0`]);
  });

  it('is not two numbers, and not a path from here or an address on a branch', () => {
    expect(linked(`[ADR-0005 and ADR-0007](${CONTRACT})`)).toEqual(['a.md:1 ADR-0005 1/0', 'a.md:1 ADR-0007 1/0']);
    expect(linked('[ADR-0005](docs/adr/0005-x.md)')).toEqual(['a.md:1 ADR-0005 1/0', 'a.md:1 adr/0005-x 1/0']);
    expect(linked(`[ADR-0005](${CONTRACT.replace(BASE, 'main')})`)).toEqual(['a.md:1 ADR-0005 1/0', 'a.md:1 adr/0005-the-family-contract 1/0']);
  });

  it('may show another tool at any full commit, in a file whose entry names the tool', () => {
    expect(linked(`[ADR-0005](${at('spec-graph', COMMIT, 'docs/adr/0005-x.md')})`, 'spec-graph')).toEqual([]);
  });

  it('is a number like any other in a file that is not on the list for its links', () => {
    expect(faults({ 'a.md': `[ADR-0005](${CONTRACT})` })).toEqual(['a.md:1 ADR-0005 1/0']);
  });
});

describe('the list', () => {
  it('has the ids of a file as often as the file has them', () => {
    const text = 'ADR-0005, ADR-0005\n0007-x\n';
    expect(faults({ 'a.md': text }, { ids: { 'a.md': 'ADR-0005 ×2, 0007-x' } })).toEqual([]);
    expect(faults({ 'a.md': text }, { ids: { 'a.md': 'ADR-0005, 0007-x' } })).toEqual(['a.md:1,1 ADR-0005 2/1']);
    expect(faults({ 'a.md': text }, { ids: { 'a.md': 'ADR-0005 ×3, 0007-x' } })).toEqual(['a.md:1,1 ADR-0005 2/3']);
    expect(faults({ 'a.md': text }, { ids: { 'a.md': 'ADR-0005 ×2, 0007-x, 0008' } })).toEqual(['a.md: 0008 0/1']);
    expect(faults({ 'a.md': text }, { ids: { 'a.md': 'ADR-0005 ×2' } })).toEqual(['a.md:2 0007-x 1/0']);
  });

  it('adds what two reasons say of one file', () => {
    expect(faults({ 'a.md': 'ADR-0005 ADR-0005 012' }, { ids: { 'a.md': 'ADR-0005' } }, { ids: { 'a.md': '012, ADR-0005' } })).toEqual([]);
  });

  it.each<[string, readonly Omit<Entry, 'why'>[]]>([
    ['whole and by its ids', [{ whole: ['a.md'] }, { ids: { 'a.md': '0008' } }]],
    ['by its ids and whole', [{ ids: { 'a.md': '0008' } }, { whole: ['a.md'] }]],
    ['whole and by its ids in one entry', [{ whole: ['a.md'], ids: { 'a.md': '0008' } }]],
    ['whole and for its links', [{ whole: ['a.md'] }, { linked: { 'a.md': ['spec-core'] } }]],
    ['whole twice', [{ whole: ['a.md'] }, { whole: ['a.md'] }]],
    ['whole twice in one entry', [{ whole: ['a.md', 'a.md'] }]],
  ])('does not have a file %s: one of the two would not be read', (_, list) => {
    expect(faults({ 'a.md': `0007 [ADR-0005](${CONTRACT})` }, ...list)).toEqual(['a.md is on the list as a whole, and a second time. A whole file has no other place there.']);
  });

  it('does not have a file for its links twice, and has it once for them and once by its ids', () => {
    const text = `012 [ADR-0005](${CONTRACT})`;
    const links: Omit<Entry, 'why'> = { linked: { 'a.md': ['spec-core'] } };
    expect(faults({ 'a.md': text }, { ...links, ids: { 'a.md': '012' } })).toEqual([]);
    expect(faults({ 'a.md': text }, { linked: { 'a.md': ['spec-graph'] } }, links, { ids: { 'a.md': '012' } })).toEqual(['a.md is on the list for its links twice. One entry names all its repositories.']);
  });

  it('can have an id that is a property of every object', () => {
    expect(faults({ 'a.md': '' }, { ids: { 'a.md': 'constructor, __proto__' } })).toEqual(['a.md: constructor 0/1', 'a.md: __proto__ 0/1']);
  });

  it('has no file that is gone', () => {
    const gone = 'b.md is on the list, and is not in the repository.';
    expect(faults({ 'a.md': '' }, { ids: { 'b.md': '012' } })).toEqual([gone]);
    expect(faults({ 'a.md': '' }, { whole: ['b.md'] })).toEqual([gone]);
    expect(faults({ 'a.md': '' }, { linked: { 'b.md': ['spec-core'] } })).toEqual([gone]);
  });

  it('has a whole file only where there is a number, and one for its links only where there is one to each repository', () => {
    expect(faults({ 'a.md': 'ADR-0005 and 0007' }, { whole: ['a.md'] })).toEqual([]);
    expect(faults({ 'a.md': 'none' }, { whole: ['a.md'] })).toEqual(['a.md is on the list as a whole, and has no number.']);
    expect(faults({ 'a.md': 'none' }, { linked: { 'a.md': ['spec-core'] } })).toEqual(['a.md is on the list for links to an ADR of spec-core, and has none.']);
    expect(faults({ 'a.md': `[ADR-0005](${CONTRACT})` }, { linked: { 'a.md': ['spec-core', 'spec-graph'] } })).toEqual(['a.md is on the list for links to an ADR of spec-graph, and has none.']);
  });

  it('has an entry that waits for a folder no longer than the folder is there', () => {
    expect(faults({ 'old/a.md': '012' }, { until: 'old/', whole: ['old/a.md'] })).toEqual([]);
    expect(faults({ 'a.md': '012' }, { until: 'old/', ids: { 'a.md': '012' } })).toEqual(['old/ is gone, and this entry was to go with it: a reason']);
    expect(faults({ 'a.md': '012', 'more/old/b.md': '' }, { until: 'old/', ids: { 'a.md': '012' } })).toEqual(['old/ is gone, and this entry was to go with it: a reason']);
  });

  it('holds the name of a file like its text', () => {
    expect(faults({ 'docs/0005-x.md': '' })).toEqual(['docs/0005-x.md:0 0005-x 1/0']);
    expect(faults({ '0005-x/a.md': '' })).toEqual(['0005-x/a.md:0 0005-x 1/0']);
    expect(faults({ 'docs/0005-x.md': '' }, { ids: { 'docs/0005-x.md': '0005-x' } })).toEqual([]);
  });
});

describe('the message', () => {
  const said = (files: Readonly<Record<string, string>>, ...list: readonly Entry[]): string[] => {
    const text = message(leftovers(new Map(Object.entries(files)), list, BASE), list, BASE);
    return text === '' ? [] : text.split('\n');
  };

  it('names each number once and gives the advice once, with the whole line of each file', () => {
    const files = { 'docs/guide.md': 'ADR-0007\nadr-tools\nADR-0007\n', 'src/path/index.ts': '// ADR-0005\n', 'docs/0008-x.md': '' };
    expect(said(files, { why: 'a sample', ids: { 'docs/guide.md': 'ADR-0007, adr-tools' } })).toEqual([
      'Decisions here have names, not numbers. These numbers have to go, or be on the list:',
      '  docs/guide.md:1,3            ADR-0007 ×2, 1 on the list',
      '  src/path/index.ts:1          ADR-0005',
      '  docs/0008-x.md (its name)    0008-x',
      "- It cites a decision: write the rule's name. [[rule-name]] in a comment,",
      '  [rule-name](docs/rules/topic.md#rule-name) in Markdown. docs/rules/ has them.',
      '- It cites text that no rule took over: link to the old document at commit',
      `  ${BASE}, in words and without its number.`,
      '- It may stay if it is a sample of a made-up project, if it names something of',
      '  another project, or if its digits name no document. Then it goes on the list,',
      '  tests/leave-alone.ts, under that reason.',
      'The finished line of each file on the list:',
      "    'docs/guide.md': 'ADR-0007 ×2, adr-tools',",
      '    or under another reason, a line of its own with the new number',
      "    'src/path/index.ts': 'ADR-0005',",
      "    'docs/0008-x.md': '0008-x',",
    ]);
  });

  it('gives the line under each reason a file has', () => {
    const list = [
      { why: 'a sample', ids: { 'a.md': '012' } },
      { why: 'a word', ids: { 'a.md': 'ADR ×2' } },
    ];
    expect(said({ 'a.md': '012 ADR, ADR, ADR-0005' }, ...list).slice(-5)).toEqual([
      '    // a sample',
      "    'a.md': '012, ADR-0005',",
      '    // a word',
      "    'a.md': 'ADR ×2, ADR-0005',",
      '    or under another reason, a line of its own with the new number',
    ]);
    expect(said({ 'a.md': '012 ADR' }, ...list)).toEqual([
      'The list, tests/leave-alone.ts, has numbers that are gone:',
      '  a.md has ADR, the list ADR ×2.',
      'The finished line of each file on the list:',
      '    // a word',
      "    'a.md': 'ADR',",
    ]);
  });

  it('says of an entry that nothing is left of that its line goes', () => {
    expect(said({ 'a.md': '' }, { why: 'a sample', ids: { 'a.md': '012' } }).slice(1)).toEqual(['  a.md has no 012, the list 012.', 'The finished line of each file on the list:', "    delete the line of 'a.md'"]);
    expect(said({ 'a.md': '' }, { why: 'a sample', whole: ['b.md'] })).toEqual(['The list, tests/leave-alone.ts, does not fit the repository:', '  b.md is on the list, and is not in the repository.']);
  });

  it('gives the line once for a file with one number more and another gone', () => {
    expect(said({ 'a.md': '0007' }, { why: 'a sample', ids: { 'a.md': '012' } }).slice(-5)).toEqual([
      'The list, tests/leave-alone.ts, has numbers that are gone:',
      '  a.md has no 012, the list 012.',
      'The finished line of each file on the list:',
      "    'a.md': '0007',",
      '    or under another reason, a line of its own with the new number',
    ]);
  });

  it('gives a line that can be pasted where an id has an apostrophe', () => {
    expect(said({ 'a.md': "ADR '5'" }).at(-1)).toBe(`    'a.md': "ADR '5",`);
  });

  it('is empty when nothing is wrong', () => {
    expect(said({ 'a.md': 'a name' })).toEqual([]);
  });
});

describe('the tracked files', () => {
  const entry = (file: string, mode = '100644'): string => `${mode} ${COMMIT} 0\t${file}\0`;
  const read = (contents: Readonly<Record<string, string | Uint8Array>>) => (file: string): Uint8Array => {
    const content = contents[file];
    if (content === undefined) throw new Error('no such file');
    return typeof content === 'string' ? new TextEncoder().encode(content) : content;
  };

  it('are read whole, by the name git gives them', () => {
    expect([...tracked(entry('a b.md') + entry('é/run.sh', '100755'), read({ 'a b.md': 'one\n', 'é/run.sh': '\ufefftwo' }))]).toEqual([['a b.md', 'one\n'], ['é/run.sh', '\ufefftwo']]);
  });

  it.each([
    ['git lists none', '', 'git lists no file here.'],
    ['one is a symbolic link', entry('a.md', '120000'), 'a.md is not a plain file: git has it with mode 120000.'],
    ['one is another repository', entry('a.md', '160000'), 'a.md is not a plain file: git has it with mode 160000.'],
    ['one is not in the checkout', entry('gone.md'), 'gone.md is tracked by git, and cannot be read from the checkout.'],
    ['one is not UTF-8', entry('latin.md'), 'latin.md is not UTF-8.'],
    ['one holds a NUL', entry('nul.md'), 'nul.md holds a NUL, so it is no text.'],
  ])('fail when %s', (_, listing, error) => {
    expect(() => tracked(listing, read({ 'a.md': '', 'latin.md': Uint8Array.of(0x41, 0xe9), 'nul.md': 'a\0b' }))).toThrow(error);
  });
});
