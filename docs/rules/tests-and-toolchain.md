# Tests and toolchain

What holds today, one rule under each name.

## checked-against-something-else

**Every module is checked against something it did not write.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "says of every module what it is
checked against", for the table; the tests that the table names,
`tests/pattern/differential.test.ts` and the `differential` tests in
`tests/markdown/`; unchecked: whether what a row names is enough

- A defect here is a defect in every tool that copies the module. The answer
  is the strictest verification in the family: an oracle, brute force, and
  differential tests against the code each module replaced.

`tests/pattern/differential.test.ts` runs each tool's matcher, copied verbatim
from its main branch into `tests/pattern/reference/`, beside the dialect that
replaces it, over 400 patterns - generated, and the awkward ones written by
hand - against every path of a small alphabet up to three segments. Every
answer that differs must fall into a named category, or the test fails and
prints it. Every difference falls into a category the test names, and nothing
else differs.

The characterisation tests in `tests/markdown/` run every old scanner beside
the new one and name each difference as a fix or as a dialect, so no
difference arrives unexplained.

Every module is checked against at least one thing it did not write:

| Module | Checked against |
| --- | --- |
| `pattern` glob | An oracle that reads generated syntax trees by the definition, recursively, and never shares a parser with the engine (`tests/pattern/oracle.test.ts`); five dialect readings over every path of up to three segments. |
| `pattern` witness | Brute-force enumeration: a witness must satisfy its claim, nothing shorter may, and `none` must leave nothing satisfying, over every path to length six. |
| `pattern` regex | `RegExp`, over a written corpus and a generated one (moved from spec-graph). |
| `markdown` | Every scanner it replaces, run side by side, each difference named in a test as a fix or a dialect; invariants over a generated corpus. |
| `jsonrpc` | The protocol revisions it serves, message by message. |
| `color` | The decision each tool made before, run side by side over every combination of the variables it reads (`tests/color.test.ts`). |
| `report` | Each tool's own writer, cut to what it builds from a finding, given the same findings (`tests/report.test.ts`). |
| `text` | The loop over characters that its table of line starts replaced, over every text of up to seven characters of `a`, LF and CR (`tests/text.test.ts`). |
| `path` | Node's own `path.posix`: normalising, over every text of up to seven characters of `a`, `b`, `.` and `/`; the other functions, over every path of up to five (`tests/path.test.ts`). |
| `records` | Names, against an automaton that reads one character at a time (`tests/records/names.test.ts`); stems and titles, against the reader of spec-graph 0.29.0 (`tests/records/stem.test.ts`); cited names, against a slow scanner that has the rules one by one (`tests/records/scan.test.ts`). |

## thresholds-are-measurements

**Coverage floors are measurements, never lowered to let a change pass.**

**Status:** active  
**Check:** the `coverage` job of each repository, which fails under a floor;
`tests/mutation-gate.test.ts` in each, for the run of a pull request and the
weekly one; unchecked: that no floor is lowered to let a change pass, which
whoever reviews a change to `vitest.config.ts` looks at; not so in spec-graph
and spec-harness, whose floors have not moved since the first weeks

**Thresholds are measurements, never targets.** A floor is set a little under
what was measured; it moves up with the measurement and never down to let a
change pass.

A pull request fails on its own undetected mutant, and the weekly run on one
its baseline does not hold.

## negative-case-tested

**A heuristic has a test for what it must not fire on.**

**Status:** active  
**Check:** unchecked: whoever reviews a heuristic, a check that goes by how a
text looks, looks for the test

**A test for every heuristic's negative case.** A rule that fires has a test
for the input where it must not.

## cost-is-a-ratio

**A cost test states a ratio, not milliseconds.**

**Status:** active  
**Check:** unchecked: whoever reviews a test that reads a clock looks for the
second size; `tests/timing.ts` is the helper; not so in spec-graph and
spec-harness, where some tests hold one size to a fixed number of seconds

**A test of cost states a ratio, not a number of milliseconds.**

A slow or busy machine slows every run, and can push one past any fixed bound.
So a test of cost times the same work at two sizes - a document scanned once
at sixteen times its size and sixteen times over at its size, a name matched
and one four times as long - over runs of about the same length, taken in
turn, and allows twice what linear work takes and a fixed allowance for noise;
four times for ordinary documents, which hold none of the shapes the hostile
ones are built from. Such a test holds only what changes cost alone, a memo or
a mark that a state was visited; a mutant that changes an answer is held by a
test of the answer. The two bounds of two seconds on the regular-expression
matcher stay: every mutant that fails them changes an answer those tests
assert first, and the work they bound takes microseconds.

**The allowance for noise may be a way of reading, not a number.**

A test of cost may hold twice what linear work takes with no fixed allowance
where it reads past a stall instead: one uncounted stretch at each size first,
the fastest of at least twenty stretches of a few milliseconds at each, and
one more reading of a ratio over the bound before it fails.

A test that keeps a fixed allowance states it beside the bound.

## recommended-versions

**The recommended version, not the newest; a package's major by hand.**

**Status:** active  
**Check:** unchecked: whoever reviews a pull request of Dependabot, or takes a
major by hand, reads the registry; `.github/dependabot.yml` has the waits

The family chooses the current recommended production version, which for a
major released a few weeks ago is deliberately not the highest number on the
registry. A library whose files are compiled by four other projects must also
compile under all four of their configurations.

Dependabot waits thirty days for a major (`semver-major-days`), and applies
the wait to each version, not to the line.

So the first proposal of a major is its `.0.0`, the release of that line with
the fewest fixes, and while patches keep coming the proposal stays a month
behind them. The cooldown keeps out a release withdrawn in its first days,
which is what it is for; it does not choose a patched one. A major is
therefore taken by hand, at a version read from the registry: the newest patch
that has had the week this family asks of a patch, on a line that has had its
month. This is so for npm packages. For a GitHub action Dependabot knows no
majors, and each new version waits a week. The family's own packages wait for
nothing in spec-harness.

## strictest-compiler-options

**The strictest union of the tools' compiler options.**

**Status:** active  
**Check:** `npm run lint` here, and in each tool, which compiles its copy
under the tool's own options; unchecked: that no tool has a stricter option,
which whoever changes a `tsconfig.json` compares

The compiler options are the strictest union of the tools' own: `strict`,
`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`,
`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`,
`isolatedModules`, NodeNext. A file that compiles here compiles in every tool.

## actions-pinned-to-commits

**Actions are pinned to commits, the tag beside each.**

**Status:** active  
**Check:** `tests/action-pins.test.ts`, for the workflows here and those the
guides show; `tests/mutation-gate.test.ts` in each tool, for the commit of
`mutation.yml`; unchecked: that the tag beside a commit is that commit's, and
the other actions of the four tools

GitHub Actions are pinned to commits, with the tag beside each, as the
siblings pin them. Where a tool runs `mutation.yml` of this repository there
is no tag: its comment names `scripts/vendor/spec-core/VENDOR.json`, which has
the same commit.

## runner-images-named

**Every job names its image; none is `-latest`.**

**Status:** active  
**Check:** `tests/runner-images.test.ts` here and in each tool;
`tests/ci-legs.test.ts`, "the matrix's legs", for the images of the matrix
here; unchecked: which images the matrix of a tool lists

Every job names the image it runs on.

`windows-2025` names a release of Windows, as `ubuntu-24.04` names one of
Ubuntu. The Visual Studio on it may change, as it did in June 2026, and
nothing in the family is built with one.

- Every `runs-on`, and every entry of a matrix's `os`, is `ubuntu-24.04`,
  `ubuntu-26.04`, `windows-2025` or `macos-26`. None is a `-latest`, not even
  `windows-latest`: GitHub moves such a label to another release of the
  system.

- The suite's matrix in the four tools runs both Ubuntu images; this
  repository's runs one. Their suites run programs the image supplies - git,
  ssh-keygen, and bash and coreutils under the release's own script, which
  `tests/npm.test.ts` runs on Linux - and a user's job may say
  `ubuntu-latest`, as spec-guard's examples do. Those stay: the label there is
  the user's to choose, and the matrix has the image it gives.

- This repository's suite runs little that the image supplies, git and in one
  test bash, so its matrix names `ubuntu-24.04` alone.

- Windows and macOS are named at what their `-latest` gave, and no leg is
  added on either.

- Coverage, the mutation runs and every job of a release are on
  `ubuntu-24.04`. Each threshold and clock was measured on that image: the
  coverage floors, the baseline, `timeoutMS`; and every release that CI made
  was packed and staged on it. A gate on another image is another measurement,
  made on purpose and by the steps in `docs/todo.md`.

- `tests/runner-images.test.ts` in each repository fails a `-latest` label
  anywhere a workflow reads one, a label that is not one of the four, and a
  job outside the matrix that is not on `ubuntu-24.04`. In spec-graph it also
  holds the step that runs on one leg to a leg the matrix lists.

## image-moves-on-purpose

**An image moves in a pull request of its own, after its announcement.**

**Status:** active  
**Check:** `tests/runner-images.test.ts` in each repository, which fails an
image that its list `IMAGES` does not have; unchecked: that somebody reads the
announcements, which `reread-toolchain-versions` in `docs/todo.md` asks for
once a quarter

**What a name holds still.** A label like `ubuntu-24.04` names a release of
the operating system, not a build of the image. GitHub rebuilds each image
about weekly and rolls the build out over days: on 2026-10-07 `ubuntu-24.04`
was build 20260927.320.1 in one job and 20261004.327.1 in another of the same
hour. What comes with the release stays - the kernel, bash, coreutils,
OpenSSH, what apt installs - and what the image adds on top, git and the
cached Node versions among them, moves under the name.

**Moving an image.** Nothing proposes one: Dependabot reads `uses:` and not
`runs-on`. The prompt is an announcement in actions/runner-images: a `-latest`
that is about to move, or an image's retirement.

A leg of the suite's matrix, added or retired:

1. Read the announcement, and the image's README for what the suites run: git,
   bash, coreutils, OpenSSH and the Node versions it caches.

2. One pull request in each repository changes the matrix, and `IMAGES` in
   `tests/runner-images.test.ts` with it. Where a test names the legs it
   changes too: `tests/ci-legs.test.ts` here, `release-ci.test.ts` in
   spec-guard. The proof is the suite on the image, on Node 22, 24 and 26: a
   manual run of `ci.yml` on the branch, since a pull request's own run leaves
   legs out ([pull-request-legs](#pull-request-legs)).

3. A failure there is the finding. A small fix in the tool or the test goes in
   that pull request; anything else keeps the leg out, and becomes an open
   item in `docs/todo.md`.

A leg leaves the matrix when no gate runs on its image and no `-latest` gives
it.

## pull-request-legs

**Four legs on a pull request, every leg on main.**

**Status:** active  
**Check:** `tests/ci-legs.test.ts`, "the matrix's legs"; `release-ci.test.ts`
in spec-guard, for the legs there; unchecked: what the `exclude` leaves out in
spec-brief, spec-graph and spec-harness

Runners are few, and a pull request that waits for them holds up the next. A
failure that only main's legs would have caught has not been seen: the legs
fail together or on one operating system, and the oldest Node on each
operating system catches that.

A push to main and a manual run have every leg. A tool's release runs none of
its own: it goes on only when the run of its commit on main has passed. The
matrix names every image and every Node, and a pull request's legs are an
`exclude` chosen by the event.

A break on Node 24 alone, or on `ubuntu-26.04` alone, is found on main rather
than on the pull request, and a version is still staged only after every leg
has passed. A leg moves into or out of the matrix by
[image-moves-on-purpose](#image-moves-on-purpose); which legs a pull request
runs is this rule's to change.

A leg that gets no runner fails the required check with a failure that says
nothing of the code, and blocks the merge. So macOS left the pull requests on
2026-11-13, after several runs had got no `macos-26` runner, and came back on
2026-12-24, after 184 runs on main of which none failed for want of one.

A pull request runs four legs, here of nine and in the tools of twelve: Node
22 and 26 on `ubuntu-24.04`, and Node 22 on Windows and on macOS.

If GitHub is short of macOS runners again, the leg goes again: the `exclude`
in each `ci.yml` then names `macos-26` without a Node version.

## all-green-is-required

**One required check needs every other job.**

**Status:** active  
**Check:** `tests/ci-legs.test.ts`, "`all green`", which holds the jobs of
spec-core's `ci.yml` line for line; in each tool
`tests/mutation-gate.test.ts`, which names the jobs it needs; unchecked: here
the commit an action is pinned to, what npm and its scripts do in a job, and a
change that skips every job that runs this test; in the four tools a new job,
that a job is skipped only on purpose and none has `continue-on-error`,
`always()`, what the steps of each job run, and what the step of `all green`
accepts; the ruleset on main

One more job, `all green`, needs every other job in `ci.yml` and fails unless
each passed or was skipped on purpose. A main ruleset that requires checks
requires that one: a required check for each leg would name legs a pull
request does not run, and wait on them forever.

## oldest-runtime-typed

**The tools run on Node 22 and later, and the types are Node 22's.**

**Status:** active  
**Check:** `tests/ci-legs.test.ts`, "the oldest Node the packages admit";
unchecked: the same in the four tools

The tools run on Node 22 and later (`engines`: `>=22`); CI runs 22, 24 and 26.

`@types/node` stays at `^22`: types for the lowest runtime supported.
