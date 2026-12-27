// @ts-check
/**
 * Mutation testing: every module under src/ against the whole suite. Every
 * module here is pure and every test is a unit test, so there is one suite,
 * not two. A defect here is a defect in every tool that vendors the module.
 *
 * The family's mutation gate runs it, with the scripts in scripts/mutation/,
 * which put the gate's plugins and each run's `mutate` on top of this file:
 * on a pull request the mutants of the lines it changes, and every mutant
 * weekly, against mutation-baseline.json (.github/workflows/mutation.yml,
 * called from ci.yml and mutation-full.yml; [[changed-lines-gated]] and [[full-run-weekly]]).
 * The plan lists a pull request's mutants with this file as its merge base
 * has it, so it imports nothing beside it.
 *
 * `npm run test:mutation` runs every mutant in one process with this file
 * alone, for a run by hand.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  packageManager: 'npm',
  testRunner: 'vitest',

  // The whole suite but the files vitest.mutation.config.ts leaves out, which
  // reach nothing under src/; that file says why, and why a mutant's quickest
  // test files run first. With `related` off every run starts from every
  // test, whichever files its ranges hold.
  vitest: { configFile: 'vitest.mutation.config.ts', related: false },
  // Only the tests that reached a mutated line run for it, and the plan
  // estimates each mutant by them.
  coverageAnalysis: 'perTest',
  mutate: ['src/**/*.ts', '!src/**/index.ts'],

  // Stryker's sandbox rewrites a tsconfig that reaches outside the project,
  // and the rewriter calls a TypeScript API the native TypeScript 7 compiler
  // does not expose. A file that does not exist makes the step a no-op, as in
  // the sibling tools.
  tsconfigFile: 'tsconfig.stryker-noop.json',
  disableTypeChecks: 'src/**/*.ts',

  reporters: ['html', 'json', 'clear-text', 'progress'],
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  clearTextReporter: { allowColor: false, maxTestsToLog: 0, reportScoreTable: true },

  // A hung mutant is a real detection when Stryker's hit counter ends it, and
  // not when this clock does ([[clock-timeout-never-caught]]): a loop that no longer ends runs until
  // the hit limit ends the run, a count that is the same on any runner. This
  // is what a mutant is allowed over one and a half times its tests' own time
  // before the clock calls it hung, and the gate fails such a Timeout. The
  // mutation suite's bound on a test, 30 seconds, sits under it
  // (vitest.mutation.config.ts), so a test left waiting on a promise a mutant
  // never settles fails first, a kill; the bound is set by the dry run's
  // slowest test, where every file is instrumented. The sweep had five
  // seconds and a bound of a minute, over the clock.
  timeoutMS: 40000,

  // No concurrency here: the family's workflow runs four mutants at once, one
  // to each of the hosted runner's four cores (`--concurrency 4`).

  // The score is reported and never a gate: a pull request fails on a mutant
  // of a line it changed that is undetected and unexplained, and the weekly
  // run on one new against mutation-baseline.json ([[report-counts-each-once]]). The family's
  // plan refuses a `break`. The sweep's was 94.5, under the last measurement
  // and moved only up (https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-09-27-the-sweep-of-119345e-and-the-gate-at-945).
  thresholds: { high: 97, low: 93, break: null },
};
