/**
 * Which legs of the matrix an event runs, what `all green` waits for, and
 * which Node the types are of.
 *
 * A pull request runs four legs of nine, chosen by an `exclude`; every other
 * event leaves none out, so a leg that breaks alone is found on main. The
 * ruleset on main asks for `all green` and for nothing else, so a job it does
 * not need could fail and be merged, and so could one that is skipped, may
 * fail or tests nothing: each job is held as it is written. The lowest Node of
 * the matrix, of `engines` and of `@types/node` is one number written in three
 * files. See [[pull-request-legs]], [[all-green-is-required]] and
 * [[oldest-runtime-typed]].
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');

/** A line without its comment, since a comment runs nothing. Only a space or a tab before the `#` makes it one: after any other blank it is text. */
const code = (line: string): string => line.replace(/(?:^|[ \t])#.*$/, '');

const written = read('.github/workflows/ci.yml').split('\n');
const ci = written.map(code);

/** The lines without comments and without empty ones, and without the commit an action is pinned to, which Dependabot moves; no test holds that commit to its version. */
const said = ci.map((line) => line.replace(/[ \t]+$/, '').replace(/^( +- uses: [\w./-]+@)[0-9a-f]{40}$/, '$1')).filter((line) => line !== '');

/**
 * Every line under `jobs:`, as `said` has it. Whoever changes a job on
 * purpose changes it here too, and asks whether `all green` still fails
 * where the job finds something.
 */
const JOBS = [
  '  test:',
  '    name: test (${{ matrix.os }}, node ${{ matrix.node }})',
  '    runs-on: ${{ matrix.os }}',
  '    timeout-minutes: 15',
  '    strategy:',
  '      fail-fast: false',
  '      matrix:',
  '        os: [ubuntu-24.04, windows-2025, macos-26]',
  "        node: ['22', '24', '26']",
  `        exclude: \${{ fromJSON(github.event_name == 'pull_request' && '[{"node":"24"},{"os":"windows-2025","node":"26"},{"os":"macos-26","node":"26"}]' || '[]') }}`,
  '    steps:',
  '      - uses: actions/checkout@',
  '        with:',
  '          persist-credentials: false',
  '      - uses: actions/setup-node@',
  '        with:',
  '          node-version: ${{ matrix.node }}',
  '          cache: npm',
  '      - run: npm ci --ignore-scripts',
  '      - name: Type check',
  '        run: npm run lint',
  '      - name: Build',
  '        run: npm run build',
  '      - name: Test',
  '        run: npm test',
  '      - name: Links and cited names',
  '        shell: bash',
  '        run: |',
  '          npx --no-install @spec-family/spec-graph check',
  '          npx --no-install @spec-family/spec-guard cites',
  '  coverage:',
  '    name: coverage',
  '    runs-on: ubuntu-24.04',
  '    timeout-minutes: 10',
  '    steps:',
  '      - uses: actions/checkout@',
  '        with:',
  '          persist-credentials: false',
  '      - uses: actions/setup-node@',
  '        with:',
  "          node-version: '24'",
  '          cache: npm',
  '      - run: npm ci --ignore-scripts',
  '      - name: Test with coverage',
  '        run: npm run test:coverage',
  '  mutation:',
  "    if: github.event_name == 'pull_request'",
  '    uses: ./.github/workflows/mutation.yml',
  '    with:',
  '      scope: diff',
  '      base: origin/${{ github.base_ref }}',
  '      gate: true',
  '      scripts: scripts/mutation',
  '  all-green:',
  '    name: all green',
  '    if: ${{ always() }}',
  '    needs: [test, coverage, mutation]',
  '    runs-on: ubuntu-24.04',
  '    timeout-minutes: 5',
  '    steps:',
  '      - name: Every job passed',
  '        env:',
  "          RESULTS: ${{ join(needs.*.result, ' ') }}",
  '        run: |',
  '          echo "results: $RESULTS"',
  '          for result in $RESULTS; do',
  '            case "$result" in',
  '              success | skipped) ;;',
  '              *) echo "a job ended $result"; exit 1 ;;',
  '            esac',
  '          done',
];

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
    expect([...events.keys()]).toEqual(['push', 'pull_request', 'workflow_dispatch']);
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

  // It passes a job that is skipped, by its own `if` or for one it needs, one
  // that may fail, and one whose step is skipped, may fail or runs something
  // else. YAML has more ways to write each than a search would know, so the
  // jobs are held whole, and so are the keys beside them: `defaults` or `env`
  // there would change every step.
  it('needs jobs that are written as this list has them, line for line', () => {
    const comments = written.map((line) => line.slice(code(line).length));
    expect(comments.filter((comment) => /\$\{\{|[^\t -~]/.test(comment)), 'a comment is left out below, so it is plain ASCII, since YAML ends a line at more characters than this test does, and has no expression, which GitHub fills in inside a script before the shell reads it').toEqual([]);
    expect(said.slice(said.indexOf('jobs:') + 1), 'a job of ci.yml changed: if that is on purpose, and `all green` still fails where the job does, change `JOBS` in this test with it').toEqual(JOBS);
    expect(said.filter((line) => /^\S/.test(line)), 'a key of the whole workflow can change every job: if it is on purpose, add it here').toEqual(['name: CI', 'on:', 'concurrency:', 'permissions:', 'jobs:']);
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
