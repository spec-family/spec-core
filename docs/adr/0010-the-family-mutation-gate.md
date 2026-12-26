---
status: accepted
date: 2026-12-06
---

# ADR-0010: The family mutation gate

## Context

Each of the five repositories ran its own mutation sweep with its own scripts: a sharded full
sweep on every push to main, an incremental sweep on pull requests that started from the file
main's last sweep published, and a `break` on the merged score. A score is a gate on the whole
tree, so a pull request that left new survivors passed while the total stayed above the line. They
piled up until a release: in round 29 spec-graph had 114 new ones and spec-guard 25, and four
sessions did nothing but kill them. The incremental file is also why every push to main swept the
whole tree, which for spec-harness was about 270 runner minutes a push.

The maintainer adopted the diff-gate model on 2026-12-05, the one unbound-logic/logic-spec runs
with the same Stryker, and which dev-method 1.6.0 made its optional `mutation-testing` module
(parts 1 to 5 there). This records how the family keeps it.

## Decision

### The pull request's gate

- Every pull request runs the mutants that span a line of mutated code it adds or changes,
  diffed from the merge base of its base branch and GitHub's merge commit, with `--no-renames`
  (a renamed file is all new lines) and `--text` (a `-diff` attribute hides nothing). A deletion
  marks the lines on both sides of it, the weaker of the module's two forms.
- It fails on an unexplained mutant (Survived or NoCoverage), on a Timeout of the clock, on a
  mutant that ended in an error (RuntimeError or CompileError: a vitest worker that crashed or a
  suite that did not load leaves its mutants so, and those that would have survived must not pass),
  on a refuted equivalence comment, on a planned mutant missing from the shards, reported twice or
  from the wrong shard, on a mutant no plan holds, and when the plan, Stryker's dry run or a shard
  fails.
- The baseline below plays no part: a pull request that touches a line with a known survivor
  kills it or records it.
- There is no `paths:` filter, so the check always reports. A pull request that changes no
  mutated line has no mutant and still starts Stryker once, so a Dependabot update of Stryker or
  vitest that leaves it unable to start fails its own pull request.
- It is required through each tool's `all green`, the one check every ruleset requires: a
  `mutation` job in `ci.yml` calls the workflow below on pull requests only. On a push to main
  the job is skipped, which `all green` passes; a push runs neither a diff nor the full set.

### Two kinds of Timeout

The tools run Stryker's vitest runner with `perTest` coverage, where logic-spec runs a command
runner with coverage off. Under vitest a mutant that loops in synchronous code cannot be stopped by
vitest's own test timeout, which only fires between ticks. Stryker stops it with its hit counter:
a mutant whose code ran more than a hundred times as often as the dry run ran it is ended, and
reported as a Timeout with the reason `Hit limit reached (n/m)`. That is a count, not a time: it
calls the same mutant the same way on any runner, and it is the vitest equivalent of logic-spec's
per-file kill.

- **A Timeout whose reason is `Hit limit reached (n/m)` counts as caught.**
- **Every other Timeout is the clock's, and is never caught.** It fails the gate and is undetected
  in a full run. A tool's tests carry their own bounds below Stryker's (`testTimeout` in its
  `vitest.mutation.config.ts` under `timeoutMS`), so an asynchronous hang fails its test, a kill.
- The report counts the two apart in every table, so a Timeout given the wrong kind is visible.
- **A Timeout of the clock is a question until a rerun answers it** (2026-12-12, below). Each
  shard reruns its own, alone, with every limit four times wider, and the rerun's result is the
  mutant's; a rerun that does not finish leaves the Timeout, which fails as above. So "every other
  Timeout" in this section is one the rerun met again, or one it could not finish.
- Stryker's clock is `timeoutFactor × netTime + timeoutMS`, and the overhead it measured, where `netTime` is the time of the
  tests that cover the mutant. A tool raises `timeoutMS` or `timeoutFactor` where a mutant that
  survives comes near it, and the configuration says, beside the number, the slowest test or
  mutant measured and the factor. The plan warns when the clock, without the overhead, allows the
  costliest mutant less than twice its own time.

### Equivalent mutants

Each is recorded beside its line, one at a time, with its reason, in one of two forms:

- `// mutation-equivalent next-line <Mutator> \`<original>\` -> \`<replacement>\`: <reason>`. The
  mutant still runs. While it survives the report counts it Ignored with the reason; a test that
  kills it, or a Timeout of either kind, refutes the comment and fails the run. Preferred, as it
  cannot outlive the code it describes.
- `// Stryker disable next-line <Mutator>: <reason>`, naming one mutator, only for a mutant that
  cannot run. A disable with no reason, of several mutators, of `all`, or a `restore` fails the
  plan, as does a precise comment that names no mutant. A disable stands right above the line it
  is for, one to a line, not above a blank line or another comment. Stryker 10.1 would apply it
  across a blank line, and would apply two stacked above one line; the rule is the family's, so
  that a review reads each disable beside the one line it reaches. Two equivalent mutants of
  different mutators on one line take two precise comments, which stack.
- A comment is a directive where Stryker reads one, and the plan reads it with Stryker's own
  parts: every comment of a mutated file as the instrumenter's Babel parses it, tested with the
  expression Stryker's directive bookkeeper holds, read from the instrumenter's source. So a
  block comment, a directive split over two lines or one after code fails the plan as Stryker
  would honour it, and a JSDoc comment or prose, which Stryker reads as none, passes. A Stryker
  release whose source no longer holds that expression fails the plan on its own pull request.
- A precise comment over an operand names the operand's mutants: Stryker prints a replaced
  node's leading comments before its replacement, and the plan compares the replacement less the
  comments printed first.

### The plan, the shards and the report

- The plan lists the mutants with Stryker's own instrumenter, over the files git tracks that the
  configuration's `mutate` takes as Stryker reads it (each pattern and file resolved to an
  absolute path, no file under a dot directory), and fails when that is no file, or when two
  mutants have one key. A pull request's are listed with
  the Stryker configuration of its merge base, so one that widens an exclusion loses planned
  mutants in its shards and fails the exactly-once check. Its comments are read with the parser
  plugins (`mutator.plugins`) of the head's, which Stryker runs with. The configuration may hold no
  exclusion at all (`excludedMutations`, `ignorers`, `ignoreStatic`), no incremental file and no
  `break`, and must use `perTest` coverage.
- The gate runs from the pull request's own checkout, so a pull request could weaken it by
  editing the configuration, a workflow or the vendored scripts. No repository has a CODEOWNERS
  file to hold those to a second reader: the merge base's configuration lists the mutants, each
  tool's vendor test holds every vendored script to its hash, and the maintainer reads a change
  to `.github/` or to `stryker.config.mjs` as one to the gate.
- A pull request's changed lines are read path by path: git names the changed paths whole
  (`--name-only -z`), and each path's own diff is read by its hunks' headers alone, each hunk's
  lines passed over by the count its header gives, so no line of a file is read as a header.
- Stryker then starts once over the scope. Its plan reporter writes Stryker's own plan, with each
  mutant's estimate if it survived (`netTime`: the covering tests' time in the dry run, every
  test's for a static mutant, plus the dry run's overhead for a static mutant's fresh worker), and
  stops the run before any mutant runs. With no mutant to plan it runs `--dryRunOnly`.
- The plan deals pieces (every mutant within one syntax node, or the own mutants of a node too
  large, since a `--mutate` range takes whole nodes) to shards by that estimate, the costliest
  first, each to the shard with the least so far. The count is the total over 4 mutants at once
  and 30 minutes a shard, at most 16; a larger plan runs longer shards and never drops a mutant.
  Before any shard runs it instruments each shard's share as the shard will and checks every
  mutant lies in exactly one.
- The report merges the shards and checks every planned mutant appears once, from its shard. It
  writes `summary.md` for the job's summary, `summary.json` for a machine (counts, both Timeout
  kinds, every unexplained mutant, every error and every worker's crash, refuted comments, the
  reasons it accepted, the baseline's new and gone), `survivors.txt`, and `merged.json`: one Stryker report, its tests merged by file,
  name, line and column, since two tests of one name are two tests (an `it.each` table's rows
  start where the table's call does), and each mutant's `killedBy` and `coveredBy` mapped to them.
- The score is reported, never a gate.

### Full runs and the baseline

- Every mutant runs weekly, by schedule, and before each tag, from the release workflow; never on
  a push to main and never on a tag's push. The crons are staggered an hour apart (spec-core Monday
  02:00 UTC, brief 03:00, graph 04:00, guard 05:00, harness 06:00), so two full runs do not share
  the organization's 60 concurrent jobs.
- A full run is set beside `mutation-baseline.json` at the tool's root: the undetected mutants
  (unexplained, the clock's Timeouts, and the workers' crashes below) known when it was written,
  each keyed by file, mutator, original text and replacement as Stryker prints it less the
  comments it prints first, so a comment reworded over a line moves no key, never by line, with
  the kind it was
  and a count. The run writes `baseline.next.json`, the baseline it makes, and fails when any
  undetected mutant is new: the red scheduled run is the alarm, and it blocks no pull request. A
  mutant gone from the baseline (killed, or recorded by a comment) is listed, and the next
  baseline drops it.
- Before a release the release workflow's full run must show nothing new; a new one is killed,
  recorded beside its line, or added to the baseline in a pull request before the tag.

*Amended 2026-12-26*: a release has a second full run, made on the tag. Each
tool's release workflow starts when its version's tag is pushed, runs every
mutant of the tagged commit, and packs nothing while one is new. Each tool
decided so on 2026-12-06, in its own ADR on releases. The full run before the
tag stays, by hand, on main or on the release's branch, so that a new one is
found before there is a tag.

### A worker's crash in a full run

A vitest worker that the system kills, or that exits under a mutant, leaves that mutant a
RuntimeError with no verdict. Stryker restarts the worker and runs the mutant again, and after a
second death reports it so. Some mutants do this on one run and are killed or time out on the
next, and no comment can say which.

- **Only Stryker's own reason counts**, an allowlist and not a class: a RuntimeError whose reason
  is, from its start, Stryker 10.1.1's retry message (`Test runner crashed. Tried twice to restart
  it without any luck. Last time the error message was: `) followed by one of three errors, each
  as Stryker's errorToString writes it:
  - `child process`: `Error: ` and a ChildProcessCrashedError's message (`Child process [pid N]
    exited unexpectedly with exit code C (S). `), where C is a number over 0 and S `without
    signal`, or C is `null` and S a signal's name, as a process killed for memory has code null
    and `SIGKILL`. The child's output after it is free text. Every crash the family's runs have
    met is this one: Stryker's child dies on vitest's unhandled `error` event of a worker that
    exited, with exit code 1, and vitest's own words are in that output.
  - `vitest worker`: `Error: Error: ` and vitest 5.1.2's message for a worker that exited under
    it (`Worker exited unexpectedly with exit code C during S state`, C over 0, or `with signal
    X`; then the test files it was running, if any), as Stryker writes a run that rejected with
    it: the child sends the error's text, and the parent raises it inside a StrykerError.
  - `out of memory`: `Error: Process ` and the end of that line, Stryker's OutOfMemoryError, which
    it raises in place of the first where the child's output says the heap ran out.

  A code of 0 is a process that ended normally and no crash, and neither is an exit with neither a
  code nor a signal. `WORKER_CRASH_REASONS` in `scripts/mutation/lib.mjs` holds the three
  patterns, written there because the report job installs no package; `workerCrash` names the one
  that holds a reason. The test makes each message as the installed Stryker and vitest make it,
  from their templates read out of their dist files, holds every pattern to them and to no other
  entry's, holds Stryker's version at 10.1.1 and vitest's at 5.1.2, and fails where a template is
  not where it reads it. (vitest was 5.1.0 when this was written; its templates were read again
  under 5.1.2 on 2026-12-19, with the pin, in spec-core#95.) Every other RuntimeError, "Test
  runner crashed" over any other error included, every CompileError and every mutant left Pending stay errors with no verdict.
- **The pull request's gate is unchanged**: every error fails it, a worker's crash included.
- **A full run's baseline may hold one.** With `gate-baseline`, an allowlisted crash passes only
  where an entry of its key that is a `crash` or a `clock` holds it; one that no entry holds is
  new, and fails twice over, listed as new with kind `crash` and as an error with no verdict. A
  run that only records writes it into `baseline.next.json` as kind `crash`. The summary says
  `Worker crashes held by the baseline: N.`, lists each crash and the kind of entry that held it,
  and `summary.json` gives `crashes: [{ mutant, reason, held }]`, so a weekly run that is green
  only because the baseline held its crashes says so. Where no baseline was read, as on a pull
  request, each crash is listed as `no baseline read` and its `held` is `null`.

### The baseline file

```json
{
 "schemaVersion": 2,
 "entries": [
  { "file": "src/a.ts", "mutator": "EqualityOperator", "original": "a < b", "replacement": "a <= b", "kind": "clock", "count": 1 }
 ]
}
```

- `kind` is `unexplained` (Survived or NoCoverage), `clock` (a Timeout of the clock) or `crash`
  (an allowlisted worker's crash). A key with mutants of two kinds has two entries, one a kind,
  each with its count; a file that gives one key and kind twice is refused. `original` and
  `replacement` are the source text and the replacement less the comments Stryker prints before
  it, each run of whitespace read as one space. An entry written with those comments, as one
  written before 2026-12-06 may be, is read less the block comments it starts with, and two
  entries that are then one key count together. One that starts with a line comment stays as
  written, since the file no longer shows where that comment ends: it is gone and its mutant new
  once, until the next baseline writes it again. No tool's baseline held one on 2026-12-06.
  The report writes the entries sorted by file, mutator, original, replacement and kind, indented
  by one space, with a newline at the end.
- A run's mutants of a key are matched to its entries by kind: unexplained and clock stand for
  each other, as they did before kinds were kept, since a survivor that sometimes meets the clock
  is one mutant; crash and clock stand for each other; unexplained and crash never do, so a crash
  does not pass where a survivor was known, nor a survivor where a crash was. The unexplained take
  their own entries first, then the clock's; the crashes their own, then what is left of the
  clock's; the clock's Timeouts whatever is left. A clock entry is the only kind both others may
  take, so no matching holds more, which the test holds against every matching over every count
  to two of each kind. What is left of the run is new and what is left of the baseline gone, each
  with its kind.
- A `schemaVersion: 1` file, whose entries have no kind, still reads: each entry stands for an
  unexplained mutant or a clock Timeout, never a crash, since it may have been a survivor. A
  tool's baseline keeps working after a re-vendor, and gets kinds the next time a full run's
  `baseline.next.json` is committed.

### Packaging

- `scripts/mutation/` here holds the scripts: `plan.mjs`, `report.mjs`, `lib.mjs`, `plugins.mjs`
  (the shard ignorer and the plan reporter), `confirm.mjs` (a shard's rerun of its stops on time
  alone) and `stryker.mjs` (the tool's own configuration with
  the plugins and the run's `mutate` on top). They are copied into each tool as the script module
  `mutation`: `node scripts/vendor.mjs --into <tool> --modules mutation --dir
  scripts/vendor/spec-core`, with a `VENDOR.json` of its own, apart from the sources' copy.
- `.github/workflows/mutation.yml` here is the workflow each tool calls, by full commit, with its
  scope. A tool's test holds that commit to its copy's `VENDOR.json`, and its Dependabot leaves
  that pin to a re-vendor.
- Each tool keeps its own `stryker.config.mjs`, `vitest.mutation.config.ts` with the order of a
  mutant's test files, and `scripts/mutation-unmeasured.mjs`, which reads a full run's
  `merged.json`. So does spec-core.
- spec-core runs the gate on itself from its own tree: `ci.yml`'s `mutation` job and
  `mutation-full.yml` call `./.github/workflows/mutation.yml` with `scripts: scripts/mutation`,
  so a change to the gate runs under itself as the pull request has it.
- Removed from every tool as it moves, and from spec-core: the core sweeps, `stryker.shard.config.mjs`,
  `scripts/mutation-shards.mjs`, `mutation-compare.mjs`, `mutation-timeline.mjs` and their tests,
  the incremental cache, the sweeps on a push to main or a tag, and every `thresholds.break`.

## Consequences

- A survivor fails the pull request that made it. Nothing piles up for a release, and the
  maintainer's survivor-diff check before a release should read zero.
- A pull request costs in proportion to what it changes: the plan and Stryker's start, a few
  minutes, and the shards its mutants need. Main's pushes cost nothing in mutation.
- A change that leaves unchanged code unkilled (a test weakened, a guard made unreachable) is not
  the gate's to see. The weekly and pre-tag full runs see it, against the baseline.
- The scripts are one copy. A fix lands here, and reaches each tool by a re-vendor that moves its
  workflow pin with it.
- Each tool's mutation ADR keeps its history and points here from a dated entry.

## Record

### 2026-12-06: the gate's first form

Ported from logic-spec's `scripts/mutation/` at main 198f4e6 and its `mutation.yml` and
`mutation-gate.yml`. What differs, and why: costs from Stryker's own plan rather than one timed
run of the suite, since under `perTest` each mutant runs only its own tests; dealing by cost
rather than count; the two kinds of Timeout above; the listing from the merge base's
configuration, since a tool's `mutate` holds exclusions of whole files; the merged tests keyed by
place, the fix spec-graph found on 2026-12-05 that its and spec-guard's merge both needed; the
baseline, which logic-spec, with every survivor recorded, does not keep.

The review of spec-core#89 changed four things before it merged. The changed lines were read
from one diff of every file, where an added line that began `++ ` read as a new file's header
and a path with a space kept git's tab: both left mutants out of the plan and the report alike,
and the gate passed. They are read path by path now. The listing matched `mutate` relative and
with dot files, where Stryker matches absolute paths without them, so `./src/**` listed nothing
and passed; it matches as Stryker does, and refuses a listing of nothing. A mutant that ended in
an error passed in silence; it fails either gate. And this record said Stryker leaves out the
first of two stacked disables, which the review's run of the 10.1.1 instrumenter refuted: the
one-to-a-line rule stays, for review.

Its verification found that the directive check, a pattern over lines, passed a block comment
whose `/*` ended one line and whose `Stryker disable all */` began the next: Stryker honours it,
and every mutant below it was left out. No second pattern was written. The check reads the
comments as Stryker does, with its parser and its expression, so no spelling reaches Stryker
unread.

### 2026-12-06: a worker's crash against the baseline, and baseline schemaVersion 2

The first full runs of the tools' branches met mutants whose vitest worker died under them on one
run and were killed or timed out on the next. Each failed the run as an error with no verdict, and
each got a one-mutator disable, which leaves the mutant out of every run, killed or not, and says
nothing when the crash stops. The maintainer chose on 2026-12-06 to let a full run's baseline hold
such a crash instead, with four conditions: only Stryker's own reason for a worker's death counts,
pinned in a test to the version the directive reader is pinned to; a crash stands only for an
entry that is a clock Timeout or a crash, never for a survivor, nor a survivor for it; the summary
counts the crashes it held on a line of their own; and the pull request's gate is unchanged. The
sections above are that decision. spec-guard's crash disables stay until a later pull request of
its own, with its baseline recorded with kinds, keeps or removes each with a reason.

A kind is what the second condition needs, and an entry had none, so the baseline file went to
schemaVersion 2. A schemaVersion 1 file still reads, its entries never holding a crash: an entry
might have been a survivor, and a migration that guessed each one's kind from one run would guess
for every entry that run did not meet. The review asked for one change to the pattern as first
written, `exit code (?:\d+|null)` and a signal name that may hold digits: a process the system
kills for memory exits with code null and `SIGKILL`. Reading the pattern from Stryker's files when
the report runs was set aside, since the report job installs no package; the test reads them
instead.

The same change settled four points the verification of spec-core#89 left. The instrumenter the
directive reader reads, and the Stryker whose templates make a crash's reason, are held to 10.1.1
by a test, so an upgrade fails until both are checked again. The reader's JavaScript branch takes
the configuration's `mutator.plugins` in place of its own list of parser plugins, as Stryker's
JavaScript parser does. And the test of directive spellings now says, for each, what Stryker's
instrumenter leaves out: a restore, a block comment on one line and a directive after code, which
the plan refuses, are each honoured by Stryker, and the rule's own spelling leaves out the next
line's mutants of its one mutator and nothing else.

The review of spec-core#94 changed four things. The allowlist held the child process's message
alone, and two entries joined it: vitest's message for a worker that exited under it, and
Stryker's for a child whose heap ran out. Each crash the family's runs had recorded, spec-guard's
two and spec-core's of round 27, read in full, is the first: Stryker's child died with exit code 1
on vitest's unhandled `error` event, vitest's words in its output. vitest 5.1.0's pool reports a
worker's exit inside a run as an error outside a test run rather than rejecting with it, so no run
has met the second entry; the test holds vitest's version, so a release that changes either
message is read again. A code of 0, a normal end, no longer counts as a crash. A baseline's key
leaves out the comments Stryker prints before a replacement on both sides, a run's mutants and a
file's entries, so a tool's entries still hold their mutants after its re-vendor. And the
directive check reads the head's parser plugins, which Stryker runs with, where it read the merge
base's.

### 2026-12-06: spec-core on its own gate

spec-core swept every mutant on every pull request and every push to main, in six shards whose
merged score met a `break` of 94.5 (ADR-0007). It now runs the gate on itself, as the tools do,
from its own tree (Packaging above):

- A pull request runs the mutants of the lines it changes, and a push to main runs none. Every
  mutant runs weekly, Monday 02:00 UTC as the crons above have it, and by hand
  (`mutation-full.yml`), against `mutation-baseline.json`. The baseline starts as an empty
  schemaVersion 2 file, as each tool's did: the first full run fails on each undetected mutant
  and writes the first record as its `baseline.next.json`, which a pull request then records.
  GitHub dispatches a workflow only once main has it, so that run comes after the merge.
- The count of what stands under an `as` reads the full run's `merged.json`, in a job after it,
  where it read the sweep's merged report.
- Gone with the sweep: the shards and their configuration, the merge and its gate, the timeline
  that balanced the shards, their tests and the `break`. The order of a mutant's test files stays,
  and its tests moved to `tests/mutation-order.test.ts`.
- The clock. The sweep gave a mutant five seconds of `timeoutMS`, and the mutation suite bounded
  a test at a minute, over the clock. Under the gate a Timeout of the clock fails, and
  `src/jsonrpc` holds promises a mutant can leave unsettled, whose test then waits: a test's bound
  under the clock makes that a kill. The bound cannot go under five seconds, since the dry run
  instruments every file of the scope at once, where the whole suite took 69 to 90 seconds
  (ADR-0007), and a test past its bound there stops Stryker before its first mutant. The bound is
  30 seconds and `timeoutMS` 40, spec-graph's pair; a dry run that meets the bound says to raise
  both. A mutant that loops past the hit counter now waits 40 seconds where it waited 5, and a
  survivor a slower runner timed out finishes.
- `links.ts` had one disable of two mutators, both equivalent. It has two precise comments now,
  one a mutant, which the change to the plan's comparison above lets name their mutants. The one
  disable left in `src/`, `scan.ts`'s of one mutator, passes the plan.

### 2026-12-12: a stop on time alone is rerun before it counts

Every full run of spec-harness ended five to eight mutants on Stryker's clock, three or four of
them new against the baseline and a different few each run, though each was killed within a
second when replayed alone, and the order of the test files was not the cause (spec-harness#209).
The release sweep of 0.27.0 failed on them twice (runs 47789548501 and 47806496390). Those
runs also had 65 to 84 kills each on the mutation suite's own 15 s bound, which Stryker's vitest
runner reports as Killed with vitest's message `Test timed out in 15000ms.`: a failed test,
whatever failed it. dev-method 1.8.0 calls both a stop on time alone: unconfirmed until a rerun in
the same instrumented code with every limit wider confirms it, never refuting a record before
that, and killed once confirmed. The maintainer took that rule on 2026-12-12, and not a lower
concurrency (three mutants at once on the runner's four cores), which might make fewer such stops
but could never make none.

- **What is rerun.** After a shard's first pass, `confirm.mjs pick` takes from its report every
  Timeout of the clock, and every kill on a test's or a hook's own limit (vitest's message, which
  the test holds to vitest 5.1.2's template) of a mutant a precise comment names. Other kills on a
  limit change no verdict and stay kills, counted apart and listed one by one; rerunning each at
  four times its bound would cost about an hour of a harness run.
- **How.** A second Stryker run in the same job, with the same share and ranges, so the same
  mutants are placed in the same code, and as its incremental file the first report less the
  mutants to rerun: Stryker reuses every other result and runs those. An ignorer could not narrow
  it, since Stryker places no mutant an ignorer ignores. `MUTATION_LIMIT_FACTOR` 4 multiplies
  `timeoutMS` and `timeoutFactor` in `stryker.mjs` and each tool's test bounds in its
  `vitest.mutation.config.ts`; `--concurrency 1`, so no rerun shares the runner. The test runs
  Stryker 10.1.1's own incremental reader and differ over a trimmed file.
- **The verdict.** `confirm.mjs merge` takes the rerun's result for each, beside its first
  (`confirm` in the shard's report; the first report stays as `mutation.first.json`). A mutant
  the rerun left no result for, because the step met its 45 minutes, failed, or left it Pending,
  keeps its first result: a Timeout of the clock still fails the gate and stands in a full run. A
  kill on a limit four times wider is `confirmed-time`, a kill; a Timeout of the clock again is
  one, as dev-method keeps the tool's own Timeout.
- **The report** counts the kills by evidence (assertion, test limit unconfirmed, rerun,
  confirmed-time) and, in a table of its own, how the reruns of the clock's Timeouts ended: the
  count overturned is what the runner's load cost, on every run, in place of a paired run at
  three mutants at once. A precise comment is refuted by a confirmed stop only.
- **Cost.** A shard with nothing to rerun pays nothing. One with a stop pays a second dry run and
  the reruns alone: about half of harness's sixteen shards, five to ten minutes each.
- **Baselines.** Clock entries whose mutants the reruns now kill show as gone. The first full run
  of each tool under this rule commits its `baseline.next.json` where that only removes entries.
- **Not yet.** Limits relative to each test file's own dry-run time, which dev-method 1.8.0
  recommends and 2.0 requires; the fixed bounds stay until a design of its own.
