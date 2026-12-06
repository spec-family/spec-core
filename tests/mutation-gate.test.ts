/**
 * The family's mutation gate (scripts/mutation/, docs/adr/0010-the-family-mutation-gate.md): what
 * its comments, its configuration check, its scope, its shards, its two kinds of Timeout, its
 * baseline and its merged report say, and how the report exits. Stryker's instrumenter is called
 * as a library here, on files written for the test; no mutant is run.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import {
  baselineFile,
  baselineKey,
  compareBaseline,
  configProblems,
  countProblems,
  dealPieces,
  directiveProblems,
  equivalentDirectives,
  hunkLines,
  inDiff,
  instrument,
  matchEquivalent,
  mutatesWith,
  mergeTests,
  mutantKey,
  parseEquivalentComment,
  pieces,
  readBaseline,
  share,
  shardIgnorer,
  shareRanges,
  tally,
  timeoutKind,
  undetected,
  type Location,
  type Mutant,
  type ShardReport,
} from '../scripts/mutation/lib.mjs';
import { planReporter } from '../scripts/mutation/plugins.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = join(ROOT, 'scripts', 'mutation', 'report.mjs');

/** The installed @stryker-mutator/core, and the version a package.json gives. */
const STRYKER = dirname(createRequire(import.meta.url).resolve('@stryker-mutator/core/package.json'));
const versionAt = (packageJson: string): string => (JSON.parse(readFileSync(packageJson, 'utf8')) as { version: string }).version;

const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) rmSync(directory, { recursive: true, force: true });
});
function directory(): string {
  const path = mkdtempSync(join(tmpdir(), 'spec-core-mutation-'));
  made.push(path);
  return path;
}
/** A directory holding these files, each written as given. */
function tree(files: Record<string, string>): string {
  const root = directory();
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  return root;
}

describe('a precise equivalence comment', () => {
  it('reads its mutator, original, replacement and reason, with code spans holding ": " and " -> "', () => {
    expect(parseEquivalentComment('  // mutation-equivalent next-line EqualityOperator `a <= b` -> `a < b`: equal values never reach here')).toEqual({
      mutator: 'EqualityOperator',
      original: 'a <= b',
      replacement: 'a < b',
      reason: 'equal values never reach here',
    });
    expect(parseEquivalentComment('// mutation-equivalent next-line StringLiteral `": "` -> `""`: the separator is ignored')).toMatchObject({ original: '": "', replacement: '""' });
    expect(parseEquivalentComment('// mutation-equivalent next-line StringLiteral `` `x` `` -> `""`: a span may hold backticks')).toMatchObject({ original: '`x`' });
  });

  it('is refused, with what is wrong, when it does not read as one', () => {
    const problem = (line: string): string => ('problem' in parseEquivalentComment(line) ? (parseEquivalentComment(line) as { problem: string }).problem : '');
    expect(problem('// mutation-equivalent EqualityOperator `a` -> `b`: r')).toContain('must start');
    expect(problem('// mutation-equivalent next-line Nothing `a` -> `b`: r')).toBe('"Nothing" is no Stryker mutator');
    expect(problem('// mutation-equivalent next-line Regex `a -> `b`: r')).toBe('the original must be followed by " -> "');
    expect(problem('// mutation-equivalent next-line Regex `a` -> `b`')).toBe('the replacement must be followed by ": " and a reason');
    expect(problem('// mutation-equivalent next-line Regex ` ` -> `b`: r')).toBe('the original is empty');
  });

  it('names the first line of code below it, past blank lines and other comments, and none above no code', () => {
    const root = tree({
      'src/a.ts': ['// mutation-equivalent next-line BooleanLiteral `true` -> `false`: r', '', '// another comment', 'export const a = true;', '// mutation-equivalent next-line BooleanLiteral `true` -> `false`: r', ''].join('\n'),
    });
    const { directives, problems } = equivalentDirectives(root, ['src/a.ts']);
    expect(directives.map((d) => [d.line, d.target])).toEqual([[1, 4]]);
    expect(problems).toEqual(['src/a.ts:5: a precise equivalence comment stands above no line of code']);
  });

  it("names the mutants of its mutator, original and replacement on its line, and a comment that names none is listed", async () => {
    const root = tree({
      'src/a.ts': [
        'export function f(a: number, b: number): boolean {',
        '  // mutation-equivalent next-line EqualityOperator `a <= b` -> `a < b`: r',
        '  return a <= b;',
        '}',
        '// mutation-equivalent next-line EqualityOperator `x === y` -> `x !== y`: stale',
        'export const g = 1;',
        '',
      ].join('\n'),
    });
    const all = await instrument(root, {}, new Map([['src/a.ts', true]]));
    const { directives } = equivalentDirectives(root, ['src/a.ts']);
    const { named, unmatched } = matchEquivalent(root, all, directives);
    expect([...named.keys()].map((k) => k.split(' ').slice(1).join(' '))).toEqual(['EqualityOperator "a < b"']);
    expect(unmatched.map((d) => d.line)).toEqual([5]);
  });
});

describe('the comments the plan reads', () => {
  it('take a Stryker disable of one mutator on one line with a reason, and refuse every other', async () => {
    const root = tree({
      'src/a.ts': [
        '// Stryker disable next-line StringLiteral: the label is never read',
        "export const a = 'x';",
        '// Stryker disable next-line StringLiteral',
        "export const b = 'x';",
        '// Stryker disable next-line StringLiteral,BooleanLiteral: two at once',
        '// Stryker disable all',
        '// Stryker restore all',
        '// mutation-equivalent next-line Regex `a` b: unreadable',
        '// Stryker disable next-line Regex: stacked above another comment',
        '// Stryker disable next-line StringLiteral: reaches the line under it',
        "export const c = 'x';",
        '// prose that mentions a Stryker disable is no directive, as Stryker reads none',
        "export const d = 'x';",
        '',
      ].join('\n'),
    });
    expect(await directiveProblems(root, ['src/a.ts'])).toEqual([
      'src/a.ts:3: // Stryker disable next-line StringLiteral',
      'src/a.ts:5: // Stryker disable next-line StringLiteral,BooleanLiteral: two at once',
      'src/a.ts:6: // Stryker disable all',
      'src/a.ts:7: // Stryker restore all',
      'src/a.ts:9: a Stryker disable stands right above the line of code it is for, one to a line: // Stryker disable next-line Regex: stacked above another comment',
      'src/a.ts:8: the original must be followed by " -> ": // mutation-equivalent next-line Regex `a` b: unreadable',
    ]);
  });
  it("read a directive where Stryker's own instrumenter honours one, and pass what it reads as none", async () => {
    // Each spelling stands above `a`, two mutants of one mutator, then `b`, one more. Beside each,
    // what the plan says of it, and the mutants Stryker's own instrumenter leaves out under it, by
    // line and mutator: each spelling the plan refuses is one Stryker honours.
    const code = ['export const a = 1 + 1 - 1;', "export const b = 'x';", ''];
    const cases: Array<{ name: string; spelling: string[]; refused: string[]; ignored: string[] }> = [
      {
        name: 'a block comment split over two lines',
        spelling: ['/*', 'Stryker disable all */'],
        refused: ['src/a.ts:1: /* Stryker disable all */'],
        ignored: ['3 ArithmeticOperator', '3 ArithmeticOperator', '4 StringLiteral'],
      },
      { name: 'a JSDoc comment', spelling: ['/** Stryker disable all */'], refused: [], ignored: [] },
      {
        // The restore is honoured: `z` stays left out and `a` and `b` are mutated again, where a
        // restore Stryker read as none would leave every mutant below the disable out.
        name: 'a restore',
        spelling: ['// Stryker disable all', 'export const z = 2 + 2;', '// Stryker restore all'],
        refused: ['src/a.ts:1: // Stryker disable all', 'src/a.ts:3: // Stryker restore all'],
        ignored: ['2 ArithmeticOperator'],
      },
      {
        name: 'a block comment on one line',
        spelling: ['/* Stryker disable next-line ArithmeticOperator: in a block */'],
        refused: ['src/a.ts:1: /* Stryker disable next-line ArithmeticOperator: in a block */'],
        ignored: ['2 ArithmeticOperator', '2 ArithmeticOperator'],
      },
      {
        // Babel leads the next statement with it, so every mutant from `a` on is left out.
        name: 'a directive after code',
        spelling: ["export const z = 'z'; // Stryker disable all"],
        refused: ["src/a.ts:1: export const z = 'z'; // Stryker disable all"],
        ignored: ['2 ArithmeticOperator', '2 ArithmeticOperator', '3 StringLiteral'],
      },
      { name: 'prose', spelling: ['// a note: Stryker disable all, as said'], refused: [], ignored: [] },
      { name: 'the rule', spelling: ['// Stryker disable next-line ArithmeticOperator: the sum is never read'], refused: [], ignored: ['2 ArithmeticOperator', '2 ArithmeticOperator'] },
    ];
    for (const { name, spelling, refused, ignored } of cases) {
      const root = tree({ 'src/a.ts': [...spelling, ...code].join('\n') });
      expect(await directiveProblems(root, ['src/a.ts']), name).toEqual(refused);
      const left = (await instrument(root, {}, new Map([['src/a.ts', true]]))).filter((m) => m.status === 'Ignored');
      expect(left.map((m) => `${m.sl} ${m.mutator}`), name).toEqual(ignored);
      if (refused.length > 0) continue;
      // A spelling the plan passes leaves out nothing, or only what the rule allows: the next
      // line's mutants of one mutator. The rule's own spelling leaves some out.
      if (name === 'the rule') expect(left.length, name).toBeGreaterThan(0);
      expect(left.every((m) => m.sl === spelling.length + 1 && m.mutator === 'ArithmeticOperator'), name).toBe(true);
    }
  });

  it("read a JavaScript file with the parser plugins the configuration names, as Stryker's own JavaScript parser does", async () => {
    const root = tree({ 'src/a.js': ['// Stryker disable next-line ArithmeticOperator: the sum is never read', 'export const a = <b>{1 + 1}</b>;', ''].join('\n') });
    const files = new Map<string, true>([['src/a.js', true]]);
    // Stryker's own plugins read JSX.
    expect(await directiveProblems(root, ['src/a.js'])).toEqual([]);
    expect((await instrument(root, {}, files)).map((m) => `${m.sl} ${m.mutator} ${m.status}`)).toEqual(['2 ArithmeticOperator Ignored']);
    // `mutator.plugins` takes their place: without `jsx`, neither Stryker nor the plan reads the file.
    const unread = "Support for the experimental syntax 'jsx' isn't currently enabled";
    await expect(instrument(root, { plugins: [] }, files)).rejects.toThrow(unread);
    await expect(directiveProblems(root, ['src/a.js'], { plugins: [] })).rejects.toThrow(unread);
    expect(await directiveProblems(root, ['src/a.js'], { plugins: ['jsx'] })).toEqual([]);
  });

  it('are read with the instrumenter of Stryker 10.1.1, whose directive expression and parsers the plan was checked against', () => {
    // As the plan resolves it, from scripts/mutation/, and as Stryker's core does. Another version
    // fails here until the reader is checked against it again (docs/adr/0010-the-family-mutation-gate.md).
    const fromPlan = createRequire(join(ROOT, 'scripts', 'mutation', 'lib.mjs')).resolve('@stryker-mutator/instrumenter/package.json');
    const fromStryker = createRequire(join(STRYKER, 'package.json')).resolve('@stryker-mutator/instrumenter/package.json');
    expect([versionAt(fromPlan), versionAt(fromStryker)]).toEqual(['10.1.1', '10.1.1']);
  });
});

describe('the configuration check', () => {
  it('passes a configuration that leaves every mutant to the comments, and names each breach', () => {
    expect(configProblems({ mutate: ['src/**/*.ts'], coverageAnalysis: 'perTest', thresholds: { high: 90, low: 80, break: null } })).toEqual([]);
    expect(
      configProblems({
        mutate: [],
        mutator: { excludedMutations: ['Regex'] },
        ignorers: ['mine'],
        ignoreStatic: true,
        incremental: true,
        thresholds: { break: 90 },
        coverageAnalysis: 'off',
      }),
    ).toHaveLength(7);
  });
});

describe('the two kinds of Timeout', () => {
  it("count the hit counter's as caught and the clock's as undetected, and tally them apart", () => {
    const hit = { status: 'Timeout', reason: 'Hit limit reached (501/500)' };
    const clock = { status: 'Timeout', reason: undefined };
    const odd = { status: 'Timeout', reason: 'Hit limit reached, more or less' };
    expect([timeoutKind(hit), timeoutKind(clock), timeoutKind(odd)]).toEqual(['hit-limit', 'clock', 'clock']);
    expect([hit, clock, { status: 'Survived' }, { status: 'NoCoverage' }, { status: 'Killed' }].map(undetected)).toEqual([false, true, true, true, false]);
    expect(tally([hit, clock, odd, { status: 'Killed' }])).toMatchObject({ Killed: 1, Timeout: 3, HitLimit: 1, Clock: 2 });
  });
});

/** A git repository holding these files on `main`, committed. */
function repository(files: Record<string, string>): string {
  const root = tree(files);
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'base');
  return root;
}
function git(root: string, ...args: string[]): string {
  const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
}

describe('the diff scope', () => {
  it('takes the added and changed lines, and both sides of a deletion', () => {
    const diff = ['diff --git a/src/a.ts b/src/a.ts', '--- a/src/a.ts', '+++ b/src/a.ts', '@@ -3 +3,2 @@', '-c', '+C', '+C2', '@@ -10,2 +11,0 @@', '-j', '-k', ''].join('\n');
    const lines = new Map([['src/a.ts', hunkLines(diff)]]);
    expect([...lines.get('src/a.ts')!].sort((a, b) => a - b)).toEqual([3, 4, 11, 12]);
    const at = (sl: number, el: number): Location => ({ file: 'src/a.ts', sl, sc: 0, el, ec: 1 });
    expect([inDiff(lines, at(1, 2)), inDiff(lines, at(2, 3)), inDiff(lines, at(12, 12)), inDiff(lines, at(13, 20))]).toEqual([false, true, true, false]);
  });

  it("never reads a line of the file as a header, in git's own output: an added line that starts `++ ` or `@@ ` is a line", () => {
    const root = repository({ 'src/z.ts': ['const a = 1;', 'const b = `', 'c', 'const d = 4;', ''].join('\n') });
    writeFileSync(join(root, 'src/z.ts'), ['const a = 1;', '++ x', '@@ -9 +99 @@', 'const b = `', 'C', 'const d = 4;', ''].join('\n'));
    const diff = git(root, 'diff', '-U0', '--no-renames', '--', 'src/z.ts');
    // git writes the added lines as `+++ x` and `+@@ -9 +99 @@`.
    expect(diff).toContain('\n+++ x\n');
    expect([...hunkLines(diff)].sort((a, b) => a - b)).toEqual([2, 3, 5]);
    expect(() => hunkLines('@@ -1,2 +1,2 @@\n-a\n+b\n')).toThrow('a hunk of the diff ends before the lines its header counts');
  });
});

describe('the listing', () => {
  it("takes the files Stryker's mutate patterns take, read as Stryker reads them: absolute, in order, and no dot directory", async () => {
    const root = directory();
    const takes = await mutatesWith(['./src/**/*.ts', '!src/b.ts'], root);
    expect(['src/a.ts', 'src/b.ts', 'src/.hidden/c.ts', 'lib/d.ts', 'src/deep/e.ts'].filter(takes)).toEqual(['src/a.ts', 'src/deep/e.ts']);
    expect(['src/a.ts'].filter(await mutatesWith(['src/**/*.ts', '!./src/a.ts'], root))).toEqual([]);
  });
});

// --------------------------------------------------------------------------------- the plan, end to end

const PLAN = join(ROOT, 'scripts', 'mutation', 'plan.mjs');
const CONFIG = (mutate: string[]): string => `export default { mutate: ${JSON.stringify(mutate)}, coverageAnalysis: 'perTest', thresholds: { high: 80, low: 60, break: null } };\n`;

function plan(root: string, ...args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [PLAN, ...args], { cwd: root, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

describe('the plan, run on a repository', () => {
  it('lists the mutants of the lines a branch changes, from its merge base, in a file whose name has a space and past a line that reads as a header', () => {
    const root = repository({
      'stryker.config.mjs': CONFIG(['./src/**/*.ts']),
      'src/a.ts': ['export const a = 1 + 1;', 'export const b = 2 + 2;', 'export const t = `', 'x', '`;', 'export const e = 5 + 5;', ''].join('\n'),
    });
    git(root, 'checkout', '-q', '-b', 'change');
    // The line read as a header stands in a hunk with one after it: a hunk the reader lost its place in would lose the last.
    writeFileSync(join(root, 'src/a.ts'), ['export const a = 1 + 1;', 'export const b = 2 - 2;', 'export const t = `', '++ x', '`;', 'export const e = 5 * 5;', ''].join('\n'));
    writeFileSync(join(root, 'src/x y.ts'), 'export const y = 3 * 3;\n');
    git(root, 'add', '-A');
    git(root, 'commit', '-q', '-m', 'change');
    const out = join(directory(), 'plan');
    const result = plan(root, 'scope', '--scope', 'diff', '--base', 'main', '--out', out);
    expect(result.stderr).not.toContain('::error::');
    expect(result.status).toBe(0);
    const scope = JSON.parse(readFileSync(join(out, 'scope.json'), 'utf8'));
    const where = (scope.planned as Mutant[]).map((m) => `${m.file}:${m.sl} ${m.mutator}`);
    expect(where).toContain('src/a.ts:2 ArithmeticOperator');
    expect(where).toContain('src/a.ts:6 ArithmeticOperator');
    expect(where).toContain('src/x y.ts:1 ArithmeticOperator');
    expect(where.filter((w) => w.startsWith('src/a.ts:1 '))).toEqual([]);
    expect(result.stdout).toBe(`mutants=${where.length}\n`);
  });

  it("deals the scope to shards by Stryker's plan, and fails where that plan holds fewer mutants than the listing", () => {
    const root = repository({ 'stryker.config.mjs': CONFIG(['src/**/*.ts']), 'src/a.ts': 'export const a = 1 + 1;\nexport const b = 2 > 1;\n' });
    const out = join(directory(), 'plan');
    expect(plan(root, 'scope', '--scope', 'full', '--out', out).status).toBe(0);
    const planned = JSON.parse(readFileSync(join(out, 'scope.json'), 'utf8')).planned as Mutant[];
    expect(planned.length).toBeGreaterThan(1);
    const costs = (list: Mutant[]): string => {
      const file = join(directory(), 'costs.json');
      writeFileSync(file, JSON.stringify({ complete: true, timing: { net: 10, overhead: 5, tests: 1 }, mutants: list.map((m) => ({ ...m, netTime: 10, static: false })) }));
      return file;
    };
    const dealt = plan(root, 'deal', '--out', out, '--costs', costs(planned));
    expect(dealt.stderr).not.toContain('::error::');
    expect(dealt.status).toBe(0);
    const made = JSON.parse(readFileSync(join(out, 'plan.json'), 'utf8'));
    expect(made.shards).toBe(1);
    expect((made.mutants as Array<{ shard: number }>).every((m) => m.shard === 0)).toBe(true);
    const short = plan(root, 'deal', '--out', out, '--costs', costs(planned.slice(1)));
    expect(short.status).toBe(1);
    expect(short.stderr).toContain('planned 1 mutant(s) fewer than the listing');
  });

  it('refuses a configuration whose mutate patterns take no file, rather than plan nothing and pass', () => {
    const root = repository({ 'stryker.config.mjs': CONFIG(['lib/**/*.ts']), 'src/a.ts': 'export const a = 1 + 1;\n' });
    const result = plan(root, 'scope', '--scope', 'full', '--out', join(directory(), 'plan'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`mutate patterns take no file git tracks: ["lib/**/*.ts"]`);
  });
});

describe('the shards', () => {
  const source = [
    'export function f(a: number, b: number): number {',
    '  if (a > b && b > 0) return a + b;',
    '  return a - b * 2;',
    '}',
    'export const g = (x: string): boolean => x === "y" || x.length > 3;',
    '',
  ].join('\n');

  it('hold every mutant of the scope exactly once, as each shard lists its own share with its ignorer', async () => {
    const root = tree({ 'src/a.ts': source });
    const all = await instrument(root, {}, new Map([['src/a.ts', true]]));
    expect(all.length).toBeGreaterThan(10);
    const list = pieces(all, () => true, 2);
    const shards = dealPieces(list, 3, () => 1);
    const listed: string[] = [];
    for (const [k, s] of shards.entries()) {
      const mine = share(k, s);
      const ranges = new Map([['src/a.ts', shareRanges(mine)]]);
      const run = await instrument(root, {}, ranges, [shardIgnorer(root, mine)]);
      listed.push(...run.filter((m) => m.status !== 'Ignored').map(mutantKey));
    }
    expect(countProblems(all.map(mutantKey), listed)).toEqual([]);
  });

  it('hold only the scope, and none of what lies around it', async () => {
    const root = tree({ 'src/a.ts': source });
    const all = await instrument(root, {}, new Map([['src/a.ts', true]]));
    const inScope = (m: Mutant): boolean => m.sl === 3;
    const list = pieces(all, inScope, 16);
    const shards = dealPieces(list, 2, () => 1);
    expect(countProblems(all.filter(inScope).map(mutantKey), shards.flatMap((s) => s.pieces.flatMap((p) => p.mutants.map(mutantKey))))).toEqual([]);
  });

  it('are dealt by cost, the costliest piece first, so each ends within a piece of the others', () => {
    const at = (sl: number): Mutant => ({ file: 'src/a.ts', sl, sc: 0, el: sl, ec: 1, mutator: 'Regex', replacement: 'x' });
    const list = [1, 2, 3, 4, 5, 6].map((sl) => ({ kind: 'unit' as const, root: at(sl), locations: [at(sl)], mutants: [at(sl)] }));
    const costs = new Map([[1, 100], [2, 10], [3, 10], [4, 10], [5, 60], [6, 30]]);
    const shards = dealPieces(list, 2, (m) => costs.get(m.sl)!);
    expect(shards.map((s) => s.cost)).toEqual([110, 110]);
    expect(shards.map((s) => s.pieces.map((p) => p.root.sl))).toEqual([[1, 3], [2, 4, 5, 6]]);
    expect(dealPieces(list, 2, (m) => costs.get(m.sl)!)).toEqual(shards);
  });
});

describe('the baseline', () => {
  const lines = ['const a = 1;', 'export const b = a + 2;'];
  const m = (sl: number, sc: number, ec: number, replacement: string): Mutant => ({ file: 'src/a.ts', sl, sc, el: sl, ec, mutator: 'ArithmeticOperator', replacement });

  it('keys a mutant by its file, mutator, original and replacement, never its line', () => {
    const moved = ['// a comment above', ...lines];
    expect(baselineKey(lines, m(2, 17, 22, 'a - 2'))).toBe(baselineKey(moved, m(3, 17, 22, 'a - 2')));
    expect(baselineKey(lines, m(2, 17, 22, 'a - 2'))).toBe(JSON.stringify(['src/a.ts', 'ArithmeticOperator', 'a + 2', 'a - 2']));
  });

  it('names what is new and what is gone, counting two mutants of one key', () => {
    const k = (x: string): string => JSON.stringify(['src/a.ts', 'Regex', x, 'y']);
    const known = new Map([[k('a'), 1], [k('b'), 2]]);
    const now = new Map([[k('a'), 2], [k('b'), 1], [k('c'), 1]]);
    expect(compareBaseline(known, now)).toEqual({ added: [[k('a'), 1], [k('c'), 1]], gone: [[k('b'), 1]] });
  });

  it('is written sorted and read back, and a file that is no baseline is refused', () => {
    const counts = new Map([[JSON.stringify(['src/b.ts', 'Regex', 'x', 'y']), 1], [JSON.stringify(['src/a.ts', 'Regex', 'x', 'y']), 2]]);
    const file = baselineFile(counts);
    expect(file.entries.map((e) => [e.file, e.count])).toEqual([['src/a.ts', 2], ['src/b.ts', 1]]);
    expect(readBaseline(JSON.parse(JSON.stringify(file)))).toEqual(new Map([...counts].reverse()));
    expect(() => readBaseline({ schemaVersion: 2, entries: [] })).toThrow('no { schemaVersion: 1');
    expect(() => readBaseline({ schemaVersion: 1, entries: [{ file: 'a', mutator: 'b', original: 'c', replacement: 'd', count: 0 }] })).toThrow('is no { file');
  });
});

describe("the shards' tests merged", () => {
  const test = (id: string, name: string, line?: number) => ({ id, name, ...(line === undefined ? {} : { location: { start: { line, column: 3 } } }) });

  it('are one test across shards by file, name and place, and two of one name at two places stay two', () => {
    const a: ShardReport = { testFiles: { 't.ts': { tests: [test('0', 'row', 7), test('1', 'row', 9)] } } };
    const b: ShardReport = { testFiles: { 't.ts': { tests: [test('5', 'row', 9), test('6', 'row', 7), test('7', 'other', 11)] } } };
    const { testFiles, local } = mergeTests([a, undefined, b]);
    expect(testFiles['t.ts']!.tests.map((t) => [t.id, t.name, t.location?.start.line])).toEqual([['0', 'row', 7], ['1', 'row', 9], ['2', 'other', 11]]);
    expect([...local[2]!]).toEqual([['5', '1'], ['6', '0'], ['7', '2']]);
  });

  it('refuse two tests of one name at one place, which cannot be told apart', () => {
    expect(() => mergeTests([{ testFiles: { 't.ts': { tests: [test('0', 'row'), test('1', 'row')] } } }])).toThrow('shard 0 has two tests named "row" in t.ts with no location');
  });
});

describe('the plan reporter', () => {
  it("writes Stryker's plan with each mutant's estimate, then stops the run; with no file named it does nothing", () => {
    const dir = directory();
    const out = join(dir, 'plan.json');
    let stopped = 0;
    const reporter = planReporter(out, () => (stopped += 1));
    reporter.onDryRunCompleted({ timing: { net: 900, overhead: 300 }, result: { tests: [{}, {}] } });
    const mutant = (id: string, line: number, isStatic: boolean) => ({ id, fileName: join(process.cwd(), 'src/a.ts'), location: { start: { line, column: 2 }, end: { line, column: 5 } }, mutatorName: 'Regex', replacement: '/x/', static: isStatic });
    reporter.onMutationTestingPlanReady({
      mutantPlans: [
        { plan: 'Run', netTime: 120, mutant: mutant('1', 0, false), runOptions: { testFilter: ['a', 'b'] } },
        { plan: 'Run', netTime: 900, mutant: mutant('2', 4, true), runOptions: {} },
        { plan: 'EarlyResult', mutant: { ...mutant('3', 6, false), status: 'Ignored', statusReason: 'why' } },
      ],
    });
    expect(stopped).toBe(1);
    const written = JSON.parse(readFileSync(out, 'utf8'));
    expect(written.timing).toEqual({ net: 900, overhead: 300, tests: 2 });
    expect(written.mutants.map((m: Record<string, unknown>) => [m['file'], m['sl'], m['netTime'], m['static'], m['tests'], m['status'] ?? null])).toEqual([
      ['src/a.ts', 1, 120, false, 2, null],
      ['src/a.ts', 5, 900, true, null, null],
      ['src/a.ts', 7, 0, false, null, 'Ignored'],
    ]);
    const idle = planReporter(undefined, () => (stopped += 1));
    idle.onMutationTestingPlanReady({ mutantPlans: [] });
    expect(stopped).toBe(1);
  });
});

// ------------------------------------------------------------------------------------- report

interface Planned extends Location {
  mutator: string;
  replacement: string;
  shard: number;
}

const SOURCE = ['export const a = 1;', 'export const b = 2;', 'export const c = 3;', 'export const d = 4;', ''].join('\n');
const at = (sl: number, shard = 0): Planned => ({ file: 'src/a.ts', sl, sc: 17, el: sl, ec: 18, mutator: 'ArithmeticOperator', replacement: '0', shard });

/** A run: a plan of these mutants, and each shard's report with these outcomes. */
function run(outcomes: Array<{ m: Planned; status: string; reason?: string }>, extra: Record<string, unknown> = {}, shards = 1): { plan: string; reports: string; out: string } {
  const root = directory();
  const plan = join(root, 'plan');
  mkdirSync(plan);
  writeFileSync(
    join(plan, 'plan.json'),
    JSON.stringify({ scope: 'diff', described: 'the diff', base: 'origin/main', baseSha: 'b'.repeat(40), mergeBase: 'b'.repeat(40), head: 'a'.repeat(40), shards, mutants: outcomes.map((o) => o.m), ignored: [], equivalent: [], ...extra }),
  );
  for (let k = 0; k < shards; k += 1) {
    const dir = join(root, 'reports', `mutation-shard-${k}`);
    mkdirSync(dir, { recursive: true });
    const mutants = outcomes
      .filter((o) => o.m.shard === k)
      .map((o, n) => ({ id: String(n), mutatorName: o.m.mutator, replacement: o.m.replacement, location: { start: { line: o.m.sl, column: o.m.sc + 1 }, end: { line: o.m.el, column: o.m.ec + 1 } }, status: o.status, statusReason: o.reason, killedBy: o.status === 'Killed' ? ['0'] : [], coveredBy: ['0'] }));
    writeFileSync(join(dir, 'mutation.json'), JSON.stringify({ schemaVersion: '1.0', files: { 'src/a.ts': { language: 'typescript', source: SOURCE, mutants } }, testFiles: { 'tests/a.test.ts': { tests: [{ id: '0', name: 'a', location: { start: { line: 3, column: 3 } } }] } } }));
  }
  return { plan, reports: join(root, 'reports'), out: join(root, 'out') };
}

function report(dirs: { plan: string; reports: string; out: string }, ...flags: string[]): { status: number | null; summary: Record<string, unknown>; text: string } {
  const result = spawnSync(process.execPath, [REPORT, '--plan', dirs.plan, '--reports', dirs.reports, '--out', dirs.out, ...flags], { encoding: 'utf8' });
  return { status: result.status, summary: JSON.parse(readFileSync(join(dirs.out, 'summary.json'), 'utf8')), text: readFileSync(join(dirs.out, 'summary.md'), 'utf8') };
}

describe('the report', () => {
  it('fails the gate on an unexplained mutant and on a Timeout of the clock, and the plain report does not', () => {
    const dirs = run([
      { m: at(1), status: 'Killed' },
      { m: at(2), status: 'Survived' },
      { m: at(3), status: 'NoCoverage' },
      { m: at(4), status: 'Timeout' },
    ]);
    const gated = report(dirs, '--gate');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 2 unexplained mutant(s) and 1 Timeout(s) of the clock');
    expect(gated.summary['unexplained']).toHaveLength(2);
    expect(gated.summary['clockTimeouts']).toEqual([{ mutant: 'src/a.ts:4:18 ArithmeticOperator → 0', reason: null }]);
    expect(report(run([{ m: at(2), status: 'Survived' }])).status).toBe(0);
  });

  it("passes the gate on a Timeout of the hit counter, and shows both kinds in the table", () => {
    const dirs = run([
      { m: at(1), status: 'Killed' },
      { m: at(2), status: 'Timeout', reason: 'Hit limit reached (1001/1000)' },
    ]);
    const gated = report(dirs, '--gate');
    expect(gated.status).toBe(0);
    expect(gated.summary['counts']).toMatchObject({ Killed: 1, HitLimit: 1, Clock: 0 });
    expect(gated.text).toContain('| **All** | 100.00% | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |');
  });

  it('counts a mutant a precise comment names as Ignored while it survives, and fails when a test kills it', () => {
    const named = { ...at(2), reason: 'the value is never read', comment: 'src/a.ts:1' };
    const survives = report(run([{ m: at(2), status: 'Survived' }], { equivalent: [named] }), '--gate');
    expect(survives.status).toBe(0);
    expect(survives.summary['ignoredWithReason']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: 'mutation-equivalent: the value is never read' }]);
    const killed = report(run([{ m: at(2), status: 'Killed' }], { equivalent: [named] }));
    expect(killed.status).toBe(1);
    expect(killed.summary['refutedComments']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', comment: 'src/a.ts:1', outcome: 'Killed' }]);
  });

  it('does not stand when a planned mutant is missing, when a shard left no report, or when Stryker could not start', () => {
    const dirs = run([{ m: at(1), status: 'Killed' }, { m: at(2, 1), status: 'Killed' }], {}, 2);
    rmSync(join(dirs.reports, 'mutation-shard-1'), { recursive: true });
    const missing = report(dirs);
    expect(missing.status).toBe(1);
    expect(missing.summary['problems']).toEqual(['shard 1 left no report', 'src/a.ts:2:17-2:18 ArithmeticOperator "0" in shard 1: expected 1 more time(s)']);
    const failed = report(run([]), '--stryker-result', 'failed');
    expect(failed.status).toBe(1);
    expect(String((failed.summary['problems'] as string[])[0])).toContain('Stryker itself cannot start');
  });

  it('does not stand when a mutant is reported twice, when a shard reports one no plan holds, or one from the wrong shard', () => {
    const twice = report(run([{ m: at(1), status: 'Killed' }, { m: at(1), status: 'Killed' }], { mutants: [at(1)] }));
    expect(twice.status).toBe(1);
    expect(twice.summary['problems']).toEqual(['src/a.ts:1:17-1:18 ArithmeticOperator "0" in shard 0: found 1 more time(s) than expected']);
    const extra = report(run([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Survived' }], { mutants: [at(1)] }), '--gate');
    expect(extra.status).toBe(1);
    expect(extra.summary['problems']).toEqual(['src/a.ts:2:17-2:18 ArithmeticOperator "0" in shard 0: found 1 more time(s) than expected']);
    const moved = report(run([{ m: at(1, 1), status: 'Killed' }], { mutants: [at(1, 0)] }, 2));
    expect(moved.status).toBe(1);
    expect(moved.summary['problems']).toEqual([
      'src/a.ts:1:17-1:18 ArithmeticOperator "0" in shard 0: expected 1 more time(s)',
      'src/a.ts:1:17-1:18 ArithmeticOperator "0" in shard 1: found 1 more time(s) than expected',
    ]);
  });

  it('fails either gate on a mutant that ended in an error, and names it, where the plain report lists it', () => {
    const dirs = run([
      { m: at(1), status: 'Killed' },
      { m: at(2), status: 'RuntimeError', reason: 'the worker exited\nwith code 1' },
      { m: at(3), status: 'CompileError' },
    ]);
    const gated = report(dirs, '--gate');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 2 mutant(s) that ended in an error, with no verdict');
    expect(gated.summary['errors']).toEqual([
      { status: 'RuntimeError', mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: 'the worker exited\nwith code 1' },
      { status: 'CompileError', mutant: 'src/a.ts:3:18 ArithmeticOperator → 0', reason: null },
    ]);
    expect(gated.text).toContain('RuntimeError src/a.ts:2:18 ArithmeticOperator → 0: the worker exited\n');
    const scheduled = run([{ m: at(2), status: 'RuntimeError' }], { scope: 'full' });
    const baseline = join(scheduled.plan, '..', 'mutation-baseline.json');
    writeFileSync(baseline, JSON.stringify({ schemaVersion: 1, entries: [] }));
    const weekly = report(scheduled, '--baseline', baseline, '--gate-baseline');
    expect(weekly.status).toBe(1);
    expect(weekly.summary['verdict']).toBe('fails: 1 mutant(s) that ended in an error, with no verdict');
    const plain = report(run([{ m: at(2), status: 'RuntimeError' }]));
    expect(plain.status).toBe(0);
    expect(plain.summary['errors']).toHaveLength(1);
  });

  it('passes a scope that holds no mutant', () => {
    expect(report(run([]), '--gate').status).toBe(0);
  });

  it('sets a full run beside the baseline, writes the next one, and fails with --gate-baseline on what is new', () => {
    const dirs = run([{ m: at(1), status: 'Survived' }, { m: at(2), status: 'Survived' }, { m: at(3), status: 'Timeout' }], { scope: 'full' });
    const baseline = join(dirs.plan, '..', 'mutation-baseline.json');
    const key = (n: string) => ({ file: 'src/a.ts', mutator: 'ArithmeticOperator', original: n, replacement: '0', count: 1 });
    writeFileSync(baseline, JSON.stringify({ schemaVersion: 1, entries: [key('1'), key('2'), key('4')] }));
    const alone = report(dirs, '--baseline', baseline);
    expect(alone.status).toBe(0);
    expect(alone.summary['baseline']).toMatchObject({ present: true, known: 3, added: [key('3')], gone: [key('4')] });
    expect(JSON.parse(readFileSync(join(dirs.out, 'baseline.next.json'), 'utf8')).entries).toEqual([key('1'), key('2'), key('3')]);
    expect(report(dirs, '--baseline', baseline, '--gate-baseline').status).toBe(1);
    expect(report(run([{ m: at(1), status: 'Survived' }]), '--baseline', baseline).summary['problems']).toEqual(["a baseline is set beside a full run only, and this run's scope is diff"]);
  });

  it("merges the shards into one Stryker report, each test once and each mutant's tests mapped to it", () => {
    const dirs = run([{ m: at(1), status: 'Killed' }, { m: at(2, 1), status: 'Survived' }], {}, 2);
    report(dirs);
    const merged = JSON.parse(readFileSync(join(dirs.out, 'merged.json'), 'utf8'));
    expect(merged.testFiles['tests/a.test.ts'].tests).toEqual([{ id: '0', name: 'a', location: { start: { line: 3, column: 3 } } }]);
    expect(merged.files['src/a.ts'].mutants.map((m: Record<string, unknown>) => [m['id'], m['status'], m['coveredBy']])).toEqual([
      ['0-0', 'Killed', ['0']],
      ['1-0', 'Survived', ['0']],
    ]);
  });
});
