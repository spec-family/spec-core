import { describe, expect, it } from 'vitest';

import { findWitness } from '../../src/pattern/automaton.js';
import { compileGlob, globsApart, globWitness, type Glob, type GlobOptions } from '../../src/pattern/index.js';

const PATH: GlobOptions = { dialect: 'path', caseSensitive: true };
const FILE: GlobOptions = { ...PATH, literal: 'file' };
const DIRECTORY: GlobOptions = { ...PATH, literal: 'directory' };
const RIPGREP: GlobOptions = { dialect: 'ripgrep', caseSensitive: true };
const GITIGNORE: GlobOptions = { dialect: 'gitignore', caseSensitive: true };

const glob = (pattern: string, options: GlobOptions = FILE): Glob => compileGlob(pattern, options);
const apart = (x: string, y: string, ox: GlobOptions = FILE, oy: GlobOptions = ox): boolean => {
  const a = glob(x, ox);
  const b = glob(y, oy);
  // The question is the same whichever glob comes first.
  expect(globsApart(b, a)).toBe(globsApart(a, b));
  return globsApart(a, b);
};

describe('two globs proved apart', () => {
  it('by the directories their matches lie under', () => {
    expect(apart('src/**', 'lib/**')).toBe(true);
    expect(apart('src/a/*.ts', 'src/b/*.ts')).toBe(true);
    expect(apart('src/**', 'src/a/b.ts')).toBe(false);
    expect(apart('src/a/**', 'src/**')).toBe(false);
    // A directory whose name another's starts with is not above it.
    expect(apart('src/**', 'srcs/**')).toBe(true);
    expect(apart('srcs/**', 'src/**')).toBe(true);
    // A match at any depth lies under every directory.
    expect(apart('**/x.ts', 'src/**')).toBe(false);
    expect(apart('**/*.ts', 'src/a.ts')).toBe(false);
    expect(apart('src/**', '**/x.ts')).toBe(false);
  });

  it('by how the last name of every match starts and ends', () => {
    expect(apart('src/*.ts', 'src/*.md')).toBe(true);
    expect(apart('src/a*', 'src/b*')).toBe(true);
    expect(apart('src/ab*', 'src/a*')).toBe(false);
    expect(apart('src/*x.ts', 'src/*.ts')).toBe(false);
    expect(apart('src/a.ts', 'src/b.ts')).toBe(true);
    expect(apart('src/a.ts', 'src/a.ts')).toBe(false);
    // A start that one allows and an end the other does: both must meet.
    expect(apart('src/a*z', 'src/a*y')).toBe(true);
    expect(apart('src/a*z', 'src/b*z')).toBe(true);
    // A class or a `?` is no literal text; the literal runs around it are.
    expect(apart('src/[ab]x', 'src/[ab]y')).toBe(true);
    expect(apart('src/?x', 'src/ax')).toBe(false);
    expect(apart('src/?x', 'src/a')).toBe(true);
    // An escaped character is a literal one.
    expect(apart('src/a\\*', 'src/a*')).toBe(false);
    expect(apart('src/\\*a', 'src/*b')).toBe(true);
    // The name and the directory each prove it alone.
    expect(apart('**/*.ts', '**/*.md')).toBe(true);
    expect(apart('**/*.ts', 'src/**/*.md')).toBe(true);
  });

  it('never by the name where a path may go on below the pattern', () => {
    // A final `**` or `/` lets the path go on.
    expect(apart('src/**', 'src/*.md')).toBe(false);
    expect(apart('src/', 'src/*.md')).toBe(false);
    // A literal read as a directory, or as either, may be a directory.
    expect(apart('src/a.ts', 'src/a.ts/x.md', DIRECTORY, FILE)).toBe(false);
    expect(apart('src/a.ts', 'src/a.ts/x.md', PATH, FILE)).toBe(false);
    expect(apart('src/a.ts', 'src/b.ts', PATH, PATH)).toBe(false);
    expect(apart('src/a.ts', 'src/b.ts', DIRECTORY, DIRECTORY)).toBe(true);
    // gitignore matches what lies under a match too.
    expect(apart('src/*.ts', 'src/*.md', GITIGNORE)).toBe(false);
    expect(apart('src/**', 'lib/**', GITIGNORE)).toBe(true);
    expect(apart('*.ts', 'lib/**', GITIGNORE)).toBe(false);
  });

  it('reads each brace alternative on its own, and every pair must be apart', () => {
    expect(apart('{src,lib}/*.ts', 'docs/**')).toBe(true);
    expect(apart('{src,lib}/*.ts', 'lib/**')).toBe(false);
    expect(apart('src/{a,b}.ts', 'src/c.ts')).toBe(true);
    expect(apart('src/{a.ts,b/**}', 'src/c.ts')).toBe(false);
    expect(apart('src/{a,b}.ts', 'src/b.ts')).toBe(false);
  });

  it('reads a rooted pattern under the root, apart from every relative one', () => {
    expect(apart('/a/**', 'a/**', PATH)).toBe(true);
    expect(apart('/*', 'a/b', PATH)).toBe(true);
    expect(apart('/*', '/a/b', PATH)).toBe(false);
    expect(apart('/a/**', '/a/b/**', PATH)).toBe(false);
    expect(apart('/a/**', '/b/**', PATH)).toBe(true);
    // A rooted directory whose name another's starts with is not above it either.
    expect(apart('/a/**', '/ab/**', PATH)).toBe(true);
    // In gitignore a leading slash only anchors.
    expect(apart('/a/**', 'a/x', GITIGNORE, FILE)).toBe(false);
  });

  it('reads ripgrep: a pattern with no slash at any depth, one with a slash from the root', () => {
    expect(apart('*.ts', 'src/a.md', RIPGREP)).toBe(true);
    expect(apart('*.ts', 'src/a.ts', RIPGREP)).toBe(false);
    expect(apart('src/*.ts', 'lib/*.ts', RIPGREP)).toBe(true);
  });

  it('never for a glob that ignores case', () => {
    const loose: GlobOptions = { ...FILE, caseSensitive: false };
    expect(apart('src/a.ts', 'lib/b.ts', loose, FILE)).toBe(false);
    expect(apart('src/a.ts', 'lib/b.ts', loose)).toBe(false);
  });

  it('answers a witness of none before any search, for any two of those included', () => {
    expect(globWitness([glob('src/**'), glob('lib/**')], [], 0)).toEqual({ kind: 'none' });
    expect(globWitness([glob('**'), glob('src/*.ts'), glob('src/*.md')], [], 0)).toEqual({ kind: 'none' });
    // Not apart, a search with no budget says it could not decide.
    expect(globWitness([glob('src/**'), glob('**/*.ts')], [], 0)).toEqual({ kind: 'undecided' });
    expect(globWitness([glob('src/**')], [], 0)).toEqual({ kind: 'undecided' });
  });
});

describe('a proof, never a guess', () => {
  // Every pattern of one or two segments over these, in each dialect and
  // reading, against every other: where the two are called apart, the search
  // over their automata, which never asks globsApart, must find no path.
  const SEGMENTS = ['a', 'b', 'ab', '*', 'a*', '*b', '?', '[ab]', '**'];
  const patterns = [
    ...SEGMENTS,
    ...SEGMENTS.flatMap((x) => SEGMENTS.map((y) => `${x}/${y}`)),
    '{a,b}/a',
    'a/{a,b*}',
    '{a/**,b}',
    'a/',
    '/a/*',
    '/*',
    'a\\*b',
  ];
  const OPTIONS = [FILE, DIRECTORY, PATH, RIPGREP, GITIGNORE];
  const globs = OPTIONS.flatMap((options) => patterns.flatMap((pattern) => (pattern === '**/**' ? [] : [{ pattern, options, glob: glob(pattern, options) }])));

  it('finds no path two globs share where it calls them apart', () => {
    let proved = 0;
    const wrong: string[] = [];
    for (const [i, x] of globs.entries()) {
      for (const y of globs.slice(i)) {
        if (!globsApart(x.glob, y.glob)) continue;
        proved += 1;
        const found = findWitness([x.glob.automaton, y.glob.automaton], [], 100_000);
        if (found.kind !== 'none') wrong.push(`${x.pattern} (${x.options.dialect}) ~ ${y.pattern} (${y.options.dialect}): ${JSON.stringify(found)}`);
      }
    }
    expect(wrong).toEqual([]);
    // And it proves a share of them, so the test reads a proof at all.
    expect(proved).toBeGreaterThan(10_000);
  });
});
