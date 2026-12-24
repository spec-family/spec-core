/**
 * Which legs of the matrix an event runs, what `all green` waits for, and
 * which Node the types are of.
 *
 * A pull request runs three legs of nine, chosen by an `exclude`; a push to
 * main and a run by hand leave none out, so a leg that breaks alone is found
 * there. The ruleset on main asks for `all green` and for nothing else, so a
 * job it does not need could fail and be merged. The lowest Node of the
 * matrix, of `engines` and of `@types/node` is one number written in three
 * files. See [[pull-request-legs]], [[all-green-is-required]] and
 * [[oldest-runtime-typed]].
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');

/** A line without its comment, since a comment runs nothing. */
const code = (line: string): string => line.replace(/(?:^|\s)#.*$/, '');

const ci = read('.github/workflows/ci.yml').split('\n').map(code);

/** The keys directly under a top-level `section` (`on` or `jobs`), each with its lines. */
function blocks(section: string): Map<string, string[]> {
  const start = ci.indexOf(`${section}:`);
  expect(start, `${section}: is read`).toBeGreaterThanOrEqual(0);
  const found = new Map<string, string[]>();
  let current: string[] = [];
  for (const line of ci.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    const key = /^ {2}([\w-]+):/.exec(line);
    if (key !== null) found.set(key[1] as string, (current = []));
    current.push(line);
  }
  return found;
}

const jobs = blocks('jobs');

/** What `pattern` finds in the one line of a job that it matches; a line written another way fails here first. */
function only(job: string, pattern: RegExp): RegExpExecArray {
  const found = (jobs.get(job) ?? []).flatMap((line) => pattern.exec(line) ?? []);
  expect(found[0], `${job}: a line like ${pattern.source}`).toBeDefined();
  return found as unknown as RegExpExecArray;
}

const list = (written: string): string[] => written.split(',').map((value) => value.trim().replace(/^'|'$/g, ''));

/** A one-line list of the matrix's, such as `os: [a, b]`. */
const axis = (name: string): string[] => list(only('test', new RegExp(`^ {8}${name}: \\[(.*)\\]$`))[1] as string);

/** The legs the matrix runs for an event. The `exclude` is read in the one form it has: an event's name, its list, and the list for any other event. */
function legs(event: string): string[] {
  const [, narrow, narrowed, otherwise] = only('test', /^ {8}exclude: \$\{\{ fromJSON\(github\.event_name == '(\w+)' && '(\[.*\])' \|\| '(\[.*\])'\) \}\}$/) as unknown as string[];
  const excluded = JSON.parse((event === narrow ? narrowed : otherwise) as string) as Array<Record<string, string>>;
  return axis('os')
    .flatMap((os) => axis('node').map((node): Record<string, string> => ({ os, node })))
    .filter((leg) => !excluded.some((rule) => Object.entries(rule).every(([key, value]) => leg[key] === value)))
    .map((leg) => `${leg['os']}, node ${leg['node']}`);
}

describe("the matrix's legs", () => {
  it('are three for a pull request: the oldest Node and the newest on the image of the gates, and the oldest on Windows', () => {
    expect(legs('pull_request')).toEqual(['ubuntu-24.04, node 22', 'ubuntu-24.04, node 26', 'windows-2025-vs2026, node 22']);
  });

  it('are all nine for a push to main and for a run by hand, and no other event starts the workflow', () => {
    expect([...blocks('on')].map(([event, lines]) => [event, ...lines.slice(1).filter((line) => line.trim() !== '')])).toEqual([['push', '    branches: [main]'], ['pull_request'], ['workflow_dispatch']]);
    const all = ['ubuntu-24.04', 'windows-2025-vs2026', 'macos-26'].flatMap((os) => ['22', '24', '26'].map((node) => `${os}, node ${node}`));
    for (const event of ['push', 'workflow_dispatch']) expect(legs(event), event).toEqual(all);
  });
});

describe('`all green`', () => {
  it('runs whatever became of the others, and needs every other job', () => {
    only('all-green', /^ {4}if: \$\{\{ always\(\) \}\}$/);
    const needs = list(only('all-green', /^ {4}needs: \[(.*)\]$/)[1] as string);
    expect(needs.sort()).toEqual([...jobs.keys()].filter((name) => name !== 'all-green').sort());
  });

  // The step is run where the workflow runs it, on Linux and in its bash;
  // elsewhere bash is another bash, or there is none.
  it.runIf(process.platform === 'linux')('passes where each job passed or was skipped, and fails for any other result', () => {
    const lines = jobs.get('all-green') ?? [];
    only('all-green', /^ {10}RESULTS: \$\{\{ join\(needs\.\*\.result, ' '\) \}\}$/);
    const script = lines.slice(lines.indexOf('        run: |') + 1).join('\n');
    const ends = (results: string): number | null => spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { ...process.env, RESULTS: results } }).status;
    expect(['success', 'success skipped', 'success failure success', 'cancelled success', 'success skipped timed_out'].map((results) => [results, ends(results)])).toEqual([
      ['success', 0],
      ['success skipped', 0],
      ['success failure success', 1],
      ['cancelled success', 1],
      ['success skipped timed_out', 1],
    ]);
  });
});

describe('the oldest Node the packages admit', () => {
  const manifest = JSON.parse(read('package.json')) as { engines: { node: string }; devDependencies: Record<string, string> };

  it('is the oldest the suite runs on, and the one the types are of', () => {
    const oldest = /^>=(\d+)$/.exec(manifest.engines.node)?.[1];
    expect(oldest).toBeDefined();
    expect(Math.min(...axis('node').map(Number))).toBe(Number(oldest));
    expect(/^\^(\d+)\.\d+\.\d+$/.exec(manifest.devDependencies['@types/node'] as string)?.[1]).toBe(oldest);
  });

  it('is one Dependabot proposes no other major of the types for', () => {
    const lines = read('.github/dependabot.yml').split('\n').map(code);
    const at = lines.indexOf("      - dependency-name: '@types/node'");
    expect(lines.slice(at - 1, at + 2)).toEqual(['    ignore:', "      - dependency-name: '@types/node'", "        update-types: ['version-update:semver-major']"]);
  });
});
