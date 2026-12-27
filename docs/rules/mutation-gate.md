# The mutation gate

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## nothing-measured-under-as

**Nothing a mutator reads stands under `as`.**

**Status:** active  
**Check:** each repository's `tests/mutation-unmeasured.test.ts`, "this
repository"

Nothing a mutator reads stands under a TypeScript `as`. Stryker makes no
mutant of what stands under one, and no report says so. So a lookup that
cannot miss is written `x!`, a cast is put on a name, and a type is said on
the declaration or with `satisfies`. `scripts/mutation-unmeasured.mjs` counts
the places a mutator would have applied under a cast;
`tests/mutation-unmeasured.test.ts` holds the tree to that count on every
change, and each full run holds its merged report to it.

## load-failure-gets-a-test

**A mutant that stops a test file loading gets a test of its own.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the report", for the error that
fails; unchecked: that a disable is there only where no test can do it

A mutant that stops a test file loading has no verdict: Stryker reports it as
an error since its 10.1, not as a survivor, and the gate fails on an error, in
a pull request ([changed-lines-gated](#changed-lines-gated)) and in a full
run. Such a mutant is killed by a test that loads the smallest thing that
still meets it and fails in a test's body. Where no test can do that, it takes
the disable of [equivalent-has-its-comment](#equivalent-has-its-comment).

## equivalent-written-out-first

**A clock-decided equivalent is written out of the code.**

**Status:** active  
**Check:** `tests/mutation-unmeasured.test.ts`, "the marks that leave a mutant
out of a mutation run", for the disables of spec-core; unchecked: that the
code was tried first

An equivalent mutant whose verdict a clock decides, a timeout on a slow runner
and a survivor on a fast one, is not left to the clock. Its line is written so
that no mutant of it is equivalent where some way of writing it does that, and
where every way makes one, the mutant has the precise comment
[equivalent-has-its-comment](#equivalent-has-its-comment) describes. A
relational operator makes two mutants, so such a bound, which one step more
passes over unread, is written `Math.min(at, to) !== to` and not `at < to`,
whose mutant `at <= to` is equivalent. In spec-core,
`tests/mutation-unmeasured.test.ts` holds each `Stryker disable` to its form
and to a mutant Stryker makes under it, lists what the disables of each file
leave out, and counts them.

## quickest-test-file-first

**The file that last failed runs first, then the quickest.**

**Status:** active  
**Check:** each repository's `tests/mutation-order.test.ts`

In a mutation run a mutant's test files run the quickest first, where vitest
runs the longest first (`vitest.mutation.config.ts`). Stryker runs them one
after another and stops at the first failure, so the order decides what a kill
costs and, for a mutant that some input never lets end, whether it is a kill
or a timeout. The order leaves no test out of the run, and `npm test` keeps
vitest's order.

First of all runs a file that failed when the worker last ran it. A reporter
in `vitest.mutation.config.ts` keeps that verdict, since vitest 5's cache
keeps a failure from a narrowed run until the whole file passes. The times are
vitest's cache's, each whole file's.

The workers of one run share that record through a file in Stryker's sandbox:
a worker reads it once, when it starts, and writes its own whole after each
run, so a worker that takes the place of one that timed out begins with what
the last writer held.

## loops-end-under-mutants

**A loop ends under every mutant, or the hit counter ends it.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the report", for the Timeout of the
clock that fails; unchecked: a loop whose mutant the baseline or a disable
holds; not so in spec-guard, for a few loops under a `Stryker disable`

A loop ends under every mutant of it that Stryker's hit counter does not end
first, not only under the code as written: a mutant that neither ends is a
Timeout of the clock, and on a hot line the counter seldom comes first. Where
the counter does not come first, a loop over a known number of things is made
by its length, as `Array.from` does, with no counter to step the wrong way; a
loop whose progress no bound holds checks it, and fails with an internal error
where it made none, which the code as written never does.

## survivor-is-read

**A survivor is killed by a decision or explained.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the report", for a survivor with
neither; unchecked: that the test asserts a decision, that a reason is true,
and that an entry of the baseline was read

A surviving mutant is read, and either killed by a test that asserts a
decision or left with a comment saying why it is equivalent. One that a full
run finds may go into the baseline in place of both, as
[full-run-weekly](#full-run-weekly) says. A test that restates the
implementation to kill a mutant is worse than the survivor.

## changed-lines-gated

**A pull request runs the mutants of the lines it changes.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the diff scope", "the plan, run on
a repository", "the report", "the workflow", "this repository";
`tests/ci-legs.test.ts`, "the matrix's legs", for the missing `paths:` filter;
each tool's `tests/mutation-gate.test.ts`, "when the gate runs"; unchecked: a
`paths:` filter in the four tools, and the ruleset on main

- Every pull request runs the mutants that span a line of mutated code it adds
  or changes, diffed from the merge base of its base branch and GitHub's merge
  commit, with `--no-renames` (a renamed file is all new lines) and `--text`
  (a `-diff` attribute hides nothing). A deletion marks the lines on both
  sides of it.

- It fails on an unexplained mutant (Survived or NoCoverage), on a Timeout of
  the clock, on a mutant that ended in an error (RuntimeError or CompileError:
  a vitest worker that crashed or a suite that did not load leaves its mutants
  so, and those that would have survived must not pass), on a refuted
  equivalence comment, on a planned mutant missing from the shards, reported
  twice or from the wrong shard, on a mutant no plan holds, and when the plan,
  Stryker's dry run or a shard fails.

- The baseline of a full run ([full-run-weekly](#full-run-weekly)) plays no
  part: a pull request that touches a line with a known survivor kills it or
  records it.

- There is no `paths:` filter, so the check always reports. A pull request
  that changes no mutated line has no mutant and still starts Stryker once, so
  a Dependabot update of Stryker or vitest that leaves it unable to start
  fails its own pull request.

- It is required through each repository's `all green`, the one check every
  ruleset requires. A `mutation` job in `ci.yml` calls spec-core's workflow
  ([one-copy-of-the-scripts](#one-copy-of-the-scripts)) on pull requests only.
  On a push to main the job is skipped, which `all green` passes; such a push
  runs neither a diff nor the full set.

## clock-timeout-never-caught

**A hit limit is a kill; a clock's Timeout never is.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the two kinds of Timeout", "the
report", "the plan, run on a repository"; each repository's
`tests/mutation-order.test.ts`, for the bounds under the clock; not so in
spec-core, spec-brief and spec-harness, whose configurations do not say what
was measured

spec-core and the tools run Stryker's vitest runner with `perTest` coverage.
Under vitest a mutant that loops in synchronous code cannot be stopped by
vitest's own test timeout, which only fires between ticks. Stryker stops it
with its hit counter: a mutant whose code ran more than a hundred times as
often as the dry run ran it is ended, and reported as a Timeout with the
reason `Hit limit reached (n/m)`. That is a count, not a time: it calls the
same mutant the same way on any runner.

- **A Timeout whose reason is `Hit limit reached (n/m)` counts as caught.**

- **Every other Timeout is the clock's, and is never caught.** It fails the
  gate and is undetected in a full run. A tool's tests carry their own bounds
  below Stryker's (`testTimeout` in its `vitest.mutation.config.ts` under
  `timeoutMS`), so an asynchronous hang fails its test, a kill.

- The report counts the two apart in every table, so a Timeout given the wrong
  kind is visible.

- **A Timeout of the clock is a question until a rerun answers it.** Each
  shard reruns its own, alone, with every limit four times wider, and the
  rerun's result is the mutant's; a rerun that does not finish leaves the
  Timeout, which fails the gate. So the Timeout that is never caught is one
  the rerun met again, or one it could not finish.

- Stryker's clock is `timeoutFactor × netTime + timeoutMS`, and the overhead
  it measured, where `netTime` is the time of the tests that cover the mutant.
  A tool raises `timeoutMS` or `timeoutFactor` where a mutant that survives
  comes near it, and the configuration says, beside the number, the slowest
  test or mutant measured and the factor. The plan warns when the clock,
  without the overhead, allows the costliest mutant less than twice its own
  time.

In spec-core a test's bound cannot go under five seconds: the dry run
instruments every file of the scope at once, and a test past its bound there
stops Stryker before its first mutant. The bound there is 30 seconds and
`timeoutMS` 40; when a dry run meets the bound, both are raised.

## equivalent-has-its-comment

**An equivalent has its own comment and reason.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "a precise equivalence comment",
"the comments the plan reads", "the plan, run on a repository"; unchecked:
that a disable stands only over a mutant without a verdict; not so in
spec-guard, for most of its disables, nor over one line of spec-core

Each equivalent mutant is recorded beside its line, one at a time, with its
reason, in one of two forms:

- `// mutation-equivalent next-line <Mutator> \`<original>\` -> \`<replacement>\`: <reason>`.
  The mutant still runs. While it survives the report counts it Ignored with
  the reason; a test that kills it, or a Timeout of either kind, refutes the
  comment and fails the run. A stop on time alone is rerun first
  ([stops-on-time-are-rerun](#stops-on-time-are-rerun)). This form is
  preferred, as it cannot outlive the code it describes.

- `// Stryker disable next-line <Mutator>: <reason>`, naming one mutator, only
  for a mutant that cannot have a verdict. It leaves out every mutant of that
  mutator on its line, killed ones too, so the line is written to make no
  other. A disable with no reason, of several mutators, of `all`, or a
  `restore` fails the plan, as does a precise comment that names no mutant. A
  disable stands right above the line it is for, one to a line, not above a
  blank line or another comment. Stryker 10.1 would apply it across a blank
  line, and would apply two stacked above one line; the rule is the family's,
  so that a review reads each disable beside the one line it reaches. Two
  equivalent mutants of different mutators on one line take two precise
  comments, which stack.

- A comment is a directive where Stryker reads one, and the plan reads it with
  Stryker's own parts: every comment of a mutated file as the instrumenter's
  Babel parses it, tested with the expression Stryker's directive bookkeeper
  holds, read from the instrumenter's source. So a block comment, a directive
  split over two lines or one after code fails the plan as Stryker would
  honour it, and a JSDoc comment or prose, which Stryker reads as none,
  passes. A Stryker release whose source no longer holds that expression fails
  the plan on its own pull request.

- A precise comment over an operand names the operand's mutants: Stryker
  prints a replaced node's leading comments before its replacement, and the
  plan compares the replacement less the comments printed first.

## plan-holds-every-mutant

**The plan holds every mutant exactly once.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the configuration check", "the
listing", "the plan, run on a repository", "the shards", "the plan reporter",
"the workflow"; each tool's `tests/vendor.test.ts`, for the hashes; unchecked:
that two mutants of one key fail, and that the maintainer reads a change to
`.github/` as one to the gate

- The plan lists the mutants with Stryker's own instrumenter, over the files
  git tracks that the configuration's `mutate` takes as Stryker reads it (each
  pattern and file resolved to an absolute path, no file under a dot
  directory), and fails when that is no file, or when two mutants have one
  key. A pull request's are listed with the Stryker configuration of its merge
  base, so one that widens an exclusion loses planned mutants in its shards
  and fails the exactly-once check. Its comments are read with the parser
  plugins (`mutator.plugins`) of the head's, which Stryker runs with. The
  configuration may hold no exclusion at all (`excludedMutations`, `ignorers`,
  `ignoreStatic`), no incremental file and no `break`, and must use `perTest`
  coverage.

- The gate runs from the pull request's own checkout, so a pull request could
  weaken it by editing the configuration, a workflow or the vendored scripts.
  No repository has a CODEOWNERS file to hold those to a second reader: the
  merge base's configuration lists the mutants, each tool's vendor test holds
  every vendored script to its hash, and the maintainer reads a change to
  `.github/` or to `stryker.config.mjs` as one to the gate.

- A pull request's changed lines are read path by path: git names the changed
  paths whole (`--name-only -z`), and each path's own diff is read by its
  hunks' headers alone, each hunk's lines passed over by the count its header
  gives, so no line of a file is read as a header.

- Stryker then starts once over the scope. Its plan reporter writes Stryker's
  own plan, with each mutant's estimate if it survived (`netTime`: the
  covering tests' time in the dry run, every test's for a static mutant, plus
  the dry run's overhead for a static mutant's fresh worker), and stops the
  run before any mutant runs. With no mutant to plan it runs `--dryRunOnly`.

- The plan deals pieces (every mutant within one syntax node, or the own
  mutants of a node too large, since a `--mutate` range takes whole nodes) to
  shards by that estimate, the costliest first, each to the shard with the
  least so far. The count is the total over 4 mutants at once and 30 minutes a
  shard, at most 16; a larger plan runs longer shards and never drops a
  mutant. Before any shard runs it instruments each shard's share as the shard
  will and checks every mutant lies in exactly one.

## report-counts-each-once

**The report counts every planned mutant once.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the shards' tests merged", "the
report", "a stop on time alone"; not so in the four tools until their next
copy of the scripts, for the tests named for a mutant that was rerun, which
have the other run's numbers

- The report merges the shards and checks every planned mutant appears once,
  from its shard. It writes `summary.md` for the job's summary, `summary.json`
  for a machine (counts, both Timeout kinds, every unexplained mutant, every
  error and every worker's crash, refuted comments, the reasons it accepted,
  the baseline's new and gone), `survivors.txt`, and `merged.json`: one
  Stryker report, its tests merged by file, name, line and column, since two
  tests of one name are two tests (an `it.each` table's rows start where the
  table's call does), and each mutant's `killedBy` and `coveredBy` mapped to
  them.

- The score is reported, never a gate.

## full-run-weekly

**Every mutant weekly and before a release, against the baseline.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the baseline", "the report", "the
workflow", "this repository"; each tool's `tests/mutation-gate.test.ts`, "when
the gate runs"; unchecked: the run by hand before a tag

- Every mutant runs weekly, by schedule; before a tool's version is tagged, by
  hand, on main or on the branch of its release; and once more in the tool's
  release workflow, which the tag starts, before anything is packed. It never
  runs on a push to main. The crons are staggered an hour apart (spec-core
  Monday 02:00 UTC, brief 03:00, graph 04:00, guard 05:00, harness 06:00), so
  that two weekly runs do not share the jobs that the organization may run at
  once.

- A full run is set beside `mutation-baseline.json` at the root of the
  repository: the undetected mutants (unexplained, the clock's Timeouts, and
  the crashes that [worker-crash-allowlist](#worker-crash-allowlist) names)
  known when it was written, each keyed by file, mutator, original text and
  replacement, never by line, with the kind it was and a count. The
  replacement is as Stryker prints it less the comments it prints first, so a
  comment reworded over a line moves no key. The run writes
  `baseline.next.json`, the baseline it makes, and fails when any undetected
  mutant is new: the red scheduled run is the alarm, and it blocks no pull
  request. A mutant gone from the baseline (killed, or recorded by a comment)
  is listed, and the next baseline drops it.

- Before a tag, a full run shows nothing new: a new one is killed, recorded
  beside its line, or added to the baseline in a pull request first. The
  release workflow packs nothing while its own full run shows a new one.

- A change that leaves unchanged code unkilled (a test weakened, a guard made
  unreachable) is not the gate's to see. The weekly full runs and those of a
  release see it, against the baseline.

## worker-crash-allowlist

**Only Stryker's own reasons count as a crash.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "a worker that crashed", "the
comments the plan reads", "the report"; not so in the four tools until their
next copy of the scripts, in two cases: a mutant left `Pending` is counted and
fails no run, where the rule calls it an error (Stryker 10.1.1 writes none
into a finished report), and a crash is listed as `not held` where the
baseline named is missing or cannot be read

A vitest worker that the system kills, or that exits under a mutant, leaves
that mutant a RuntimeError with no verdict. Stryker restarts the worker and
runs the mutant again, and after a second death reports it so. Some mutants do
this on one run and are killed or time out on the next, and no comment can say
which.

- **Only Stryker's own reason counts**, an allowlist and not a class: a
  RuntimeError whose reason is, from its start, Stryker 10.1.1's retry message
  (`Test runner crashed. Tried twice to restart it without any luck. Last time
  the error message was: `) followed by one of three errors, each as Stryker's
  errorToString writes it:

  - `child process`: `Error: ` and a ChildProcessCrashedError's message
    (`Child process [pid N] exited unexpectedly with exit code C (S). `),
    where C is a number over 0 and S `without signal`, or C is `null` and S a
    signal's name, as a process killed for memory has code null and `SIGKILL`.
    The child's output after it is free text. Every crash the family's runs
    have met is this one: Stryker's child dies on vitest's unhandled `error`
    event of a worker that exited, with exit code 1, and vitest's own words
    are in that output.

  - `vitest worker`: `Error: Error: ` and vitest 5.1.2's message for a worker
    that exited under it
    (`Worker exited unexpectedly with exit code C during S state`, C over 0,
    or `with signal X`; then the test files it was running, if any), as
    Stryker writes a run that rejected with it: the child sends the error's
    text, and the parent raises it inside a StrykerError.

  - `out of memory`: `Error: Process ` and the end of that line, Stryker's
    OutOfMemoryError, which it raises in place of the `child process` one
    where the child's output says the heap ran out.

  A code of 0 is a process that ended normally and no crash, and neither is an
  exit with neither a code nor a signal. `WORKER_CRASH_REASONS` in
  `scripts/mutation/lib.mjs` holds the three patterns, written there because
  the report job installs no package; `workerCrash` names the one that holds a
  reason. The test makes each message as the installed Stryker and vitest make
  it, from their templates read out of their dist files, holds every pattern
  to them and to no other entry's, holds Stryker's version at 10.1.1 and
  vitest's at 5.1.2, and fails where a template is not where it reads it.

  Every other RuntimeError, "Test runner crashed" over any other error
  included, every CompileError and every mutant left Pending stay errors with
  no verdict.

- **The gate of a pull request holds none**: every error fails it, a worker's
  crash included.

- **A full run's baseline may hold one.** With `gate-baseline`, an allowlisted
  crash passes only where an entry of its key that is a `crash` or a `clock`
  holds it; one that no entry holds is new, and fails twice over, listed as
  new with kind `crash` and as an error with no verdict. A run that only
  records writes it into `baseline.next.json` as kind `crash`. The summary
  says `Worker crashes held by the baseline: N.`, lists each crash and the
  kind of entry that held it, and `summary.json` gives
  `crashes: [{ mutant, reason, held }]`, so a weekly run that is green only
  because the baseline held its crashes says so. Where no baseline was read,
  as on a pull request, each crash is listed as `no baseline read` and its
  `held` is `null`.

The instrumenter the directive reader reads, and the Stryker whose templates
make a crash's reason, are held to 10.1.1 by tests in spec-core, so an upgrade
fails there until both are read again.

## baseline-entries-by-kind

**A baseline entry has a kind and is matched by it.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "the baseline", "the baseline
matched kind by kind"

```json
{
 "schemaVersion": 2,
 "entries": [
  { "file": "src/a.ts", "mutator": "EqualityOperator", "original": "a < b", "replacement": "a <= b", "kind": "clock", "count": 1 }
 ]
}
```

- `kind` is `unexplained` (Survived or NoCoverage), `clock` (a Timeout of the
  clock) or `crash` (an allowlisted worker's crash). A key with mutants of two
  kinds has two entries, one a kind, each with its count; a file that gives
  one key and kind twice is refused. `original` and `replacement` are the
  source text and the replacement less the comments Stryker prints before it,
  each run of whitespace read as one space. An entry written with those
  comments, as one written before 2026-12-06 may be, is read less the block
  comments it starts with, and two entries that are then one key count
  together. One that starts with a line comment stays as written, since the
  file no longer shows where that comment ends: it is gone and its mutant new
  once, until the next baseline writes it again.

  The report writes the entries sorted by file, mutator, original, replacement
  and kind, indented by one space, with a newline at the end.

- A run's mutants of a key are matched to its entries by kind: unexplained and
  clock stand for each other, since a survivor that sometimes meets the clock
  is one mutant; crash and clock stand for each other; unexplained and crash
  never do, so a crash does not pass where a survivor was known, nor a
  survivor where a crash was. The unexplained take their own entries first,
  then the clock's; the crashes their own, then what is left of the clock's;
  the clock's Timeouts whatever is left. A clock entry is the only kind both
  others may take, so no matching holds more, which the test holds against
  every matching over every count to two of each kind. What is left of the run
  is new and what is left of the baseline gone, each with its kind.

- A `schemaVersion: 1` file, whose entries have no kind, still reads: each
  entry stands for an unexplained mutant or a clock Timeout, never a crash,
  since it may have been a survivor.

## one-copy-of-the-scripts

**The tools copy the scripts and pin the workflow to that commit.**

**Status:** active  
**Check:** `tests/vendor.test.ts`, "vendor, a script module"; each tool's
`tests/vendor.test.ts`, "the vendored mutation gate's scripts", and
`tests/mutation-gate.test.ts`, "when the gate runs"

- spec-core's `scripts/mutation/` holds the scripts: `plan.mjs`, `report.mjs`,
  `lib.mjs`, `plugins.mjs` (the shard ignorer and the plan reporter),
  `confirm.mjs` (a shard's rerun of its stops on time alone) and `stryker.mjs`
  (the tool's own configuration with the plugins and the run's `mutate` on
  top). They are copied into each tool as the script module `mutation`: `node
  scripts/vendor.mjs --into <tool> --modules mutation --dir
  scripts/vendor/spec-core`, with a `VENDOR.json` of its own, apart from the
  sources' copy.

- spec-core's `.github/workflows/mutation.yml` is the workflow each tool
  calls, by full commit, with its scope. A tool's test holds that commit to
  its copy's `VENDOR.json`, and its Dependabot leaves that pin to a re-vendor.

- Each tool keeps its own `stryker.config.mjs`, `vitest.mutation.config.ts`
  with the order of a mutant's test files, and
  `scripts/mutation-unmeasured.mjs`, which reads a full run's `merged.json`.
  So does spec-core.

- spec-core runs the gate on itself from its own tree: `ci.yml`'s `mutation`
  job and `mutation-full.yml` call `./.github/workflows/mutation.yml` with
  `scripts: scripts/mutation`, so a change to the gate runs under itself as
  the pull request has it.

A fix lands in spec-core, and reaches each tool by a re-vendor that moves its
workflow pin with it.

## stops-on-time-are-rerun

**A stop on time alone is rerun before it counts.**

**Status:** active  
**Check:** `tests/mutation-gate.test.ts`, "a stop on time alone"

- **What is rerun.** After a shard's first pass, `confirm.mjs pick` takes from
  its report every Timeout of the clock, and every kill on a test's or a
  hook's own limit (vitest's message, which the test holds to vitest 5.1.2's
  template) of a mutant a precise comment names. Other kills on a limit change
  no verdict and stay kills, counted apart and listed one by one; rerunning
  each at four times its bound would cost about an hour of a run of
  spec-harness.

- **How.** A second Stryker run in the same job, with the same share and
  ranges, so the same mutants are placed in the same code, and as its
  incremental file the first report less the mutants to rerun: Stryker reuses
  every other result and runs those. An ignorer could not narrow it, since
  Stryker places no mutant an ignorer ignores. `MUTATION_LIMIT_FACTOR` 4
  multiplies `timeoutMS` and `timeoutFactor` in `stryker.mjs` and each tool's
  test bounds in its `vitest.mutation.config.ts`; `--concurrency 1`, so no
  rerun shares the runner. The test runs Stryker 10.1.1's own incremental
  reader and differ over a trimmed file.

- **The verdict.** `confirm.mjs merge` takes the rerun's result for each,
  beside its first (`confirm` in the shard's report; the first report stays as
  `mutation.first.json`). A mutant the rerun left no result for, because the
  step met its 45 minutes, failed, or left it Pending, keeps its first result:
  a Timeout of the clock still fails the gate and stands in a full run. A kill
  on a limit four times wider is `confirmed-time`, a kill; a Timeout of the
  clock again stays a Timeout of the clock.

- **The report** counts the kills by evidence (assertion, test limit
  unconfirmed, rerun, confirmed-time) and, in a table of its own, how the
  reruns of the clock's Timeouts ended: the count overturned is what the
  runner's load cost, on every run. Of the kills on a limit, only one that a
  rerun confirmed refutes a precise comment.

- **Cost.** A shard with nothing to rerun pays nothing. One with a stop pays a
  second dry run and the reruns alone.
