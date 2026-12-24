import { posix } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  basename,
  dirname,
  extname,
  isAbsolutePath,
  isInside,
  isRelativeReference,
  joinPosix,
  normalise,
  normalisePosix,
  relativePath,
  resolveInside,
  segments,
  splitReference,
  toPosix,
} from '../src/path/index.js';

describe('repository paths', () => {
  it.each([
    ['docs/adr/0001.md', 'docs/adr/0001.md'],
    ['./docs//adr/./0001.md', 'docs/adr/0001.md'],
    ['docs\\adr\\0001.md', 'docs/adr/0001.md'],
    ['docs/adr/../README.md', 'docs/README.md'],
    ['docs/', 'docs'],
    ['.', ''],
    ['', ''],
  ])('normalise(%j) is %j', (input, expected) => {
    expect(normalise(input)).toBe(expected);
  });

  it.each(['../x', 'docs/../../x', '/etc/passwd', 'C:/x', 'C:x', '\\\\server\\share'])(
    'refuses %j, which is not inside the repository',
    (input) => {
      expect(normalise(input)).toBeNull();
    },
  );

  it('resolves inside a directory, and answers null for a climb out', () => {
    expect(resolveInside('briefs', '../docs/adr/0001.md')).toBe('docs/adr/0001.md');
    expect(resolveInside('briefs/archive', '../../README.md')).toBe('README.md');
    expect(resolveInside('briefs', '../../x')).toBeNull();
    expect(resolveInside('', 'a/./b')).toBe('a/b');
  });

  it('knows what lies inside a directory', () => {
    expect(isInside('src/a.ts', 'src')).toBe(true);
    expect(isInside('src', 'src')).toBe(true);
    expect(isInside('srcs/a.ts', 'src')).toBe(false);
    expect(isInside('anything', '')).toBe(true);
  });

  it('writes the relative path a link needs', () => {
    expect(relativePath('briefs/archive', 'briefs/002_x.md')).toBe('../002_x.md');
    expect(relativePath('briefs', 'docs/adr/0001.md')).toBe('../docs/adr/0001.md');
    expect(relativePath('docs', 'docs/adr/0001.md')).toBe('adr/0001.md');
    expect(relativePath('docs', 'docs')).toBe('.');
    expect(relativePath('', 'a/b')).toBe('a/b');
    expect(relativePath('a/b', '')).toBe('../..');
    expect(relativePath('a/b', 'a')).toBe('..');
  });

  it('compares paths with their case, on every host', () => {
    expect(normalise('Docs/ADR/A.md')).toBe('Docs/ADR/A.md');
    expect(isInside('SRC/a.ts', 'src')).toBe(false);
    expect(isInside('SRC', 'src')).toBe(false);
    expect(relativePath('Docs', 'docs/a.md')).toBe('../docs/a.md');
  });

  it('splits paths into names', () => {
    expect(segments('./a//b/./c/')).toEqual(['a', 'b', 'c']);
    expect(dirname('a/b/c.md')).toBe('a/b');
    expect(dirname('c.md')).toBe('');
    expect(basename('a/b/c.md')).toBe('c.md');
    expect(basename('c.md')).toBe('c.md');
  });

  it('reads an extension, and not a hidden name as one', () => {
    expect(extname('a/b/README.MD')).toBe('.md');
    expect(extname('.github')).toBe('');
    expect(extname('.eslintrc.json')).toBe('.json');
    expect(extname('Makefile')).toBe('');
    expect(extname('a.b/c')).toBe('');
  });
});

describe('host paths and link destinations', () => {
  it('turns backslashes into slashes', () => {
    expect(toPosix('C:\\repo\\docs')).toBe('C:/repo/docs');
  });

  it.each([
    ['/etc', true],
    ['\\x', true],
    ['C:/x', true],
    ['c:x', true],
    ['docs/x', false],
    ['./x', false],
    ['', false],
  ])('isAbsolutePath(%j) is %s', (input, expected) => {
    expect(isAbsolutePath(input)).toBe(expected);
  });

  it.each([
    ['../docs/a.md', true],
    ['a.md#section', true],
    // A colon past the start names no scheme.
    ['guide.md#step:2', true],
    ['#section', false],
    ['', false],
    ['/root.md', false],
    ['https://example.com/a.md', false],
    ['mailto:someone@example.com', false],
    ['C:/x.md', false],
  ])('isRelativeReference(%j) is %s', (input, expected) => {
    expect(isRelativeReference(input)).toBe(expected);
  });

  it('separates a destination from its query and fragment', () => {
    expect(splitReference('a.md#b')).toEqual({ path: 'a.md', suffix: '#b' });
    expect(splitReference('a.md?x=1#b')).toEqual({ path: 'a.md', suffix: '?x=1#b' });
    expect(splitReference('a.md')).toEqual({ path: 'a.md', suffix: '' });
    // A fragment alone points into the file that holds it: no path.
    expect(splitReference('#usage')).toEqual({ path: '', suffix: '#usage' });
  });

  it('normalises general POSIX paths, keeping what a relative path climbs', () => {
    expect(normalisePosix('../a/./b/../c')).toBe('../a/c');
    expect(normalisePosix('a/../../b')).toBe('../b');
    expect(normalisePosix('/a/../../b')).toBe('/b');
    expect(normalisePosix('../../a')).toBe('../../a');
    expect(normalisePosix('/')).toBe('/');
    expect(joinPosix('a', '', 'b/../c')).toBe('a/c');
    expect(joinPosix('/root', 'x')).toBe('/root/x');
    // An empty part is nothing to join, not the root.
    expect(joinPosix('', 'docs/a.md')).toBe('docs/a.md');
  });
});

describe("beside Node's own `path.posix`, which gives a path one answer on every host", () => {
  /** Every text of up to `length` characters of `a`, `b`, `.` and `/`. */
  const texts = (length: number): string[] => (length === 0 ? [''] : ['', ...texts(length - 1).flatMap((text) => ['a', 'b', '.', '/'].map((char) => char + text))]);
  const short = texts(7);
  /** Node keeps a slash at the end and calls the empty path `.`; this module does neither. */
  const trimmed = (path: string): string => (path === '/' ? path : path.replace(/^\.?\/?$|\/$/, ''));
  /** Each case where the two differ, as `case: ours, theirs`. */
  const differences = <T>(cases: readonly T[], ours: (item: T) => unknown, theirs: (item: T) => unknown): string[] =>
    cases.flatMap((item) => (ours(item) === theirs(item) ? [] : [`${JSON.stringify(item)}: ${JSON.stringify(ours(item))}, ${JSON.stringify(theirs(item))}`]));
  const inRepository = (path: string): string | null => (path === '..' || path.startsWith('../') ? null : trimmed(path));
  // The paths of a repository in the one form `normalise` writes: all that the functions below are given.
  const canonical = [...new Set(texts(5).filter((text) => !text.startsWith('/')).map((text) => inRepository(posix.normalize(text))))].filter((path) => path !== null);
  const pairs = canonical.flatMap((a) => canonical.map((b) => [a, b] as const));

  it('normalises and joins each short text as Node does', () => {
    expect(short).toHaveLength(21_845);
    expect(differences(short, normalisePosix, (text) => trimmed(posix.normalize(text)))).toEqual([]);
    expect(differences(short, normalise, (text) => (text.startsWith('/') ? null : inRepository(posix.normalize(text))))).toEqual([]);
    const parts = texts(3).flatMap((a) => texts(3).map((b) => [a, b] as const));
    expect(differences(parts, ([a, b]) => joinPosix(a, b), ([a, b]) => trimmed(posix.join(a, b)))).toEqual([]);
  });

  it('takes a path apart, and finds one from another, as Node does', () => {
    expect(canonical.length).toBeGreaterThan(200);
    expect(differences(canonical, dirname, (path) => trimmed(posix.dirname(path)))).toEqual([]);
    expect(differences(canonical, basename, posix.basename)).toEqual([]);
    expect(differences(canonical, extname, posix.extname)).toEqual([]);
    expect(differences(pairs, ([from, to]) => relativePath(from, to), ([from, to]) => posix.relative(`/${from}`, `/${to}`) || '.')).toEqual([]);
    expect(differences(pairs, ([path, directory]) => isInside(path, directory), ([path, directory]) => !posix.relative(`/${directory}`, `/${path}`).split('/').includes('..'))).toEqual([]);
    const relatives = canonical.slice(0, 100).flatMap((directory) => texts(4).map((relative) => [directory, relative] as const));
    expect(differences(relatives, ([directory, relative]) => resolveInside(directory, relative), ([directory, relative]) => inRepository(posix.normalize(`${directory || '.'}/${relative}`)))).toEqual([]);
  });
});
