/**
 * The family's mutation gate (scripts/mutation/, docs/adr/0010-the-family-mutation-gate.md): what
 * its comments, its configuration check, its scope, its shards, its two kinds of Timeout, the
 * worker crashes it reads, its baseline and its merged report say, how the report exits, and
 * spec-core's own run of it.
 * Stryker's instrumenter is called as a library here, on files written for the test, and Stryker's
 * own files are read for the templates of a crash's reason; no mutant is run.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import {
  CONCURRENCY,
  CONFIRM_CONCURRENCY,
  CONFIRM_FACTOR,
  CONFIRM_FILE_ENV,
  CONFIRM_REPORT,
  FIRST_REPORT,
  LIMIT_FACTOR_ENV,
  MAX_SHARDS,
  SHARD_MINUTES,
  TIME_LIMIT_REASON,
  V1_KIND,
  WORKER_CRASH_REASONS,
  type WorkerCrash,
  baselineFile,
  baselineKey,
  baselineKind,
  compareBaseline,
  confirmSet,
  configProblems,
  countProblems,
  dealPieces,
  directiveProblems,
  entryKey,
  equivalentDirectives,
  hunkLines,
  inDiff,
  instrument,
  isTimeLimitKill,
  isWorkerCrash,
  killEvidence,
  limitFactor,
  matchEquivalent,
  mergeConfirmed,
  mutatedFiles,
  mutatesWith,
  mergeTests,
  mutantKey,
  parseEquivalentComment,
  pieces,
  printedCode,
  readBaseline,
  share,
  shardIgnorer,
  shareRanges,
  storedCode,
  tally,
  timeoutKind,
  undetected,
  withoutMutants,
  workerCrash,
  type Confirm,
  type ConfirmEntry,
  type Location,
  type Mutant,
  type ShardReport,
  type StrykerReport,
} from '../scripts/mutation/lib.mjs';
import { planReporter } from '../scripts/mutation/plugins.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = join(ROOT, 'scripts', 'mutation', 'report.mjs');

/** The installed @stryker-mutator/core, its version, and one of its own files. */
const STRYKER = dirname(createRequire(import.meta.url).resolve('@stryker-mutator/core/package.json'));
const versionAt = (packageJson: string): string => (JSON.parse(readFileSync(packageJson, 'utf8')) as { version: string }).version;
const strykerFile = (name: string): string => readFileSync(join(STRYKER, 'dist', 'src', name), 'utf8');

interface Crash {
  pid: number;
  code: number | null;
  signal: string | null;
  output: string;
}

/**
 * The reason Stryker gives a mutant whose worker crashed twice, made as Stryker makes it: its retry's
 * `ERROR_MESSAGE` before the last error, and that error a ChildProcessCrashedError whose message is
 * filled in from its template literal, each read from the installed dist, and written by Stryker's
 * own errorToString. A template that changes its words or its placeholders fails here.
 */
async function crashReasons(): Promise<(crash: Crash) => string> {
  const prefix = /^const ERROR_MESSAGE = '([^'\\]*)';$/m.exec(strykerFile('test-runner/retry-rejected-decorator.js'))?.[1];
  if (prefix === undefined) throw new Error("Stryker's retry holds no ERROR_MESSAGE where this test reads it");
  const template = /new ChildProcessCrashedError\(this\.worker\.pid, `([^`]*)`, code, signal\)/.exec(strykerFile('child-proxy/child-process-proxy.js'))?.[1];
  if (template === undefined) throw new Error("Stryker's child process proxy makes no ChildProcessCrashedError where this test reads it");
  const placeholders = JSON.stringify([...template.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1]));
  if (placeholders !== JSON.stringify(['this.worker.pid', 'code', "signal || 'without signal'", 'stdoutAndStderr()'])) throw new Error(`Stryker's crash template has other placeholders: ${placeholders}`);
  const from = createRequire(join(STRYKER, 'package.json'));
  const { errorToString } = (await import(pathToFileURL(from.resolve('@stryker-mutator/util')).href)) as { errorToString(error: unknown): string };
  const { ChildProcessCrashedError } = (await import(pathToFileURL(join(STRYKER, 'dist', 'src', 'child-proxy', 'child-process-crashed-error.js')).href)) as {
    ChildProcessCrashedError: new (pid: number, message: string, code: number | null, signal: string | null) => Error;
  };
  return ({ pid, code, signal, output }) => {
    const values: Record<string, string> = { 'this.worker.pid': String(pid), code: String(code), "signal || 'without signal'": signal || 'without signal', 'stdoutAndStderr()': output };
    const message = template.replace(/\$\{([^}]*)\}/g, (_, expression: string) => values[expression]!);
    return `${prefix}${errorToString(new ChildProcessCrashedError(pid, message, code, signal))}`;
  };
}
const crashReason = await crashReasons();
/** A worker the system killed, as for memory: exit code null and a signal. */
const KILLED = crashReason({ pid: 4242, code: null, signal: 'SIGKILL', output: 'Last part of stdout and stderr was:\n\t<--- Last few GCs --->' });

/** The installed vitest, whose worker's exit is the crash the vitest runner meets. */
const VITEST = dirname(createRequire(import.meta.url).resolve('vitest/package.json'));

/**
 * Vitest's error for a worker that exited under it, made as vitest makes it: the function that
 * makes it, read out of the installed dist and run on a runner of the given state and test files,
 * and the states vitest's runner has. A dist that holds neither where this reads it fails here.
 */
function vitestExits(): { states: string[]; exit(code: number | null, signal: string | null, state: string, files: string[]): Error } {
  const chunks = join(VITEST, 'dist', 'chunks');
  const start = 'emitUnexpectedExit = (code, signal) => {';
  const holding = readdirSync(chunks)
    .filter((name) => name.endsWith('.js'))
    .map((name) => readFileSync(join(chunks, name), 'utf8'))
    .filter((text) => text.includes(start));
  if (holding.length !== 1) throw new Error(`vitest's dist holds emitUnexpectedExit in ${holding.length} chunks, where this test reads it in one`);
  const text = holding[0]!;
  const from = text.indexOf(start) + 'emitUnexpectedExit = '.length;
  const to = text.indexOf('\n\t};', from);
  const source = text.slice(from, to + '\n\t}'.length);
  if (to === -1 || !source.includes('`Worker exited unexpectedly ${errorDetails}during ${this._state} state${testFileDetails}`')) {
    throw new Error("vitest's emitUnexpectedExit makes no \"Worker exited unexpectedly\" error where this test reads it");
  }
  const block = /var RunnerState = [^\n]*\n((?:\tRunnerState\["[A-Z_]+"\] = "[a-z_]+";\n)+)/.exec(text)?.[1];
  if (block === undefined) throw new Error("vitest's dist holds no RunnerState where this test reads it");
  const RunnerState = Object.fromEntries([...block.matchAll(/\["([A-Z_]+)"\] = "([a-z_]+)"/g)].map((m) => [m[1]!, m[2]!]));
  const make = new Function('RunnerState', `return (${source});`) as (this: unknown, states: Record<string, string>) => (code: number | null, signal: string | null) => void;
  return {
    states: Object.values(RunnerState),
    exit(code, signal, state, files) {
      let error: Error | undefined;
      const runner = { _state: state, _lastTestFiles: files, _eventEmitter: { emit: (_event: string, raised: Error) => void (error = raised) } };
      make.call(runner, RunnerState)(code, signal);
      if (error === undefined) throw new Error("vitest's emitUnexpectedExit raised no error");
      return error;
    },
  };
}
const vitestExit = vitestExits();

/**
 * The two other ways Stryker writes a test runner's death after its retry's words, each made as
 * Stryker makes it from the installed dist:
 * - a run that rejects in Stryker's child, which the child sends as its errorToString and the
 *   parent raises inside a StrykerError (child-process-proxy-worker.js, child-process-proxy.js);
 * - an OutOfMemoryError, raised where the child's output says the heap ran out
 *   (out-of-memory-error.js), whose message Stryker sets to `Process ` alone.
 */
async function otherCrashReasons(): Promise<{ rejected(error: Error): string; outOfMemory(pid: number, code: number | null): string }> {
  const prefix = /^const ERROR_MESSAGE = '([^'\\]*)';$/m.exec(strykerFile('test-runner/retry-rejected-decorator.js'))?.[1];
  if (prefix === undefined) throw new Error("Stryker's retry holds no ERROR_MESSAGE where this test reads it");
  if (!strykerFile('child-proxy/child-process-proxy-worker.js').includes('error: errorToString(err),')) throw new Error("Stryker's child sends a rejection otherwise than this test reads it");
  if (!strykerFile('child-proxy/child-process-proxy.js').includes('.reject(new StrykerError(message.error));')) throw new Error("Stryker's parent raises a rejection otherwise than this test reads it");
  const proxy = strykerFile('child-proxy/child-process-proxy.js');
  if (!proxy.includes("output.includes('JavaScript heap out of memory')") || !proxy.includes('new OutOfMemoryError(this.worker.pid, code)')) throw new Error("Stryker's parent tells a child out of memory otherwise than this test reads it");
  if (/this\.message = '([^']*)';/.exec(strykerFile('child-proxy/out-of-memory-error.js'))?.[1] !== 'Process ') throw new Error("Stryker's OutOfMemoryError has another message than this test reads");
  const from = createRequire(join(STRYKER, 'package.json'));
  const util = (await import(pathToFileURL(from.resolve('@stryker-mutator/util')).href)) as { errorToString(error: unknown): string; StrykerError: new (message: string) => Error };
  const { OutOfMemoryError } = (await import(pathToFileURL(join(STRYKER, 'dist', 'src', 'child-proxy', 'out-of-memory-error.js')).href)) as {
    OutOfMemoryError: new (pid: number, code: number | null) => Error;
  };
  return {
    rejected: (error) => `${prefix}${util.errorToString(new util.StrykerError(util.errorToString(error)))}`,
    outOfMemory: (pid, code) => `${prefix}${util.errorToString(new OutOfMemoryError(pid, code))}`,
  };
}
const otherCrash = await otherCrashReasons();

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

  it('names a mutant of the expression the comments lead, which Stryker prints with them before its replacement', async () => {
    const root = tree({
      'src/a.ts': [
        'export function f(a: boolean, b: boolean, c: boolean): boolean {',
        '  return (',
        '    a &&',
        '    // mutation-equivalent next-line ConditionalExpression `b && c` -> `true`: r',
        '    // mutation-equivalent next-line LogicalOperator `b && c` -> `b || c`: r',
        '    (b && c)',
        '  );',
        '}',
        '',
      ].join('\n'),
    });
    const all = await instrument(root, {}, new Map([['src/a.ts', true]]));
    const or = all.find((m) => m.sl === 6 && m.mutator === 'LogicalOperator')!;
    expect(or.replacement).toMatch(/^\/\/ mutation-equivalent next-line ConditionalExpression [^\n]*\n\/\/ [^\n]*\nb \|\| c$/);
    expect(printedCode(or.replacement)).toBe('b || c');
    const { directives } = equivalentDirectives(root, ['src/a.ts']);
    const { named, unmatched } = matchEquivalent(root, all, directives);
    expect([...named.values()].map((d) => d.mutator).sort()).toEqual(['ConditionalExpression', 'LogicalOperator']);
    expect(unmatched).toEqual([]);
    // Only what is printed first goes: a comment after code is code's, a comment never closed
    // stays, and so do the parentheses Babel prints around a node it leads with a block comment,
    // whose comment then names no mutant and fails the plan.
    expect([printedCode('a // b'), printedCode('/* open'), printedCode('  // x\n  /* y */ z'), printedCode('(/* y */\nb || c)')]).toEqual(['a // b', '/* open', 'z', '(/* y */\nb || c)']);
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

  it('refuse a Stryker disable of every mutator, one over a blank line, and one after code', async () => {
    const root = tree({
      'src/a.ts': [
        '// Stryker disable next-line all: every mutator at once',
        "export const a = 'x';",
        '// Stryker disable next-line StringLiteral: over a blank line',
        '',
        "export const b = 'x';",
        "export const c = 'x'; // Stryker disable next-line StringLiteral: after code",
        "export const d = 'x';",
        '',
      ].join('\n'),
    });
    expect((await directiveProblems(root, ['src/a.ts'])).map((problem) => problem.split(' ')[0])).toEqual(['src/a.ts:1:', 'src/a.ts:3:', 'src/a.ts:6:']);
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

describe('a worker that crashed', () => {
  /** The one entry of the allowlist that holds a reason, or none, as workerCrash and each pattern say. */
  const expectEntry = (reason: string, entry: WorkerCrash | undefined): void => {
    expect(workerCrash({ status: 'RuntimeError', reason }), reason).toBe(entry);
    expect(isWorkerCrash({ status: 'RuntimeError', reason }), reason).toBe(entry !== undefined);
    expect(baselineKind({ status: 'RuntimeError', reason }), reason).toBe(entry === undefined ? undefined : 'crash');
    for (const [name, pattern] of Object.entries(WORKER_CRASH_REASONS)) expect(pattern.test(reason), `${name}: ${reason}`).toBe(name === entry);
  };

  it('is read from Stryker 10.1.1 and vitest 5.1.2, whose templates and whose errorToString make the reasons the patterns hold', () => {
    // The templates are core's and vitest's, and errorToString util's, as core resolves it; the
    // vitest runner is the one whose worker crashes. Stryker publishes every package at one version.
    const from = createRequire(join(STRYKER, 'package.json'));
    const at = [join(STRYKER, 'package.json'), from.resolve('@stryker-mutator/util/package.json'), createRequire(import.meta.url).resolve('@stryker-mutator/vitest-runner/package.json')];
    expect(at.map(versionAt)).toEqual(['10.1.1', '10.1.1', '10.1.1']);
    expect(versionAt(join(VITEST, 'package.json'))).toBe('5.1.2');
    expect([...vitestExit.states].sort()).toEqual(['idle', 'start_failure', 'started', 'starting', 'stopped', 'stopping']);
    expect(Object.keys(WORKER_CRASH_REASONS)).toEqual(['child process', 'vitest worker', 'out of memory']);
  });

  it("is a RuntimeError whose reason is Stryker's for a child process that exited with a code over 0, or with none and a signal", () => {
    const reasons = [
      KILLED,
      crashReason({ pid: 7, code: 1, signal: null, output: 'Stdout and stderr were empty.' }),
      crashReason({ pid: 31337, code: null, signal: 'SIGSEGV', output: 'Last part of stdout and stderr was:\n\tSegmentation fault\n\t(core dumped)' }),
      crashReason({ pid: 99, code: null, signal: 'SIGUSR2', output: '' }),
      crashReason({ pid: 100, code: 134, signal: null, output: 'Last part of stdout and stderr was:\n\tAborted' }),
      crashReason({ pid: 101, code: 255, signal: null, output: 'Stdout and stderr were empty.' }),
    ];
    expect(KILLED).toMatch(/^Test runner crashed\. .* exited unexpectedly with exit code null \(SIGKILL\)\. Last part of stdout/);
    for (const reason of reasons) expectEntry(reason, 'child process');
  });

  it("is a RuntimeError whose reason is Stryker's for a run that rejected with vitest's worker exit, with a code over 0 or a signal, in each state, with any test files", () => {
    const exits: [number | null, string | null][] = [
      [1, null],
      [137, null],
      [null, 'SIGKILL'],
    ];
    for (const state of vitestExit.states) {
      for (const files of [[], ['/work/tests/a.test.ts'], ['/work/tests/a.test.ts', '/work/tests/b.test.ts']]) {
        for (const [code, signal] of exits) expectEntry(otherCrash.rejected(vitestExit.exit(code, signal, state, files)), 'vitest worker');
      }
    }
    expect(otherCrash.rejected(vitestExit.exit(1, null, 'started', ['/work/tests/a.test.ts']))).toMatch(
      /was: Error: Error: Worker exited unexpectedly with exit code 1 during started state while running test file \/work\/tests\/a\.test\.ts\n/,
    );
  });

  it("is a RuntimeError whose reason is Stryker's for a child process whose output said its heap ran out", () => {
    const exits: [number, number | null][] = [
      [4242, 134],
      [7, 1],
      [8, null],
    ];
    for (const [pid, code] of exits) expectEntry(otherCrash.outOfMemory(pid, code), 'out of memory');
  });

  it("holds the crashes the family's runs have met by the child process entry: guard's two and core's of round 27", () => {
    // As recorded: the child crashed on vitest's unhandled 'error' event of a worker that exited, and
    // the record cut the output short. Guard's crash at structure.ts:120 is recorded by its shape and
    // its pid alone.
    const tokenizer =
      "Test runner crashed. Tried twice to restart it without any luck. Last time the error message was: Error: Child process [pid 50960] exited unexpectedly with exit code 1 (without signal). Last part of stdout and stderr was:\n\tnode:events:505\n\t    throw er; // Unhandled 'error' event\n\t ... Error: Worker exited unexpectedly with exit code 1 during started state while running test file .../tests/tokenizer.test.ts";
    const structure = tokenizer.replace('[pid 50960]', () => '[pid 68923]');
    const round27 =
      "Test runner crashed. Tried twice to restart it without any luck. Last time the error message was: Error: Child process [pid 2682] exited unexpectedly with exit code 1 (without signal). Last part of stdout and stderr was:\n\tnode:events:505\n\t    throw er; // Unhandled 'error' event\n\t    ^\n\t\n\tError: Worker exited unexpectedly with exit code 1 during started state while running test file /home/runner/work/spec-core/spec-core/.stryker-tmp/sandbox-WjSqTs/tests/markdown/tables.test.ts\n\t    at Worker.emitUnexpectedExit (file:///home/runner/work/spec-core/spec-core/node_modules/vitest/dist/chunks/index.1TqnEahn.js:5388:33)";
    for (const reason of [tokenizer, structure, round27]) expectEntry(reason, 'child process');
  });

  it("is nothing else: another error after the retry's words, a normal exit, a suite that did not load, the crash without the retry, or any other status", () => {
    const crash = crashReason({ pid: 7, code: 1, signal: null, output: 'Stdout and stderr were empty.' });
    const prefix = crash.slice(0, crash.indexOf('Error: '));
    const vitest = otherCrash.rejected(vitestExit.exit(1, null, 'started', ['/work/tests/a.test.ts']));
    const memory = otherCrash.outOfMemory(7, 134);
    const refused = [
      `${prefix}Error: Cannot find module '/work/src/a.ts' imported from /work/tests/a.test.ts`,
      `${prefix}TypeError: Child process [pid 7] exited unexpectedly with exit code 1 (without signal). Stdout and stderr were empty.`,
      'Error: [vitest] No test suite found in file /work/tests/a.test.ts',
      crash.slice(prefix.length),
      ` ${crash}`,
      crash.replace('[pid 7]', '[pid x]'),
      crash.replace('exit code 1', 'exit code -1'),
      crash.replace('exit code 1', 'exit code 01'),
      crash.replace('(without signal)', '(sigkill)'),
      crash.replace('(without signal)', '(SIGKILL)'),
      crash.replace('(without signal). ', '(without signal) '),
      crash.replace('Tried twice', 'Tried once'),
      crashReason({ pid: 7, code: 0, signal: null, output: 'Stdout and stderr were empty.' }),
      crashReason({ pid: 7, code: null, signal: null, output: 'Stdout and stderr were empty.' }),
      otherCrash.rejected(vitestExit.exit(0, null, 'started', ['/work/tests/a.test.ts'])),
      otherCrash.rejected(vitestExit.exit(null, null, 'started', ['/work/tests/a.test.ts'])),
      vitest.replace('Error: Error: ', () => 'Error: '),
      vitest.replace('during started state', () => 'during running state'),
      memory.replace('Error: Process \n', () => 'Error: Process 7\n'),
      memory.slice(0, memory.indexOf('\n')),
      '',
    ];
    for (const reason of refused) {
      expect(isWorkerCrash({ status: 'RuntimeError', reason }), reason).toBe(false);
      expect(baselineKind({ status: 'RuntimeError', reason }), reason).toBeUndefined();
    }
    expect(isWorkerCrash({ status: 'RuntimeError', reason: undefined })).toBe(false);
    for (const status of ['CompileError', 'Pending', 'Timeout', 'Survived', 'NoCoverage', 'Killed', 'Ignored']) expect(isWorkerCrash({ status, reason: KILLED }), status).toBe(false);
    // The kinds a run's mutant is undetected as: a CompileError, a Pending mutant and a Timeout of
    // the hit counter are none of them.
    expect(
      [
        { status: 'Survived' },
        { status: 'NoCoverage' },
        { status: 'Timeout' },
        { status: 'Timeout', reason: 'Hit limit reached (501/500)' },
        { status: 'CompileError', reason: KILLED },
        { status: 'Pending' },
        { status: 'Killed' },
      ].map(baselineKind),
    ).toEqual(['unexplained', 'unexplained', 'clock', undefined, undefined, undefined, undefined]);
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

  it("goes by the merge base where the base branch has moved on, by its configuration, and takes a renamed file whole and a file git's attributes call binary", () => {
    const root = repository({
      '.gitattributes': 'src/a.ts -diff\n',
      'stryker.config.mjs': CONFIG(['src/**/*.ts']),
      'src/a.ts': 'export const a = 1 + 1;\nexport const b = 2 + 2;\nexport const c = 3 + 3;\n',
      'src/old.ts': 'export const o = 4 + 4;\n',
    });
    const from = git(root, 'rev-parse', 'HEAD').trim();
    git(root, 'checkout', '-q', '-b', 'change');
    // The branch leaves the file it changes out of its own configuration.
    writeFileSync(join(root, 'stryker.config.mjs'), CONFIG(['src/**/*.ts', '!src/a.ts']));
    writeFileSync(join(root, 'src/a.ts'), 'export const a = 1 + 1;\nexport const b = 2 - 2;\nexport const c = 3 + 3;\n');
    git(root, 'mv', 'src/old.ts', 'src/new.ts');
    git(root, 'commit', '-q', '-a', '-m', 'change');
    git(root, 'checkout', '-q', 'main');
    writeFileSync(join(root, 'src/a.ts'), 'export const a = 1 - 1;\nexport const b = 2 + 2;\nexport const c = 3 + 3;\n');
    git(root, 'commit', '-q', '-a', '-m', 'main moves on');
    git(root, 'checkout', '-q', 'change');
    const out = join(directory(), 'plan');
    const result = plan(root, 'scope', '--scope', 'diff', '--base', 'main', '--out', out);
    expect(result.status, result.stderr).toBe(0);
    const scope = JSON.parse(readFileSync(join(out, 'scope.json'), 'utf8'));
    expect(scope.mergeBase).toBe(from);
    expect((scope.planned as Mutant[]).map((m) => `${m.file}:${m.sl} ${m.mutator}`)).toEqual(['src/a.ts:2 ArithmeticOperator', 'src/new.ts:1 ArithmeticOperator']);
  });

  it('fails on a Stryker comment out of form, and on a precise comment that names no mutant', () => {
    const scoped = (comment: string): { status: number | null; stderr: string } =>
      plan(repository({ 'stryker.config.mjs': CONFIG(['src/**/*.ts']), 'src/a.ts': `${comment}\nexport const a = 1 + 1;\n` }), 'scope', '--scope', 'full', '--out', join(directory(), 'plan'));
    const disable = scoped('// Stryker disable next-line ArithmeticOperator');
    expect(disable.status).toBe(1);
    expect(disable.stderr).toContain('::error::1 comment(s) read neither');
    const stale = scoped('// mutation-equivalent next-line ArithmeticOperator `1 + 2` -> `1 - 2`: written for a line since changed');
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('::error::1 precise equivalence comment(s) name no mutant');
    expect(scoped('// mutation-equivalent next-line ArithmeticOperator `1 + 1` -> `1 - 1`: the sum is never read').status).toBe(0);
  });

  it("reads a branch's comments with the parser plugins of the configuration Stryker runs with, the head's, not the merge base's", () => {
    const config = (plugins: string[]): string =>
      `export default { mutate: ['src/**/*.js'], coverageAnalysis: 'perTest', thresholds: { high: 80, low: 60, break: null }, mutator: { plugins: ${JSON.stringify(plugins)} } };\n`;
    const root = repository({ 'stryker.config.mjs': config(['jsx']), 'src/a.js': 'export const a = <b>{1 + 1}</b>;\n' });
    git(root, 'checkout', '-q', '-b', 'change');
    writeFileSync(join(root, 'stryker.config.mjs'), config([]));
    writeFileSync(join(root, 'src/a.js'), 'export const a = <b>{1 - 1}</b>;\n');
    git(root, 'add', '-A');
    git(root, 'commit', '-q', '-m', 'change');
    const result = plan(root, 'scope', '--scope', 'diff', '--base', 'main', '--out', join(directory(), 'plan'));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Support for the experimental syntax 'jsx' isn't currently enabled");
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

  it("counts the shards from the time Stryker's plan gives, sixteen at most, and warns of a mutant the clock leaves less than twice its time", () => {
    const lines = Array.from({ length: 40 }, (_, n) => `export const x${n} = ${n} + 1;`);
    const root = repository({ 'stryker.config.mjs': CONFIG(['src/**/*.ts']), 'src/a.ts': `${lines.join('\n')}\n` });
    const out = join(directory(), 'plan');
    expect(plan(root, 'scope', '--scope', 'full', '--out', out).status).toBe(0);
    const kept = readFileSync(join(out, 'scope.json'), 'utf8');
    const planned = JSON.parse(kept).planned as Mutant[];
    expect(planned).toHaveLength(40);
    const dealt = (netTime: number, isStatic = false) => {
      const costs = join(directory(), 'costs.json');
      writeFileSync(costs, JSON.stringify({ complete: true, timing: { net: 10, overhead: 5000, tests: 1 }, mutants: planned.map((m) => ({ ...m, netTime, static: isStatic })) }));
      const result = plan(root, 'deal', '--out', out, '--costs', costs);
      return { ...result, plan: JSON.parse(readFileSync(join(out, 'plan.json'), 'utf8')) as { estimateMs: number; needed: number; shards: number; mutants: Planned[] } };
    };
    // Forty mutants of 100 ms, and of 100 ms after a fresh worker's five seconds.
    const quick = dealt(0);
    expect(quick.plan).toMatchObject({ estimateMs: 4_000, needed: 1, shards: 1 });
    expect(quick.stderr).not.toContain('::warning::');
    expect(dealt(0, true).plan).toMatchObject({ estimateMs: 204_000, needed: 1, shards: 1 });
    // An hour each: 40 hours, four at once, are 20 shards of 30 minutes.
    const long = dealt(3_599_900);
    expect(long.plan).toMatchObject({ needed: 20, shards: 16 });
    expect(countProblems(planned.map(mutantKey), long.plan.mutants.map(mutantKey))).toEqual([]);
    expect(new Set(long.plan.mutants.map((m) => m.shard)).size).toBe(16);
    expect(long.stderr).toContain('has less than twice its 3599.9 s to spare before the clock');
    // The clock's factor is 1.5 and its timeoutMS 5000 where the configuration names neither.
    expect([dealt(10_001).stderr, dealt(10_000).stderr].map((said) => said.includes('::warning::'))).toEqual([true, false]);
    // A shard that would list other mutants than it was dealt fails before any runs.
    writeFileSync(join(out, 'scope.json'), JSON.stringify({ ...JSON.parse(kept), mutator: { excludedMutations: ['ArithmeticOperator'] } }));
    const other = dealt(0);
    expect(other.status).toBe(1);
    expect(other.stderr).toContain('shard 0: src/a.ts:1:18-1:23 ArithmeticOperator "0 - 1": expected 1 more time(s)');
    expect(other.stderr).toContain("::error::the shards do not hold the scope's mutants, each once");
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

  it('names what is new and what is gone, each with its kind, counting two mutants of one key', () => {
    const k = (x: string, kind: string): string => entryKey(JSON.stringify(['src/a.ts', 'Regex', x, 'y']), kind);
    const known = new Map([[k('a', 'unexplained'), 1], [k('b', 'unexplained'), 2], [k('d', 'unexplained'), 1]]);
    const now = new Map([[k('a', 'unexplained'), 2], [k('b', 'unexplained'), 1], [k('c', 'clock'), 1], [k('d', 'crash'), 1]]);
    const { added, gone } = compareBaseline(known, now);
    // `d`'s survivor does not hold its crash: the crash is new, and the survivor gone.
    expect({ added, gone }).toEqual({
      added: [[k('a', 'unexplained'), 1], [k('c', 'clock'), 1], [k('d', 'crash'), 1]],
      gone: [[k('b', 'unexplained'), 1], [k('d', 'unexplained'), 1]],
    });
  });

  it('holds a crash by a crash or clock entry of its key, a survivor by an unexplained, clock or schemaVersion 1 entry, and a clock Timeout by any', () => {
    const key = JSON.stringify(['src/a.ts', 'Regex', 'a', 'y']);
    const holds = (run: string, entry: string): boolean => compareBaseline(new Map([[entryKey(key, entry), 1]]), new Map([[entryKey(key, run), 1]])).added.length === 0;
    const entries = ['unexplained', 'clock', 'crash', V1_KIND];
    expect(entries.filter((entry) => holds('crash', entry))).toEqual(['clock', 'crash']);
    expect(entries.filter((entry) => holds('unexplained', entry))).toEqual(['unexplained', 'clock', V1_KIND]);
    expect(entries.filter((entry) => holds('clock', entry))).toEqual(entries);
    // Another key's entry holds nothing.
    expect(compareBaseline(new Map([[entryKey(JSON.stringify(['src/a.ts', 'Regex', 'b', 'y']), 'crash'), 1]]), new Map([[entryKey(key, 'crash'), 1]])).added).toHaveLength(1);
  });

  it('is written as schemaVersion 2, one entry a key and kind, sorted by file, mutator, original, replacement and kind, and read back', () => {
    const k = (file: string, kind: string): string => entryKey(JSON.stringify([file, 'Regex', 'x', 'y']), kind);
    const counts = new Map([[k('src/b.ts', 'unexplained'), 1], [k('src/a.ts', 'unexplained'), 2], [k('src/a.ts', 'crash'), 1], [k('src/a.ts', 'clock'), 3], [k('src/c.ts', 'clock'), 0]]);
    const file = baselineFile(counts);
    expect(file.schemaVersion).toBe(2);
    expect(file.entries).toEqual([
      { file: 'src/a.ts', mutator: 'Regex', original: 'x', replacement: 'y', kind: 'clock', count: 3 },
      { file: 'src/a.ts', mutator: 'Regex', original: 'x', replacement: 'y', kind: 'crash', count: 1 },
      { file: 'src/a.ts', mutator: 'Regex', original: 'x', replacement: 'y', kind: 'unexplained', count: 2 },
      { file: 'src/b.ts', mutator: 'Regex', original: 'x', replacement: 'y', kind: 'unexplained', count: 1 },
    ]);
    expect([...readBaseline(JSON.parse(JSON.stringify(file)))]).toEqual([
      [k('src/a.ts', 'clock'), 3],
      [k('src/a.ts', 'crash'), 1],
      [k('src/a.ts', 'unexplained'), 2],
      [k('src/b.ts', 'unexplained'), 1],
    ]);
    // A kind no schemaVersion 2 entry has is not written.
    expect(() => baselineFile(new Map([[k('src/a.ts', V1_KIND), 1]]))).toThrow("a baseline entry's kind is one of unexplained, clock, crash");
  });

  it('keys a replacement as Stryker prints it, less the comments it prints first, and reads a file written with them', () => {
    // Stryker prints the node's leading comments before its code, a line comment among them.
    const printed = m(2, 17, 22, '// mutation-equivalent next-line ArithmeticOperator `a + 2` -> `a - 2`: the sum is never read\n/* v8 ignore next */ a - 2');
    expect(baselineKey(lines, printed)).toBe(baselineKey(lines, m(2, 17, 22, 'a - 2')));
    // A schemaVersion 1 entry written before the key left them out, its line ends spaces, holds it.
    const entry = { file: 'src/a.ts', mutator: 'ArithmeticOperator', original: 'a + 2', replacement: '/* v8 ignore next */ a - 2', count: 1 };
    const known = readBaseline({ schemaVersion: 1, entries: [entry] });
    const { added, gone } = compareBaseline(known, new Map([[entryKey(baselineKey(lines, printed), 'unexplained'), 1]]));
    expect({ added, gone }).toEqual({ added: [], gone: [] });
    expect(storedCode('/* a */ /* b\n c */\n a -\n 2')).toBe('a - 2');
    expect(storedCode('/* never closed a')).toBe('/* never closed a');
    // The file lost a line comment's end, so where its code starts is not known: it stays.
    expect(storedCode('// a b')).toBe('// a b');
    // Two entries that differ by a comment alone are one key, counted together; one written twice is still refused.
    const crash = { ...entry, kind: 'crash' };
    expect(readBaseline({ schemaVersion: 2, entries: [crash, { ...crash, replacement: 'a - 2' }] })).toEqual(
      new Map([[entryKey(JSON.stringify(['src/a.ts', 'ArithmeticOperator', 'a + 2', 'a - 2']), 'crash'), 2]]),
    );
    expect(() => readBaseline({ schemaVersion: 2, entries: [crash, crash] })).toThrow('twice, where one entry holds both counts');
  });

  it('reads a schemaVersion 1 file, each entry unexplained or clock, two of one key counted together', () => {
    const entry = { file: 'src/a.ts', mutator: 'Regex', original: 'x', replacement: 'y', count: 2 };
    expect(readBaseline({ schemaVersion: 1, entries: [entry, { ...entry, count: 1 }] })).toEqual(new Map([[entryKey(JSON.stringify(['src/a.ts', 'Regex', 'x', 'y']), V1_KIND), 3]]));
  });

  it('refuses a file that is no baseline: another version, an entry short of a field, a kind out of place, or one key and kind twice', () => {
    const entry = { file: 'src/a.ts', mutator: 'Regex', original: 'x', replacement: 'y', count: 1 };
    expect(() => readBaseline({ schemaVersion: 3, entries: [] })).toThrow('the baseline is no { schemaVersion: 1 or 2, entries: [...] }');
    expect(() => readBaseline(null)).toThrow('the baseline is no {');
    expect(() => readBaseline({ schemaVersion: 2 })).toThrow('the baseline is no {');
    expect(() => readBaseline({ schemaVersion: 1, entries: [{ ...entry, count: 0 }] })).toThrow('is no { file, mutator, original, replacement, count }');
    expect(() => readBaseline({ schemaVersion: 1, entries: [{ ...entry, kind: 'crash' }] })).toThrow('is no { file, mutator, original, replacement, count }');
    expect(() => readBaseline({ schemaVersion: 1, entries: [null] })).toThrow('the baseline entry null is no');
    expect(() => readBaseline({ schemaVersion: 2, entries: [entry] })).toThrow('is no { file, mutator, original, replacement, kind (unexplained, clock, crash), count }');
    expect(() => readBaseline({ schemaVersion: 2, entries: [{ ...entry, kind: V1_KIND }] })).toThrow('is no { file, mutator, original, replacement, kind');
    expect(() => readBaseline({ schemaVersion: 2, entries: [{ ...entry, kind: 'crash' }, { ...entry, kind: 'crash', count: 2 }] })).toThrow('twice, where one entry holds both counts');
    expect(readBaseline({ schemaVersion: 2, entries: [{ ...entry, kind: 'crash' }, { ...entry, kind: 'clock' }] }).size).toBe(2);
  });
});

describe('the baseline matched kind by kind', () => {
  const RUN = ['unexplained', 'clock', 'crash'];
  const ENTRY = ['unexplained', 'clock', 'crash', V1_KIND];
  // Which entry may hold which mutant, written out from ADR-0010 rather than read from HELD_BY.
  const fits = (run: string, entry: string): boolean => run === 'clock' || (run === 'unexplained' ? entry !== 'crash' : entry === 'crash' || entry === 'clock');
  // The most of a run's mutants any matching holds: every way of holding one mutant at a time, or
  // not holding it, searched to the end and remembered by the counts left.
  const most = new Map<string, number>();
  const best = (run: number[], entries: number[]): number => {
    const at = run.findIndex((n) => n > 0);
    if (at === -1) return 0;
    const seen = `${run.join()}|${entries.join()}`;
    if (most.has(seen)) return most.get(seen)!;
    const rest = run.map((n, k) => (k === at ? n - 1 : n));
    let found = best(rest, entries);
    entries.forEach((n, j) => {
      if (n > 0 && fits(RUN[at]!, ENTRY[j]!)) found = Math.max(found, 1 + best(rest, entries.map((m, k) => (k === j ? m - 1 : m))));
    });
    most.set(seen, found);
    return found;
  };
  /** Every list of `length` counts, each from 0 to `top`. */
  const every = (length: number, top: number): number[][] => (length === 0 ? [[]] : every(length - 1, top).flatMap((rest) => Array.from({ length: top + 1 }, (_, n) => [n, ...rest])));

  it("holds as many of a run's mutants as any matching can, each by an entry that may hold it, over every count to two of each kind", () => {
    const key = JSON.stringify(['src/a.ts', 'Regex', 'a', 'b']);
    const counts = (kinds: string[], ns: number[]): Map<string, number> => new Map(kinds.flatMap((kind, k) => (ns[k]! > 0 ? [[entryKey(key, kind), ns[k]!] as [string, number]] : [])));
    const leftOf = (list: Array<[string, number]>, kind: string): number => list.find(([k]) => k === entryKey(key, kind))?.[1] ?? 0;
    const wrong: string[] = [];
    let cases = 0;
    for (const run of every(RUN.length, 2)) {
      for (const entries of every(ENTRY.length, 2)) {
        cases += 1;
        const { added, gone, held } = compareBaseline(counts(ENTRY, entries), counts(RUN, run));
        const at = `run ${run.join()} entries ${entries.join()}`;
        for (const h of held) if (h.key !== key || h.count < 1 || !fits(h.run, h.entry)) wrong.push(`${at}: ${JSON.stringify(h)}`);
        // The pairs and the new account for every mutant; the pairs and the gone for every entry.
        RUN.forEach((kind, k) => {
          if (held.filter((h) => h.run === kind).reduce((n, h) => n + h.count, 0) + leftOf(added, kind) !== run[k]) wrong.push(`${at}: the run's ${kind}`);
        });
        ENTRY.forEach((kind, j) => {
          if (held.filter((h) => h.entry === kind).reduce((n, h) => n + h.count, 0) + leftOf(gone, kind) !== entries[j]) wrong.push(`${at}: the entries' ${kind}`);
        });
        if (added.some(([k]) => !RUN.some((kind) => k === entryKey(key, kind)))) wrong.push(`${at}: added ${JSON.stringify(added)}`);
        const holds = held.reduce((n, h) => n + h.count, 0);
        if (holds !== best(run, entries)) wrong.push(`${at}: holds ${holds} where a matching holds ${best(run, entries)}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(cases).toBe(3 ** 3 * 3 ** 4);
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

  it('are two where two files hold one name at one place', () => {
    const { local } = mergeTests([{ testFiles: { 't.ts': { tests: [test('0', 'row', 7)] }, 'u.ts': { tests: [test('1', 'row', 7)] } } }]);
    expect([...local[0]!]).toEqual([['0', '0'], ['1', '1']]);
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

/** A run: a plan of these mutants, and each shard's report with these outcomes, its one test under an id of its own. */
function run(outcomes: Array<{ m: Planned; status: string; reason?: string; confirm?: Confirm }>, extra: Record<string, unknown> = {}, shards = 1): { plan: string; reports: string; out: string } {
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
      .map((o, n) => ({ id: String(n), mutatorName: o.m.mutator, replacement: o.m.replacement, location: { start: { line: o.m.sl, column: o.m.sc + 1 }, end: { line: o.m.el, column: o.m.ec + 1 } }, status: o.status, statusReason: o.reason, killedBy: o.status === 'Killed' ? [String(k)] : [], coveredBy: [String(k)], ...(o.confirm ? { confirm: o.confirm } : {}) }));
    writeFileSync(join(dir, 'mutation.json'), JSON.stringify({ schemaVersion: '1.0', files: { 'src/a.ts': { language: 'typescript', source: SOURCE, mutants } }, testFiles: { 'tests/a.test.ts': { tests: [{ id: String(k), name: 'a', location: { start: { line: 3, column: 3 } } }] } } }));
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
    expect(readFileSync(join(dirs.out, 'survivors.txt'), 'utf8').split('\n')).toEqual([
      'Survived\tsrc/a.ts:2:18 ArithmeticOperator → 0',
      'NoCoverage\tsrc/a.ts:3:18 ArithmeticOperator → 0',
      'Timeout\tsrc/a.ts:4:18 ArithmeticOperator → 0',
      '',
    ]);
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

  it('counts a mutant a precise comment names as Ignored while it survives, and fails when a test kills it or a Timeout of either kind ends it', () => {
    const named = { ...at(2), reason: 'the value is never read', comment: 'src/a.ts:1' };
    const survives = report(run([{ m: at(2), status: 'Survived' }], { equivalent: [named] }), '--gate');
    expect(survives.status).toBe(0);
    expect(survives.summary['ignoredWithReason']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: 'mutation-equivalent: the value is never read' }]);
    for (const [ended, outcome] of [
      [{ status: 'Killed' }, 'Killed'],
      [{ status: 'Timeout', reason: 'Hit limit reached (1001/1000)' }, 'a Timeout of the hit counter'],
      [{ status: 'Timeout' }, 'a Timeout of the clock'],
    ] as const) {
      const refuted = report(run([{ m: at(2), ...ended }], { equivalent: [named] }));
      expect(refuted.status, outcome).toBe(1);
      expect(refuted.summary['refutedComments']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', comment: 'src/a.ts:1', outcome }]);
    }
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

  it('does not stand when the plan or a shard failed, though every planned mutant is there and killed', () => {
    const whole = run([{ m: at(1), status: 'Killed' }]);
    expect(report(whole, '--plan-result', 'success', '--shards-result', 'success', '--stryker-result', 'started').status).toBe(0);
    for (const [flag, problem] of [
      ['--plan-result', 'the plan did not succeed (failure), so no shard stands for the scope'],
      ['--shards-result', 'the plan made 1 shard(s), and their result is failure'],
    ] as const) {
      const failed = report(whole, flag, 'failure');
      expect(failed.status, flag).toBe(1);
      expect(failed.summary['problems']).toEqual([problem]);
    }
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

  it('fails either gate on a mutant left Pending, as on any error, where the plain report lists it', () => {
    const left = { status: 'Pending', mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: null };
    const gated = report(run([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Pending' }]), '--gate');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 1 mutant(s) that ended in an error, with no verdict');
    expect(gated.summary['errors']).toEqual([left]);
    expect(gated.text).toContain('Pending src/a.ts:2:18 ArithmeticOperator → 0');
    // No entry of a baseline holds it, a crash's or a clock's of its key among them.
    const scheduled = run([{ m: at(2), status: 'Pending' }], { scope: 'full' });
    const baseline = join(scheduled.plan, '..', 'mutation-baseline.json');
    const entry = { file: 'src/a.ts', mutator: 'ArithmeticOperator', original: '2', replacement: '0', count: 1 };
    writeFileSync(baseline, JSON.stringify({ schemaVersion: 2, entries: [{ ...entry, kind: 'crash' }, { ...entry, kind: 'clock' }] }));
    const weekly = report(scheduled, '--baseline', baseline, '--gate-baseline');
    expect(weekly.status).toBe(1);
    expect(weekly.summary['verdict']).toBe('fails: 1 mutant(s) that ended in an error, with no verdict');
    const plain = report(run([{ m: at(2), status: 'Pending' }]));
    expect(plain.status).toBe(0);
    expect(plain.summary['errors']).toEqual([left]);
    // A planned mutant no shard reports is a problem of the run, and is named there alone.
    const missing = report(run([{ m: at(1), status: 'Killed' }], { mutants: [at(1), at(2)] }), '--gate');
    expect(missing.summary['verdict']).toBe('fails: the run does not stand');
    expect(missing.summary['errors']).toEqual([]);
  });

  it('passes a scope that holds no mutant', () => {
    expect(report(run([]), '--gate').status).toBe(0);
  });

  it('sets a full run beside the baseline, writes the next one, and fails with --gate-baseline on what is new', () => {
    const dirs = run([{ m: at(1), status: 'Survived' }, { m: at(2), status: 'Survived' }, { m: at(3), status: 'Timeout' }], { scope: 'full' });
    const baseline = join(dirs.plan, '..', 'mutation-baseline.json');
    const key = (n: string) => ({ file: 'src/a.ts', mutator: 'ArithmeticOperator', original: n, replacement: '0', count: 1 });
    // A schemaVersion 1 baseline still reads, each entry unexplained or clock.
    writeFileSync(baseline, JSON.stringify({ schemaVersion: 1, entries: [key('1'), key('2'), key('4')] }));
    const alone = report(dirs, '--baseline', baseline);
    expect(alone.status).toBe(0);
    expect(alone.summary['baseline']).toMatchObject({ present: true, known: 3, added: [{ ...key('3'), kind: 'clock' }], gone: [{ ...key('4'), kind: V1_KIND }] });
    expect(alone.text).toMatch(/\nGone, caught or recorded since:\n\n```text\nsrc\/a\.ts ArithmeticOperator `4` -> `0`/);
    // The next one is schemaVersion 2, with each entry's kind, indented by one space and ending in a newline.
    const next = readFileSync(join(dirs.out, 'baseline.next.json'), 'utf8');
    expect(next).toBe(`${JSON.stringify(JSON.parse(next), null, 1)}\n`);
    expect(JSON.parse(next)).toEqual({ schemaVersion: 2, entries: [{ ...key('1'), kind: 'unexplained' }, { ...key('2'), kind: 'unexplained' }, { ...key('3'), kind: 'clock' }] });
    const gated = report(dirs, '--baseline', baseline, '--gate-baseline');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 1 undetected mutant(s) new against the baseline');
    expect(gated.text).toContain('src/a.ts ArithmeticOperator `3` -> `0` (clock)');
    // The baseline it writes holds the run it was written from.
    writeFileSync(baseline, next);
    expect(report(dirs, '--baseline', baseline, '--gate-baseline').status).toBe(0);
    expect(report(run([{ m: at(1), status: 'Survived' }]), '--baseline', baseline).summary['problems']).toEqual(["a baseline is set beside a full run only, and this run's scope is diff"]);
  });

  it('holds as many mutants of one key as the entry counts, and one more is new', () => {
    // Two lines hold the word `const`: one mutator with one replacement makes one key of both.
    const word = (sl: number): Planned => ({ ...at(sl), sc: 7, ec: 12 });
    const entry = { file: 'src/a.ts', mutator: 'ArithmeticOperator', original: 'const', replacement: '0', kind: 'unexplained', count: 1 };
    const one = run([{ m: word(1), status: 'Survived' }], { scope: 'full' });
    const two = run([{ m: word(1), status: 'Survived' }, { m: word(2), status: 'Survived' }], { scope: 'full' });
    const baseline = join(two.plan, '..', 'mutation-baseline.json');
    writeFileSync(baseline, JSON.stringify({ schemaVersion: 2, entries: [entry] }));
    expect(report(one, '--baseline', baseline, '--gate-baseline').status).toBe(0);
    const gated = report(two, '--baseline', baseline, '--gate-baseline');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 1 undetected mutant(s) new against the baseline');
    expect(JSON.parse(readFileSync(join(two.out, 'baseline.next.json'), 'utf8'))).toEqual({ schemaVersion: 2, entries: [{ ...entry, count: 2 }] });
  });

  /** A full run of a worker's crash at line 2 and a survivor at line 1, set beside a baseline of these entries. */
  function crashed(entries: Array<{ original: string; kind?: string }>, version = 2, reason = KILLED): { dirs: ReturnType<typeof run>; baseline: string } {
    const dirs = run([{ m: at(1), status: 'Survived' }, { m: at(2), status: 'RuntimeError', reason }], { scope: 'full' });
    const baseline = join(dirs.plan, '..', 'mutation-baseline.json');
    writeFileSync(baseline, JSON.stringify({ schemaVersion: version, entries: entries.map((e) => ({ file: 'src/a.ts', mutator: 'ArithmeticOperator', replacement: '0', count: 1, ...e })) }));
    return { dirs, baseline };
  }
  const crashAt2 = { mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: KILLED };

  it("holds a worker's crash in a full run where its key has a crash or clock entry, and says so", () => {
    for (const kind of ['crash', 'clock']) {
      const { dirs, baseline } = crashed([{ original: '1', kind: 'unexplained' }, { original: '2', kind }]);
      const weekly = report(dirs, '--baseline', baseline, '--gate-baseline');
      expect(weekly.status, kind).toBe(0);
      expect(weekly.summary['crashes'], kind).toEqual([{ ...crashAt2, held: true }]);
      expect(weekly.summary['baseline'], kind).toMatchObject({ added: [], gone: [] });
      expect(weekly.text, kind).toContain('\nWorker crashes held by the baseline: 1.\n');
      expect(weekly.text, kind).toContain(`held by a ${kind} entry: src/a.ts:2:18 ArithmeticOperator → 0\n    Test runner crashed.`);
      // It is still an error with no verdict, listed as one.
      expect(weekly.summary['errors'], kind).toEqual([{ status: 'RuntimeError', ...crashAt2 }]);
      // And the next baseline records it as what it is.
      expect(JSON.parse(readFileSync(join(dirs.out, 'baseline.next.json'), 'utf8')).entries.map((e: { original: string; kind: string }) => `${e.original} ${e.kind}`), kind).toEqual(['1 unexplained', '2 crash']);
    }
  });

  it("fails a worker's crash that no entry may hold, a survivor's or a schemaVersion 1 entry among them, and names it new and an error", () => {
    const cases: Array<[string, ReturnType<typeof crashed>]> = [
      ['no entry', crashed([{ original: '1', kind: 'unexplained' }])],
      ["a survivor's entry", crashed([{ original: '1', kind: 'unexplained' }, { original: '2', kind: 'unexplained' }])],
      ['a schemaVersion 1 entry', crashed([{ original: '1' }, { original: '2' }], 1)],
    ];
    for (const [name, { dirs, baseline }] of cases) {
      const weekly = report(dirs, '--baseline', baseline, '--gate-baseline');
      expect(weekly.status, name).toBe(1);
      expect(weekly.summary['verdict'], name).toBe('fails: 1 mutant(s) that ended in an error, with no verdict and 1 undetected mutant(s) new against the baseline, 1 of them worker crash(es)');
      expect(weekly.summary['crashes'], name).toEqual([{ ...crashAt2, held: false }]);
      expect((weekly.summary['baseline'] as { added: unknown[] }).added, name).toEqual([{ file: 'src/a.ts', mutator: 'ArithmeticOperator', original: '2', replacement: '0', kind: 'crash', count: 1 }]);
      expect(weekly.text, name).toContain('\nWorker crashes held by the baseline: 0.\n');
      expect(weekly.text, name).toContain('not held: src/a.ts:2:18 ArithmeticOperator → 0');
      expect(weekly.text, name).toContain('src/a.ts ArithmeticOperator `2` -> `0` (crash)');
    }
  });

  it("fails every error under the diff gate, a worker's crash among them, and any other error under --gate-baseline, whatever entry its key has", () => {
    const diff = report(run([{ m: at(2), status: 'RuntimeError', reason: KILLED }]), '--gate');
    expect(diff.status).toBe(1);
    expect(diff.summary['verdict']).toBe('fails: 1 mutant(s) that ended in an error, with no verdict');
    // No baseline was read, so the crash is neither held nor not.
    expect(diff.summary['crashes']).toEqual([{ ...crashAt2, held: null }]);
    expect(diff.text).not.toContain('Worker crashes held by the baseline');
    expect(diff.text).toContain('no baseline read: src/a.ts:2:18 ArithmeticOperator → 0');
    expect(diff.text).not.toContain('not held');
    // A RuntimeError of another reason is no crash, so no crash entry holds it, and the entry is gone.
    const other = crashed([{ original: '1', kind: 'unexplained' }, { original: '2', kind: 'crash' }], 2, `${KILLED.slice(0, KILLED.indexOf('Error: '))}Error: Cannot find module '/work/src/a.ts'`);
    const weekly = report(other.dirs, '--baseline', other.baseline, '--gate-baseline');
    expect(weekly.status).toBe(1);
    expect(weekly.summary['verdict']).toBe('fails: 1 mutant(s) that ended in an error, with no verdict');
    expect(weekly.summary['crashes']).toEqual([]);
    expect((weekly.summary['baseline'] as { gone: unknown[] }).gone).toEqual([{ file: 'src/a.ts', mutator: 'ArithmeticOperator', original: '2', replacement: '0', kind: 'crash', count: 1 }]);
  });

  it("records a worker's crash as kind crash in a run that only records, and fails nothing for it", () => {
    const { dirs, baseline } = crashed([{ original: '1', kind: 'unexplained' }]);
    const recorded = report(dirs, '--baseline', baseline);
    expect(recorded.status).toBe(0);
    expect(recorded.summary['crashes']).toEqual([{ ...crashAt2, held: false }]);
    expect(JSON.parse(readFileSync(join(dirs.out, 'baseline.next.json'), 'utf8')).entries).toEqual([
      { file: 'src/a.ts', mutator: 'ArithmeticOperator', original: '1', replacement: '0', kind: 'unexplained', count: 1 },
      { file: 'src/a.ts', mutator: 'ArithmeticOperator', original: '2', replacement: '0', kind: 'crash', count: 1 },
    ]);
  });

  it("lists a worker's crash as not held where the baseline read holds no entry", () => {
    const { dirs, baseline } = crashed([]);
    const weekly = report(dirs, '--baseline', baseline);
    expect(weekly.summary['crashes']).toEqual([{ ...crashAt2, held: false }]);
    expect(weekly.text).toContain('not held: src/a.ts:2:18 ArithmeticOperator → 0');
  });

  it("lists a worker's crash as read against no baseline where the file named is missing or cannot be read, and fails it all the same", () => {
    const cases: Array<[string | undefined, string]> = [
      [undefined, 'fails: 1 mutant(s) that ended in an error, with no verdict and 2 undetected mutant(s) new against the baseline, 1 of them worker crash(es)'],
      ['{ "schemaVersion": 2 }', 'fails: the run does not stand'],
    ];
    for (const [text, verdict] of cases) {
      const { dirs, baseline } = crashed([]);
      if (text === undefined) rmSync(baseline);
      else writeFileSync(baseline, text);
      const weekly = report(dirs, '--baseline', baseline, '--gate-baseline');
      expect(weekly.status, text).toBe(1);
      expect(weekly.summary['verdict'], text).toBe(verdict);
      expect(weekly.summary['crashes'], text).toEqual([{ ...crashAt2, held: null }]);
      expect(weekly.summary['baseline'], text).toMatchObject({ present: false, known: 0 });
      expect(weekly.text, text).toContain('no baseline read: src/a.ts:2:18 ArithmeticOperator → 0');
      expect(weekly.text, text).not.toContain('not held');
    }
  });

  it("merges the shards into one Stryker report, each test once and each mutant's tests mapped to it", () => {
    const dirs = run([{ m: at(1), status: 'Killed' }, { m: at(2, 1), status: 'Survived' }, { m: at(3, 1), status: 'Killed' }], {}, 2);
    report(dirs);
    const merged = JSON.parse(readFileSync(join(dirs.out, 'merged.json'), 'utf8'));
    expect(merged.testFiles['tests/a.test.ts'].tests).toEqual([{ id: '0', name: 'a', location: { start: { line: 3, column: 3 } } }]);
    expect(merged.files['src/a.ts'].mutants.map((m: Record<string, unknown>) => [m['id'], m['status'], m['killedBy'], m['coveredBy']])).toEqual([
      ['0-0', 'Killed', ['0'], ['0']],
      ['1-0', 'Survived', [], ['0']],
      ['1-1', 'Killed', ['0'], ['0']],
    ]);
  });
});

/**
 * A stop on time alone (ADR-0010, 2026-12-12; dev-method 1.8.0): each shard reruns its Timeouts of
 * the clock, and its kills on a test's own limit of a mutant a precise comment names, alone, in the
 * same instrumented code, with every limit four times wider, and the rerun's result is the
 * mutant's. A rerun that does not finish leaves the first result.
 */
describe('a stop on time alone', () => {
  const CONFIRM = join(ROOT, 'scripts', 'mutation', 'confirm.mjs');
  const LIMIT = 'Test timed out in 15000ms.\nIf this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".';
  /** A shard's Stryker report of these outcomes, at the lines `at` places them. */
  const shardReport = (outcomes: Array<{ m: Planned; status: string; reason?: string }>): StrykerReport => ({
    schemaVersion: '1.0',
    files: {
      'src/a.ts': {
        language: 'typescript',
        source: SOURCE,
        mutants: outcomes.map((o, n) => ({ id: String(n), mutatorName: o.m.mutator, replacement: o.m.replacement, location: { start: { line: o.m.sl, column: o.m.sc + 1 }, end: { line: o.m.el, column: o.m.ec + 1 } }, status: o.status, statusReason: o.reason, killedBy: o.status === 'Killed' ? ['t'] : [], coveredBy: ['t'] })),
      },
    },
    testFiles: { 'tests/a.test.ts': { source: "it('a', () => {});\n", tests: [{ id: 't', name: 'a', location: { start: { line: 1, column: 1 } } }] } },
  });
  const statuses = (r: StrykerReport): Array<[string, unknown, unknown]> => r.files['src/a.ts']!.mutants.map((raw) => [String(raw['id']), raw['status'], (raw['confirm'] as Confirm | undefined)?.outcome]);

  it("is read from vitest 5.1.2's own message for a test or a hook past its limit, which Stryker's vitest runner reports as Killed", () => {
    // The template, as the installed vitest holds it; Stryker 10.1.1's runner keeps a failed test's
    // first error as the reason, whatever failed it.
    const chunks = join(VITEST, 'dist', 'chunks');
    const holder = readdirSync(chunks).map((name) => readFileSync(join(chunks, name), 'utf8')).find((text) => text.includes('timed out in ${timeout}ms${waiting}.'));
    expect(holder, "vitest's dist holds no test timeout message").toBeDefined();
    expect(holder).toContain('`${isHook ? "Hook" : "Test"} timed out in ${timeout}ms${waiting}.');
    const helpers = readFileSync(join(dirname(createRequire(import.meta.url).resolve('@stryker-mutator/vitest-runner/package.json')), 'dist', 'src', 'vitest-helpers.js'), 'utf8');
    expect(helpers).toMatch(/case 'fail':\s*return TestStatus\.Failed;/);
    for (const reason of [LIMIT, 'Hook timed out in 30000ms.', 'Test timed out in 60000ms, waiting for a promise.']) expect(isTimeLimitKill({ status: 'Killed', reason })).toBe(true);
    for (const [status, reason] of [['Killed', 'expected 1 to be 2'], ['Killed', 'AssertionError: Test timed out in 15000ms.'], ['Timeout', 'Test timed out in 15000ms.'], ['Killed', undefined]] as const) {
      expect(isTimeLimitKill({ status, reason })).toBe(false);
    }
    expect(TIME_LIMIT_REASON.test('Test timed out in ms.')).toBe(false);
  });

  it('multiplies every limit by a whole number from the environment, one where none is set, and refuses anything else', () => {
    expect(limitFactor({})).toBe(1);
    expect(limitFactor({ [LIMIT_FACTOR_ENV]: '' })).toBe(1);
    expect(limitFactor({ [LIMIT_FACTOR_ENV]: '4' })).toBe(4);
    for (const value of ['0', '-1', '1.5', '04', 'four', '1000', ' 4']) expect(() => limitFactor({ [LIMIT_FACTOR_ENV]: value }), value).toThrow(LIMIT_FACTOR_ENV);
  });

  it('reruns a Timeout of the clock and a kill on a test limit under a precise comment, and nothing else', () => {
    const first = shardReport([
      { m: at(1), status: 'Killed', reason: 'expected 1 to be 2' },
      { m: at(2), status: 'Timeout' },
      { m: at(3), status: 'Timeout', reason: 'Hit limit reached (1001/1000)' },
      { m: at(4), status: 'Killed', reason: LIMIT },
    ]);
    const unnamed = confirmSet(first, new Set());
    expect(unnamed.map((e) => [e.key, e.status])).toEqual([[mutantKey(at(2)), 'Timeout']]);
    const named = confirmSet(first, new Set([mutantKey(at(4))]));
    expect(named).toEqual([
      { key: mutantKey(at(2)), status: 'Timeout', reason: null },
      { key: mutantKey(at(4)), status: 'Killed', reason: LIMIT },
    ]);
    // The incremental file is the report less exactly those.
    expect(statuses(withoutMutants(first, named.map((e) => e.key))).map(([id]) => id)).toEqual(['0', '2']);
  });

  it("is run by Stryker's own incremental reader and differ when the incremental file leaves it out, and every other result is reused", async () => {
    const coreDist = join(STRYKER, 'dist', 'src');
    const load = async <T,>(file: string): Promise<T> => (await import(pathToFileURL(join(coreDist, file)).href)) as T;
    type Current = { id: string; fileName: string; mutatorName: string; replacement: string; location: { start: { line: number; column: number }; end: { line: number; column: number } }; status?: string };
    const { IncrementalDiffer } = await load<{ IncrementalDiffer: new (log: unknown, options: unknown, files: unknown) => { diff(m: Current[], c: unknown, r: unknown, f: Map<string, string>): Current[] } }>('mutants/incremental-differ.js');
    const { TestCoverage } = await load<{ TestCoverage: { from(run: unknown, log: unknown): unknown } }>('mutants/test-coverage.js');
    const { ProjectReader } = await load<{ ProjectReader: { prototype: { readIncrementalReport(this: unknown): Promise<unknown> } } }>('fs/project-reader.js');
    const log = { trace() {}, debug() {}, info() {}, warn() {}, isTraceEnabled: () => false, isDebugEnabled: () => false, isInfoEnabled: () => false };
    // The differ reads paths relative to the working directory, as Stryker runs in the tool's root.
    const file = resolve('src/a.ts');
    const test = { id: 't', name: 'a', status: 'Success', timeSpentMs: 1, fileName: resolve('tests/a.test.ts'), startPosition: { line: 0, column: 0 } };
    // Stryker's own mutants count lines and columns from 0; its report, from 1.
    const current = (): Current[] => [1, 2, 3].map((sl) => ({ id: String(sl), fileName: file, mutatorName: 'ArithmeticOperator', replacement: '0', location: { start: { line: sl - 1, column: 17 }, end: { line: sl - 1, column: 18 } } }));
    const coverage = () => TestCoverage.from({ tests: [test], mutantCoverage: { static: {}, perTest: { t: { '1': 1, '2': 1, '3': 1 } } } }, log);
    const first = shardReport([
      { m: at(1), status: 'Killed', reason: 'expected 1 to be 2' },
      { m: at(2), status: 'Timeout' },
      { m: at(3), status: 'Survived' },
    ]);
    const files = new Map([['src/a.ts', SOURCE], ['tests/a.test.ts', "it('a', () => {});\n"]]);
    const root = directory();
    const planned = async (report: StrykerReport): Promise<Array<[string, string]>> => {
      const incrementalFile = join(root, 'incremental.json');
      writeFileSync(incrementalFile, JSON.stringify(report));
      const read = await ProjectReader.prototype.readIncrementalReport.call({ incremental: true, incrementalFile, fs: { readFile: (name: string, encoding: BufferEncoding) => Promise.resolve(readFileSync(name, encoding)) }, log });
      const differ = new IncrementalDiffer(log, { force: false }, { [file]: { mutate: true } });
      return differ.diff(current(), coverage(), read, files).map((m) => [m.id, m.status ?? 'runs']);
    };
    // The whole first report: Stryker would reuse the Timeout, and rerun nothing.
    expect(await planned(first)).toEqual([['1', 'Killed'], ['2', 'Timeout'], ['3', 'Survived']]);
    // Less the confirm set: that mutant runs, and every other keeps its result.
    expect(await planned(withoutMutants(first, confirmSet(first, new Set()).map((e) => e.key)))).toEqual([['1', 'Killed'], ['2', 'runs'], ['3', 'Survived']]);
  });

  it("takes the rerun's result where it has one, beside the first, and keeps the first where the rerun has none or left it Pending", () => {
    const first = shardReport([
      { m: at(1), status: 'Killed', reason: 'expected 1 to be 2' },
      { m: at(2), status: 'Timeout' },
      { m: at(3), status: 'Timeout' },
    ]);
    const set: ConfirmEntry[] = confirmSet(first, new Set());
    const second = shardReport([
      { m: at(1), status: 'Killed', reason: 'expected 1 to be 2' },
      { m: at(2), status: 'Killed', reason: 'expected 1 to be 2' },
      { m: at(3), status: 'Pending' },
    ]);
    const merged = mergeConfirmed(first, second, set, CONFIRM_FACTOR);
    expect(statuses(merged)).toEqual([['0', 'Killed', undefined], ['1', 'Killed', 'rerun'], ['2', 'Timeout', 'unfinished']]);
    expect(merged.files['src/a.ts']!.mutants[1]!['confirm']).toEqual({ first: { status: 'Timeout', statusReason: null }, factor: 4, outcome: 'rerun' });
    // No rerun report: a confirm pass stopped at its step's limit.
    expect(statuses(mergeConfirmed(first, undefined, set, CONFIRM_FACTOR))).toEqual([['0', 'Killed', undefined], ['1', 'Timeout', 'unfinished'], ['2', 'Timeout', 'unfinished']]);
  });

  it("names the rerun's tests as the shard's report lists them, though the confirm pass numbered them afresh", () => {
    const test = (id: string, name: string, line: number) => ({ id, name, location: { start: { line, column: 3 } } });
    const named = (report: StrykerReport, tests: Array<ReturnType<typeof test>>, mutants: Array<Record<string, unknown>>): StrykerReport => ({
      ...report,
      files: { 'src/a.ts': { ...report.files['src/a.ts']!, mutants: report.files['src/a.ts']!.mutants.map((m, n) => ({ ...m, ...mutants[n] })) } },
      testFiles: { 'tests/a.test.ts': { tests } },
    });
    // Two rows of one table share a name and stand at two places; the confirm pass counts from the other end.
    const first = named(shardReport([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Timeout' }]), [test('0', 'row', 3), test('1', 'row', 5), test('2', 'other', 7)], [
      { killedBy: ['0'], coveredBy: ['0', '1', '2'] },
      { killedBy: [], coveredBy: ['1', '2'] },
    ]);
    const second = named(shardReport([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Killed' }]), [test('0', 'late', 9), test('1', 'other', 7), test('2', 'row', 5), test('3', 'row', 3)], [
      { killedBy: ['3'], coveredBy: ['1', '2', '3'] },
      { killedBy: ['2'], coveredBy: ['0', '1', '2', '3'] },
    ]);
    const merged = mergeConfirmed(first, second, confirmSet(first, new Set()), CONFIRM_FACTOR);
    // The first pass's tests keep their ids, and the one only the confirm pass lists has one of its own.
    expect(merged['testFiles']).toEqual({ 'tests/a.test.ts': { tests: [test('0', 'row', 3), test('1', 'row', 5), test('2', 'other', 7), test('3', 'late', 9)] } });
    expect(merged.files['src/a.ts']!.mutants.map((m) => [m['id'], m['status'], m['killedBy'], m['coveredBy']])).toEqual([
      ['0', 'Killed', ['0'], ['0', '1', '2']],
      ['1', 'Killed', ['1'], ['3', '2', '1', '0']],
    ]);
    // With no confirm pass the report's tests stay as they were.
    expect(mergeConfirmed(first, undefined, confirmSet(first, new Set()), CONFIRM_FACTOR)['testFiles']).toEqual(first['testFiles']);
  });

  it("tells two files' tests apart, lists each test only the confirm pass has once, and takes a rerun that nothing killed", () => {
    const test = (id: string, name: string) => ({ id, name, location: { start: { line: 1, column: 1 } } });
    const report = (status: string, more: Record<string, unknown>, testFiles: Record<string, unknown>): StrykerReport => {
      const made = shardReport([{ m: at(1), status }]);
      return { ...made, files: { 'src/a.ts': { ...made.files['src/a.ts']!, mutants: made.files['src/a.ts']!.mutants.map((m) => ({ ...m, ...more })) } }, testFiles };
    };
    const first = report('Timeout', { coveredBy: ['0', '1'] }, { 'tests/a.test.ts': { tests: [test('0', 'one')] }, 'tests/b.test.ts': { tests: [test('1', 'one')] } });
    const before = structuredClone(first);
    const second = report('Survived', { killedBy: undefined, coveredBy: ['0', '1', '2', '3'] }, { 'tests/b.test.ts': { tests: [test('0', 'one'), test('1', 'new')] }, 'tests/a.test.ts': { tests: [test('2', 'one')] }, 'tests/c.test.ts': { tests: [test('3', 'one')] } });
    const merged = mergeConfirmed(first, second, confirmSet(first, new Set()), CONFIRM_FACTOR);
    expect(merged['testFiles']).toEqual({ 'tests/a.test.ts': { tests: [test('0', 'one')] }, 'tests/b.test.ts': { tests: [test('1', 'one'), test('2', 'new')] }, 'tests/c.test.ts': { tests: [test('3', 'one')] } });
    expect(merged.files['src/a.ts']!.mutants[0]).toMatchObject({ status: 'Survived', coveredBy: ['1', '2', '0', '3'] });
    expect(merged.files['src/a.ts']!.mutants[0]!['killedBy']).toBeUndefined();
    expect(first).toEqual(before);
  });

  it('counts each kill by what it rests on', () => {
    const rerun: Confirm = { first: { status: 'Timeout', statusReason: null }, factor: 4, outcome: 'rerun' };
    expect([
      killEvidence({ status: 'Killed', reason: 'expected 1 to be 2' }),
      killEvidence({ status: 'Killed', reason: LIMIT }),
      killEvidence({ status: 'Killed', reason: 'expected 1 to be 2', confirm: rerun }),
      killEvidence({ status: 'Killed', reason: 'Test timed out in 60000ms.', confirm: rerun }),
      killEvidence({ status: 'Killed', reason: LIMIT, confirm: { ...rerun, outcome: 'unfinished' } }),
      killEvidence({ status: 'Timeout' }),
    ]).toEqual(['assertion', 'test limit', 'rerun', 'confirmed-time', 'test limit', undefined]);
  });

  /** A shard's first pass, its confirm pass as given, merged by confirm.mjs, then reported. */
  const confirmed = (outcomes: Array<{ m: Planned; status: string; reason?: string }>, rerun: Array<{ m: Planned; status: string; reason?: string }> | undefined, extra: Record<string, unknown> = {}, ...flags: string[]) => {
    const dirs = run(outcomes, extra);
    const shard = join(dirs.reports, 'mutation-shard-0', 'mutation.json');
    const work = directory();
    const pick = spawnSync(process.execPath, [CONFIRM, 'pick', '--report', shard, '--plan', dirs.plan, '--out', work], { encoding: 'utf8' });
    expect(pick.status, pick.stderr).toBe(0);
    // What the rerun is given holds every first result but those it is to give again.
    const { files } = JSON.parse(readFileSync(join(work, 'incremental.json'), 'utf8')) as StrykerReport;
    expect(`count=${outcomes.length - files['src/a.ts']!.mutants.length}`).toBe(pick.stdout.trim());
    const before = readFileSync(shard, 'utf8');
    const second = join(work, 'second.json');
    if (rerun) writeFileSync(second, JSON.stringify(shardReport(rerun)));
    const merge = spawnSync(process.execPath, [CONFIRM, 'merge', '--first', shard, '--second', second, '--set', join(work, 'set.json'), '--out', shard], { encoding: 'utf8' });
    expect(merge.status, merge.stderr).toBe(0);
    // The first pass's report stays beside the merged one, as it was.
    expect(JSON.parse(readFileSync(join(dirs.reports, 'mutation-shard-0', 'mutation.first.json'), 'utf8'))).toEqual(JSON.parse(before));
    return { pick: pick.stdout.trim(), ...report(dirs, ...flags) };
  };

  it('passes the gate where the rerun kills the first pass\'s clock Timeout, and counts it overturned in the table', () => {
    const gated = confirmed([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Timeout' }], [{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Killed', reason: 'expected 1 to be 2' }], {}, '--gate');
    expect(gated.pick).toBe('count=1');
    expect(gated.status).toBe(0);
    expect(gated.summary['counts']).toMatchObject({ Killed: 2, Clock: 0 });
    expect(gated.summary['kills']).toEqual({ assertion: 1, 'test limit': 0, rerun: 1, 'confirmed-time': 0 });
    expect(gated.summary['confirm']).toEqual({ factor: 4, clock: { first: 1, overturned: 1, killed: 1, 'hit counter': 0, survived: 0, 'clock again': 0, error: 0, unfinished: 0 }, testLimit: { first: 0, killed: 0, 'hit counter': 0, survived: 0, 'clock again': 0, error: 0, unfinished: 0 } });
    expect(gated.text).toContain('| Timeouts of the clock | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |');
  });

  it('fails the gate on a clock Timeout whose rerun never finished, as the first pass left it', () => {
    // The confirm pass was stopped at its step's limit and wrote no report.
    const gated = confirmed([{ m: at(1), status: 'Killed' }, { m: at(2), status: 'Timeout' }], undefined, {}, '--gate');
    expect(gated.status).toBe(1);
    expect(gated.summary['verdict']).toBe('fails: 1 Timeout(s) of the clock');
    expect(gated.summary['clockTimeouts']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: null }]);
    expect(gated.text).toContain('| Timeouts of the clock | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |');
  });

  it('fails the gate where the rerun meets the clock again, and where it survives', () => {
    const again = confirmed([{ m: at(2), status: 'Timeout' }], [{ m: at(2), status: 'Timeout' }], {}, '--gate');
    expect(again.summary['verdict']).toBe('fails: 1 Timeout(s) of the clock');
    expect(again.text).toContain('| Timeouts of the clock | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |');
    const survived = confirmed([{ m: at(2), status: 'Timeout' }], [{ m: at(2), status: 'Survived' }], {}, '--gate');
    expect(survived.summary['verdict']).toBe('fails: 1 unexplained mutant(s)');
  });

  it('keeps a precise comment that only a test limit refutes until a rerun confirms the stop, and lists the stop', () => {
    const named = { ...at(2), reason: 'the value is never read', comment: 'src/a.ts:1' };
    // Not confirmed: the rerun did not finish. The comment stands and the stop is listed.
    const open = confirmed([{ m: at(2), status: 'Killed', reason: LIMIT }], undefined, { equivalent: [named] });
    expect(open.pick).toBe('count=1');
    expect(open.status).toBe(0);
    expect(open.summary['refutedComments']).toEqual([]);
    expect(open.summary['unconfirmedTimeStops']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', reason: 'Test timed out in 15000ms.', comment: 'src/a.ts:1' }]);
    // Confirmed: stopped again on a limit four times wider. The comment is refuted.
    const again = confirmed([{ m: at(2), status: 'Killed', reason: LIMIT }], [{ m: at(2), status: 'Killed', reason: 'Test timed out in 60000ms.' }], { equivalent: [named] });
    expect(again.status).toBe(1);
    expect(again.summary['refutedComments']).toEqual([{ mutant: 'src/a.ts:2:18 ArithmeticOperator → 0', comment: 'src/a.ts:1', outcome: 'Killed' }]);
    expect(again.summary['kills']).toMatchObject({ 'confirmed-time': 1 });
    // The rerun survives: the comment holds, and counts the mutant Ignored.
    const holds = confirmed([{ m: at(2), status: 'Killed', reason: LIMIT }], [{ m: at(2), status: 'Survived' }], { equivalent: [named] });
    expect(holds.status).toBe(0);
    expect(holds.summary['counts']).toMatchObject({ Ignored: 1, Killed: 0 });
  });

  it('counts a kill on a test limit that is not rerun as killed, unconfirmed, and lists it', () => {
    const plain = confirmed([{ m: at(1), status: 'Killed', reason: LIMIT }], undefined, {}, '--gate');
    expect(plain.pick).toBe('count=0');
    expect(plain.status).toBe(0);
    expect(plain.summary['kills']).toEqual({ assertion: 0, 'test limit': 1, rerun: 0, 'confirmed-time': 0 });
    expect(plain.summary['unconfirmedTimeStops']).toEqual([{ mutant: 'src/a.ts:1:18 ArithmeticOperator → 0', reason: 'Test timed out in 15000ms.' }]);
    expect(plain.text).toContain("### Kills on a test's time limit alone, unconfirmed");
  });

  it("is the confirm pass of stryker.mjs: incremental from the file named, its own report, and Stryker's clock times the factor", () => {
    const root = tree({ 'stryker.config.mjs': "export default { mutate: ['src/**/*.ts'], coverageAnalysis: 'perTest', timeoutMS: 20000, thresholds: { high: 80, low: 60, break: null } };\n" });
    const read = (env: Record<string, string>): Record<string, unknown> => {
      const script = `const c = (await import(${JSON.stringify(pathToFileURL(join(ROOT, 'scripts', 'mutation', 'stryker.mjs')).href)})).default; console.log(JSON.stringify({ incremental: c.incremental, incrementalFile: c.incrementalFile, json: c.jsonReporter.fileName, timeoutMS: c.timeoutMS, timeoutFactor: c.timeoutFactor }));`;
      const ran = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: root, encoding: 'utf8', env: { ...process.env, [CONFIRM_FILE_ENV]: '', [LIMIT_FACTOR_ENV]: '', ...env } });
      expect(ran.status, ran.stderr).toBe(0);
      return JSON.parse(ran.stdout) as Record<string, unknown>;
    };
    expect(read({})).toEqual({ incremental: false, json: FIRST_REPORT, timeoutMS: 20000, timeoutFactor: 1.5 });
    expect(read({ [CONFIRM_FILE_ENV]: '/tmp/x/incremental.json', [LIMIT_FACTOR_ENV]: String(CONFIRM_FACTOR) })).toEqual({ incremental: true, incrementalFile: '/tmp/x/incremental.json', json: CONFIRM_REPORT, timeoutMS: 80000, timeoutFactor: 6 });
  });

  it('runs in each shard of the workflow after the first pass: with the factor and concurrency lib.mjs holds, a step limit it may not pass, and the merge after it', () => {
    const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'mutation.yml'), 'utf8');
    expect(workflow).toContain(`\n  CONFIRM_FACTOR: ${CONFIRM_FACTOR}\n`);
    expect(workflow).toContain(`\n  CONFIRM_CONCURRENCY: ${CONFIRM_CONCURRENCY}\n`);
    const steps = workflow.slice(workflow.indexOf('  mutate:'), workflow.indexOf('  report:'));
    const order = ['- name: Mutate this shard\'s share', '- name: Pick the stops on time alone to rerun', '- name: Rerun them alone, every time limit four times wider', "- name: Take each rerun's result, where it has one", "- name: Keep this shard's report in a directory named for the shard"].map((name) => steps.indexOf(name));
    expect(order.every((at, n) => at > -1 && (n === 0 || at > order[n - 1]!)), String(order)).toBe(true);
    const rerun = steps.slice(order[2], order[3]);
    expect(rerun).toContain('continue-on-error: true');
    expect(rerun).toContain('timeout-minutes: 45');
    // The shard's own share and ranges, as in the first pass.
    const given = (step: string): string[] => step.split('\n').filter((line) => /MUTATION_(SHARD|MUTATE)_FILE/.test(line));
    expect(given(rerun)).toEqual(given(steps.slice(order[0], order[1])));
    expect(given(rerun)).toHaveLength(2);
    expect(rerun).toContain('MUTATION_LIMIT_FACTOR: ${{ env.CONFIRM_FACTOR }}');
    expect(rerun).toContain('export MUTATION_CONFIRM_FILE="$RUNNER_TEMP/confirm/incremental.json"');
    expect(rerun).toContain('--concurrency "$CONFIRM_CONCURRENCY"');
    // The first pass sets no factor: its limits are the tool's own.
    expect(steps.slice(order[0], order[1])).not.toContain('MUTATION_LIMIT_FACTOR');
    expect(steps.slice(order[3], order[4])).toContain(`--second ${CONFIRM_REPORT}`);
    expect(steps.slice(order[3], order[4])).toContain(`--first ${FIRST_REPORT}`);
    expect(steps.slice(order[3], order[4])).toContain('\n        run: node "$SCRIPTS/confirm.mjs" merge ');
  });
});

/** mutation.yml, which every repository's gate runs: what it hands the scripts, and what fails it. */
describe('the workflow', () => {
  const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'mutation.yml'), 'utf8');
  /** A step as written, from its name to the next. */
  const step = (name: string): string => {
    const from = workflow.indexOf(`      - name: ${name}\n`);
    expect(from, `mutation.yml has no step "${name}"`).toBeGreaterThan(-1);
    return workflow.slice(from, workflow.indexOf('\n      - ', from));
  };

  it('runs as many mutants at once as the plan sizes a shard by', () => {
    expect([CONCURRENCY, SHARD_MINUTES, MAX_SHARDS]).toEqual([4, 30, 16]);
    expect(workflow).toContain(`\n  CONCURRENCY: ${CONCURRENCY}\n`);
  });

  it('skips a job or a step, or passes over its failure, only where this list says so', () => {
    const found: string[] = [];
    let job = '';
    let within = '';
    for (const line of workflow.slice(workflow.indexOf('\njobs:\n')).split('\n')) {
      const key = /^ {2}([\w-]+):$/.exec(line);
      if (key) [job, within] = [key[1]!, ''];
      const begins = /^ {6}- (?:name: |uses: )?([^@]*)/.exec(line);
      if (begins) within = `, ${begins[1]!}`;
      const condition = /^ +(?:- )?((?:if|continue-on-error):.*)$/.exec(line);
      if (condition) found.push(`${job}${within}: ${condition[1]!}`);
    }
    expect(found).toEqual([
      "plan, Build: if: inputs.build != ''",
      "mutate: if: needs.plan.outputs.count != '0'",
      "mutate, Build: if: inputs.build != ''",
      "mutate, Rerun them alone, every time limit four times wider: if: steps.pick.outputs.count != '0'",
      'mutate, Rerun them alone, every time limit four times wider: continue-on-error: true',
      "mutate, Take each rerun's result, where it has one: if: steps.pick.outputs.count != '0'",
      "mutate, Keep this shard's report in a directory named for the shard: if: always()",
      'mutate, actions/upload-artifact: if: always()',
      'report: if: always()',
      "report, actions/download-artifact: if: needs.plan.result == 'success'",
      "report, actions/download-artifact: if: needs.plan.result == 'success' && needs.plan.outputs.count != '0'",
      'report, actions/download-artifact: continue-on-error: true',
      'report, actions/upload-artifact: if: always()',
    ]);
  });

  it('gives the plan its scope and base, the rerun its choice, and takes the rerun where the shard keeps its report', () => {
    expect(step('List the scope')).toBe(
      [
        '      - name: List the scope',
        '        id: scope',
        '        env:',
        '          SCOPE: ${{ inputs.scope }}',
        '          BASE: ${{ inputs.base }}',
        '          MUTATE: ${{ inputs.mutate }}',
        '        run: node "$SCRIPTS/plan.mjs" scope --scope "$SCOPE" --base "$BASE" --mutate "$MUTATE" --out "$RUNNER_TEMP/plan" >> "$GITHUB_OUTPUT"',
      ].join('\n'),
    );
    expect(step('Pick the stops on time alone to rerun')).toBe(
      [
        '      - name: Pick the stops on time alone to rerun',
        '        id: pick',
        `        run: node "$SCRIPTS/confirm.mjs" pick --report ${FIRST_REPORT} --plan "$RUNNER_TEMP/plan" --out "$RUNNER_TEMP/confirm" >> "$GITHUB_OUTPUT"`,
      ].join('\n'),
    );
    expect(step("Take each rerun's result, where it has one")).toBe(
      [
        "      - name: Take each rerun's result, where it has one",
        "        if: steps.pick.outputs.count != '0'",
        `        run: node "$SCRIPTS/confirm.mjs" merge --first ${FIRST_REPORT} --second ${CONFIRM_REPORT} --set "$RUNNER_TEMP/confirm/set.json" --out ${FIRST_REPORT}`,
      ].join('\n'),
    );
  });

  it('starts Stryker once where no mutant is planned too, and fails where it cannot start', () => {
    const start = step('Start Stryker once, and read its plan');
    expect(start).toContain(
      ['if [ "$MUTANTS" = 0 ]; then', 'if npx --no-install stryker run "$SCRIPTS/stryker.mjs" --dryRunOnly --concurrency "$CONCURRENCY"; then ok=1; else ok=0; fi'].join('\n            '),
    );
    const cannot = 'Stryker itself cannot start: its dry run failed before it made its plan';
    expect(start.slice(start.indexOf('\n          else\n            echo "stryker=failed"'))).toBe(
      `
          else
            echo "stryker=failed" >> "$GITHUB_OUTPUT"
            echo "${cannot}." >> "$GITHUB_STEP_SUMMARY"
            echo "::error::${cannot}; this step's log says why"
            exit 1
          fi`,
    );
  });

  it("hands the report its flags and each job's result, and ends as the report does", () => {
    expect(step('Merge the shards, check them against the plan, and report')).toBe(
      `      - name: Merge the shards, check them against the plan, and report
        env:
          PLAN_RESULT: \${{ needs.plan.result }}
          SHARDS_RESULT: \${{ needs.mutate.result }}
          STRYKER_RESULT: \${{ needs.plan.outputs.stryker }}
          GATE: \${{ inputs.gate }}
          BASELINE: \${{ inputs.baseline }}
          GATE_BASELINE: \${{ inputs.gate-baseline }}
        run: |
          flags=()
          if [ "$GATE" = true ]; then flags+=(--gate); fi
          if [ -n "$BASELINE" ]; then flags+=(--baseline "$BASELINE"); fi
          if [ "$GATE_BASELINE" = true ]; then flags+=(--gate-baseline); fi
          status=0
          node "$SCRIPTS/report.mjs" --plan "$RUNNER_TEMP/plan" --reports "$RUNNER_TEMP/reports" --out "$RUNNER_TEMP/report" --plan-result "$PLAN_RESULT" --shards-result "$SHARDS_RESULT" --stryker-result "$STRYKER_RESULT" "\${flags[@]}" > /dev/null || status=$?
          cat "$RUNNER_TEMP/report/summary.md" >> "$GITHUB_STEP_SUMMARY"
          exit "$status"`,
    );
  });
});

/**
 * spec-core's own run of the gate: its Stryker configuration, its comments over mutants, the two
 * workflows that call mutation.yml from this tree, and the baseline the weekly run reads.
 */
describe('this repository', () => {
  const read = (name: string): string => readFileSync(join(ROOT, name), 'utf8');
  /** A job of a workflow as written, from its key to the blank line after it. */
  const job = (workflow: string, name: string): string[] => {
    const lines = read(`.github/workflows/${workflow}`).split('\n');
    const from = lines.indexOf(`  ${name}:`);
    expect(from, `${workflow} has no job ${name}`).toBeGreaterThan(-1);
    const to = lines.indexOf('', from);
    return lines.slice(from, to === -1 ? undefined : to);
  };
  const config = async (): Promise<Record<string, unknown>> => ((await import(pathToFileURL(join(ROOT, 'stryker.config.mjs')).href)) as { default: Record<string, unknown> }).default;

  it("holds its Stryker configuration to the gate's rules: no break, and no concurrency of its own", async () => {
    const stryker = await config();
    expect(configProblems(stryker)).toEqual([]);
    expect(stryker['thresholds']).toEqual({ high: 97, low: 93, break: null });
    // The workflow runs four mutants at once, one to each of the runner's cores.
    expect(stryker['concurrency']).toBeUndefined();
    expect(stryker['mutate']).toEqual(['src/**/*.ts', '!src/**/index.ts']);
  });

  it('writes every comment over a mutant in a form the plan takes, and each precise one names a mutant Stryker makes', async () => {
    const stryker = await config();
    const mutator = (stryker['mutator'] ?? {}) as Record<string, unknown>;
    const files = await mutatedFiles(ROOT, stryker['mutate'] as string[]);
    expect(files).toContain('src/markdown/scan.ts');
    expect(await directiveProblems(ROOT, files, mutator)).toEqual([]);
    const { directives, problems } = equivalentDirectives(ROOT, files);
    expect(problems).toEqual([]);
    expect(directives.length).toBeGreaterThan(0);
    const withComments = [...new Set(directives.map((d) => d.file))];
    const { named, unmatched } = matchEquivalent(ROOT, await instrument(ROOT, mutator, new Map(withComments.map((file) => [file, true]))), directives);
    expect(unmatched).toEqual([]);
    expect(named.size).toBe(directives.length);
  }, 60_000);

  it('runs the gate on each pull request, from its own tree, and on no push', () => {
    expect(job('ci.yml', 'mutation')).toEqual([
      '  mutation:',
      "    if: github.event_name == 'pull_request'",
      '    uses: ./.github/workflows/mutation.yml',
      '    with:',
      '      scope: diff',
      '      base: origin/${{ github.base_ref }}',
      '      gate: true',
      '      scripts: scripts/mutation',
    ]);
    expect(job('ci.yml', 'all-green')).toContain('    needs: [test, coverage, mutation]');
  });

  it('runs every mutant weekly, Monday 02:00 UTC and by hand, against the baseline', () => {
    const on = read('.github/workflows/mutation-full.yml').split('\n');
    const from = on.indexOf('on:');
    expect(on.slice(from, on.indexOf('', from)).filter((line) => !line.trimStart().startsWith('#'))).toEqual(['on:', '  schedule:', "    - cron: '0 2 * * 1'", '  workflow_dispatch:']);
    expect(job('mutation-full.yml', 'full')).toEqual([
      '  full:',
      '    uses: ./.github/workflows/mutation.yml',
      '    with:',
      '      scope: full',
      '      baseline: mutation-baseline.json',
      '      gate-baseline: true',
      '      scripts: scripts/mutation',
    ]);
  });

  it('keeps its baseline as the report writes one, which the report reads', () => {
    const text = read('mutation-baseline.json');
    expect(`${JSON.stringify(baselineFile(readBaseline(JSON.parse(text))), null, 1)}\n`).toBe(text);
  });

  it('starts Stryker only through the gate, and through `npm run test:mutation` by hand', () => {
    for (const workflow of ['ci.yml', 'mutation-full.yml']) expect(read(`.github/workflows/${workflow}`)).not.toMatch(/stryker run/);
    const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
    expect(Object.entries(scripts).flatMap(([name, script]) => (script.includes('stryker') ? [name] : []))).toEqual(['test:mutation']);
  });
});
