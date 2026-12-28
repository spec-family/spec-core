/**
 * The family's old home is named only as history.
 *
 * On 2026-10-26 the five repositories moved from the GitHub organization
 * DescentVTT to spec-family, and the packages from the `@descent-vtt` scope
 * to `@spec-family`
 * ([[one-organization-and-scope]]). The old scope written as present - in a command, an import or
 * an example - names a deprecated package, and the old owner in a path names
 * a repository that is not there.
 *
 * History keeps the old names as written, as [[history-keeps-old-names]] has it:
 * the changelog does throughout. Elsewhere, the records included, a passage
 * that names the date of the move is about the move and may name what it moved
 * from - "Until 2026-10-26 the tools were published as ..." is past. A link is
 * a pointer and names spec-family wherever it stands.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');

/** The old scope, and the old owner in a path. */
const OLD = /@descent-vtt\b|\bdescentvtt\//i;
/** A link to the old owner, which no history keeps. */
const LINK = /\bgithub\.com\/descentvtt\b/i;
const MOVED = '2026-10-26';

const HEADING = /^ {0,3}(#{1,6})\s/;
const ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+/;

/** How a file keeps history: all of it, or the passages that name the move. */
type Keeps = 'all' | 'move';

function keepsOf(file: string): Keeps {
  return file === 'CHANGELOG.md' ? 'all' : 'move';
}

/**
 * The passage each line stands in, as text: a run of lines up to a blank
 * line, a heading or the next list item, so that one item of a list is not
 * dated by its neighbour.
 */
function passagesOf(lines: readonly string[]): string[] {
  const out: string[] = [];
  let start = 0;
  const close = (end: number): void => {
    const text = lines.slice(start, end).join('\n');
    for (let at = start; at < end; at += 1) out[at] = text;
    start = end;
  };
  lines.forEach((line, at) => {
    if (line.trim() === '' || HEADING.test(line) || ITEM.test(line)) {
      close(at);
      if (line.trim() === '' || HEADING.test(line)) close(at + 1);
    }
  });
  close(lines.length);
  return out;
}

/** Each line of `text` that names the old home as present, as `line: text`. */
function presentOf(text: string, keeps: Keeps): string[] {
  const lines = text.split('\n');
  const passages = passagesOf(lines);
  return lines.flatMap((line, at) => {
    if (!OLD.test(line)) return [];
    const kept = !LINK.test(line) && (keeps === 'all' || passages[at]!.includes(MOVED));
    return kept ? [] : [`${at + 1}: ${line.trim()}`];
  });
}

/**
 * Every file a reader or a tool takes a name from: the documents, records
 * included, the workflows, the scripts, the sources and package.json. The
 * tests stay out, as in tests/names.test.ts: their cases name the old scope
 * to be found.
 */
function files(): string[] {
  const skip = new Set(['node_modules', 'dist', 'coverage', 'reports', '.stryker-tmp', '.git', 'tests', 'package-lock.json']);
  const below = (directory: string): string[] =>
    readdirSync(join(ROOT, directory), { withFileTypes: true }).flatMap((entry) => {
      if (skip.has(entry.name)) return [];
      const path = directory === '' ? entry.name : `${directory}/${entry.name}`;
      if (entry.isDirectory()) return below(path);
      return /\.(?:md|ya?ml|json|[cm]?[jt]s|sh)$/.test(entry.name) ? [path] : [];
    });
  return below('').sort();
}

describe('reading a file for the old home named as present', () => {
  it('finds the old scope and the old owner in a path, whatever the case', () => {
    expect(presentOf('npm install --save-dev @descent-vtt/spec-guard', 'move')).toEqual(['1: npm install --save-dev @descent-vtt/spec-guard']);
    expect(presentOf('import x from "@Descent-VTT/spec-core/pattern";', 'move')).toHaveLength(1);
    expect(presentOf('Clone DescentVTT/spec-core.', 'move')).toHaveLength(1);
    expect(presentOf('see https://github.com/descentvtt/spec-guard/pull/68', 'move')).toHaveLength(1);
  });

  it('reads past a name that only resembles one', () => {
    for (const text of ['a repository outside DescentVTT.', 'descent-vtt alone', '@spec-family/spec-guard', 'email@descent-vttx.org', 'xdescentvtt/']) {
      expect(presentOf(text, 'move'), text).toEqual([]);
    }
  });

  it('keeps a passage that names the date of the move, and no other date, outside the changelog', () => {
    const passage = ['Until 2026-10-26 the tools were published as', '`@descent-vtt/<name>`, and moving is a reinstall.'].join('\n');
    expect(presentOf(passage, 'move')).toEqual([]);
    expect(presentOf(passage.replace('2026-10-26', '2026-10-07'), 'move')).toHaveLength(1);
    // A link names the new home, whatever the passage is about.
    expect(presentOf('Until 2026-10-26 it was at https://github.com/DescentVTT/spec-core.', 'move')).toHaveLength(1);
    // A blank line ends the passage, and so does a heading or another item.
    expect(presentOf(`Until 2026-10-26 it was elsewhere.\n\nInstall @descent-vtt/spec-guard.`, 'move')).toHaveLength(1);
    expect(presentOf(`- Moved on 2026-10-26.\n- Install @descent-vtt/spec-guard.`, 'move')).toHaveLength(1);
    expect(presentOf(`Until 2026-10-26 it was elsewhere.\n## Now\nInstall @descent-vtt/spec-guard.`, 'move')).toHaveLength(1);
  });

  it('keeps everything in the changelog but a link', () => {
    expect(presentOf('- `npm uninstall @descent-vtt/<name>`', 'all')).toEqual([]);
    expect(presentOf('(https://github.com/DescentVTT/spec-core/pull/3)', 'all')).toHaveLength(1);
  });
});

describe('the files of this repository', () => {
  const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
  const all = files();

  it('are read: the documents, the records, the workflows, the scripts, the sources and the manifest', () => {
    // A directory that moved, or an extension this file no longer reads,
    // would leave the check below nothing to fail on.
    expect(all).toEqual(
      expect.arrayContaining([
        'README.md',
        'CHANGELOG.md',
        'docs/adopting.md',
        'docs/tutorial.md',
        'docs/records/2026-09-26-core-copied-not-depended-on.md',
        'docs/rules/tool-releases.md',
        '.github/workflows/ci.yml',
        'package.json',
        'scripts/vendor.mjs',
        'src/path/index.ts',
      ]),
    );
    // The rules on names and the guides that say how to move do name the old scope.
    expect(all.filter((file) => OLD.test(read(file)))).toEqual(expect.arrayContaining(['CHANGELOG.md', 'README.md', 'docs/rules/tool-releases.md']));
  });

  it('name the old organization and scope only as history', () => {
    expect(all.flatMap((file) => presentOf(read(file), keepsOf(file)).map((line) => `${file}:${line}`))).toEqual([]);
  });
});
