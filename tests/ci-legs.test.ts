/**
 * Which legs of the matrix an event runs, what `all green` waits for, and
 * which Node the types are of.
 *
 * A pull request runs four legs of nine, chosen by an `exclude`; every other
 * event leaves none out, so a leg that breaks alone is found on main. The
 * ruleset on main asks for `all green` and for nothing else, so a job it does
 * not need could fail and be merged, and so could one that is skipped or may
 * fail. The lowest Node of the matrix, of `engines` and of `@types/node` is
 * one number written in three files. See [[pull-request-legs]], [[all-green-is-required]] and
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

/** What a job needs, in one line or as a list below. */
function needsOf(job: string): string[] {
  const lines = jobs.get(job) ?? [];
  const at = lines.findIndex((line) => /^ {4}needs:/.test(line));
  const inline = /^ {4}needs: \[(.*)\]$/.exec(lines[at] ?? '')?.[1];
  if (inline !== undefined) return list(inline);
  const below: string[] = [];
  for (const line of lines.slice(at + 1)) {
    const name = /^ {4,6}- ([\w-]+)$/.exec(line)?.[1];
    if (name === undefined) break;
    below.push(name);
  }
  return below;
}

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
  it('are four for a pull request: the oldest Node on each system, and the newest on the image of the gates', () => {
    expect(legs('pull_request'), 'the rule `pull-request-legs` in docs/rules/tests-and-toolchain.md names these four: change it too').toEqual([
      'ubuntu-24.04, node 22',
      'ubuntu-24.04, node 26',
      'windows-2025, node 22',
      'macos-26, node 22',
    ]);
  });

  it('are every image with every Node for a push to main, a run by hand and any other event', () => {
    const events = blocks('on');
    const filters = (event: string): string[] => (events.get(event) ?? ['no such event']).slice(1).filter((line) => /^ {4}(?:branches|paths)/.test(line));
    expect([...events.keys()]).toEqual(expect.arrayContaining(['push', 'pull_request', 'workflow_dispatch']));
    expect(filters('push')).toEqual(['    branches: [main]']);
    expect(filters('pull_request')).toEqual([]);
    const every = axis('os').flatMap((os) => axis('node').map((node) => `${os}, node ${node}`));
    for (const event of events.keys()) if (event !== 'pull_request') expect(legs(event), event).toEqual(every);
  });
});

describe('`all green`', () => {
  it('runs whatever became of the others, and needs every other job', () => {
    only('all-green', /^ {4}if: \$\{\{ always\(\) \}\}$/);
    expect(needsOf('all-green').sort()).toEqual([...jobs.keys()].filter((name) => name !== 'all-green').sort());
  });

  // It passes a skipped job, and one that failed where it may: both are
  // `skipped` or `success` to it. So is a job whose step was skipped, or
  // failed where it may, its own step too.
  it('needs no job that is skipped but the mutants of a pull request, none that skips a step, and none that may fail', () => {
    const named = (key: string): string[] => {
      const written = new RegExp(`(?:^|[\\s{,])["']?${key}["']?\\s*:`);
      return [...jobs].flatMap(([job, lines]) => lines.filter((line) => written.test(line)).map((line) => `${job}: ${line.trim()}`));
    };
    expect(named('if'), 'a job that is skipped, or that skips a step, passes `all green`').toEqual([
      "mutation: if: github.event_name == 'pull_request'",
      'all-green: if: ${{ always() }}',
    ]);
    expect(named('continue-on-error'), 'a job that may fail passes `all green`').toEqual([]);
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
    const oldest = /^>=(\d+)/.exec(manifest.engines.node)?.[1];
    expect(oldest).toBeDefined();
    expect(Math.min(...axis('node').map(Number))).toBe(Number(oldest));
    expect(/^\^(\d+)\.\d+\.\d+$/.exec(manifest.devDependencies['@types/node'] as string)?.[1]).toBe(oldest);
  });

  it('is one Dependabot proposes no other major of the types for', () => {
    const lines = read('.github/dependabot.yml').split('\n').map(code);
    const below = lines.slice(lines.indexOf('    ignore:') + 1);
    const end = below.findIndex((line) => /^ {0,5}\S/.test(line));
    const ignored = below.slice(0, end === -1 ? undefined : end).join('\n').split(/^ {6}- /m);
    expect(ignored.find((entry) => entry.startsWith("dependency-name: '@types/node'\n"))).toMatch(/^ {8}update-types: \['version-update:semver-major'\]$/m);
  });
});
