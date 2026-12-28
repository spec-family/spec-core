# Changelog

All notable changes to this library. It is not published; each tool that
copies a module names the spec-core commit in its own changelog.

## Unreleased

### Changed

- **The report of a mutation run says what its rules say, in three
  places.** A mutant that was rerun names the tests that killed and cover it
  (`killedBy`, `coveredBy`) as the shard's report lists them, where it had
  the rerun's own numbers, which stood for other tests. A mutant left
  `Pending` is an error with no verdict, listed in `errors`, and fails the
  gate and a full run with `gate-baseline` as every error does; it was
  counted and failed no run, and Stryker 10.1.1 writes none into a finished
  report. A worker's crash is listed as `no baseline read`, and its `held` is
  `null`, where the baseline named is missing or cannot be read, not as
  `not held` and `false`. No flag, exit code or name of a field changes.
  Development only: no module a tool ships changes. Upgrading: re-vendor
  `mutation` and move the workflow pin with it.

- **`records`: an `id` that repeats a file's name changes nothing unless
  the name took a foreign number**
  ([the record](docs/records/2026-12-13-one-grammar-for-record-names.md),
  changed 2026-12-13). A number is foreign only when its prefix names no
  family the family directories name (ADR, RFC, KEP, PROPOSAL, DESIGN, PRD,
  SPEC), in any directory, so Docusaurus's
  `docs/architecture/adr-0001-use-postgres.md` with
  `id: adr-0001-use-postgres` stays a numbered ADR, where 0.2.0 named it.
  `slugReadAsNumber(path, title, declaredId)` is the one answer for the
  escape and for spec-graph's `slug-read-as-number`: the foreign number a
  whole-slug stem takes from itself, or else from its title, and whether
  its stem declared as its `id` takes it back. `numberOfTitle` is spec-graph
  0.29.0's reading of an H1's number, moved here, with a whole-slug title
  read as no number. `recordNameOfFile` takes its escape from
  `slugReadAsNumber`. The vector gains a `slugNumber` column, ten rows from
  the review of spec-graph#206 and the cases decided on it, and
  spec-graph's `declared-id` aspect. A
  spec-guard `{slug}` family that copies this refuses
  `docs/records/adr-0007.md` with `id: adr-0007`, which 0.2.0 named, so it
  can turn a run red: version 0.3.0 ([ADR-0009, amended 2026-12-13](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md)).
  Upgrading: re-vendor `records`; call `isForeignNumber(prefix)`, which takes
  no path now, and read the escape and the rule from `slugReadAsNumber`,
  with the H1 the tool reads a number from.

### Added

- **`records`: one grammar for record names, one reading of a stem, and a
  citation scanner** ([ADR-0005, amended 2026-12-13](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md);
  [the record](docs/records/2026-12-13-one-grammar-for-record-names.md)).
  A slug is two words or more of `a-z` and `0-9`, a letter first, at most
  100 characters; a dated name is a real day, a hyphen and one word or more.
  `whyNotARecordName` decides both and gives the first rule a text breaks,
  the reason a tool reports for a malformed name.
  `readStem` reads a stem with a date's shape as a date, never a number,
  and otherwise as spec-graph 0.29.0 read it; `recordNameOfFile` answers
  whether a file is a named record, with the `id` escape for a whole slug
  read as a foreign number; `scanNameCitations` finds
  `[[name]]` under a template `makeNameTemplate` accepted, and reports an
  attempted name that is none with its reason. The family directories move
  here from spec-graph. `src/records/vector.ts` is the conformance vector
  every tool's suite runs over; a tool's exception names the row and the
  comparison it excuses, and no other. A tool that copies the module reads a dated
  file as no number where it read one before, which can turn a run red:
  its release notes say so. Version 0.2.0 ([ADR-0009, amended 2026-12-13](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md)).

- **The mutation gate reruns a stop on time alone before it counts**
  ([ADR-0010, amended 2026-12-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0010-the-family-mutation-gate.md#2026-12-12-a-stop-on-time-alone-is-rerun-before-it-counts); dev-method 1.8.0). Each shard reruns its
  Timeouts of the clock, and its kills on a test's own time limit of a
  mutant a precise comment names, alone, in the same instrumented code, with
  every limit four times wider (`scripts/mutation/confirm.mjs`). The rerun's
  result is the mutant's; one that does not finish leaves the first. A kill
  on a test's limit that no rerun confirmed counts as killed, is listed, and
  refutes no comment. The report counts kills by evidence, and how many
  clock Timeouts the reruns overturned. Each tool's
  `vitest.mutation.config.ts` multiplies its test bounds by
  `MUTATION_LIMIT_FACTOR`. Development only: no module a tool ships
  changes. Upgrading: re-vendor `mutation`, move the workflow pin, and
  multiply the test bounds by `limitFactor(process.env)` from the vendored
  `lib.mjs`.

- **`globsApart` in `pattern`, and `globWitness` asks it first.** Two globs
  are proved to share no path from the patterns alone: for every pair of
  their brace alternatives, the directories each lies under are apart, or
  the literal start and end of the last name cannot both hold. `globWitness`
  answers `none` before any search when two globs of `include` are apart, so
  spec-brief's matrix, spec-graph and spec-guard skip the search for such
  pairs. A pair the search left undecided at its budget may now answer
  `none`; no other answer changes. Never true for a glob that ignores case.
  spec-brief's own `apart` (its `scope.ts`) moves here ([ADR-0003, amended
  2026-12-06](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).

- **`createClientRequester` in `jsonrpc`: a server can send its client a
  request**, such as `roots/list`, and wait for the answer. It reads every
  incoming message first (`observe`), taking the answers to its own requests,
  whose ids are strings under a prefix the tool chooses, and noting the
  capabilities the client declares in `initialize` or a request's `_meta`
  (`declares`). `request` resolves to the result, or `null` for an error, a
  result that is no object, a write that fails, or no answer within
  `limitMs`; it never rejects. The timer is the caller's ([ADR-0002, amended
  2026-12-06](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0002-pure-and-total.md)). spec-harness's own `rootsClient` is the same thing for
  `roots/list`; spec-guard's MCP server can now read the client's roots.
  Nothing a server already did changes.

- **[ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md): a status section is read as a history, and a value as it is
  written.** A later entry that retires a document wins, a list alone is
  read to its end, a list marker and struck text that open a value are not
  part of it, and a preamble table written across holds the status under its
  key. spec-graph reads these since 0.26.0 and the list history since #182;
  spec-guard from round 30 (#138). The unknown word in a list's last entry
  and the template are recorded as deliberate differences. No module
  changes.

- **[ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md): `roots`, the family's key for the folders where module names
  start**: a list of repository-relative folders, tried in order; a glob,
  `.`, `..`, a backslash, an absolute path, a repeat or a missing folder is
  exit `2`. spec-guard reads it from round 30 for Lean; spec-graph's
  `orientation.roots` stays a narrower key of its own.

- **[ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md): `deferred` and `postponed` keep their open items.** spec-graph's
  `orphaned-obligation` skips them; they stay retired in every other rule.

- **The family mutation gate ([ADR-0010](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0010-the-family-mutation-gate.md)): the script module `mutation` and
  the workflow `.github/workflows/mutation.yml` the tools call.** A pull
  request fails on an unexplained mutant or a Timeout of the clock on the
  lines it changes; a Timeout of Stryker's hit counter counts as caught. The
  full run moves to a weekly schedule and the release, against a baseline.
  `scripts/vendor.mjs` copies a script module with `--dir`. Development only:
  no module a tool ships changes. Upgrading: nothing to do until a tool moves.

- **[ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md): a `Status:` label may open a bullet list item** (MADR 2's
  `* Status: accepted`): marker `-`, `*` or `+`, at most three spaces before
  it, not ordered or nested. A contract change for spec-graph and spec-guard,
  which read it from round 30; no module changes.

- **`githubAnchor` on every heading, and `githubSlug` in `markdown`: the
  anchor GitHub gives a heading**, beside `slug` and `anchor`, which stay
  spec-graph's and keep its item ids where they are. GitHub keeps `_`
  (`#snake_case_name`, `#why-remove-restricted_std`), drops a tab and a
  no-break space, and slugs the text as rendered: a link's text without its
  address, nothing of an image, a tag's content without the tag, a
  character reference decoded, and emphasis made of `_` without its
  underscores (`__init__` is `init`, `snake_case` keeps them). `null` where
  that depends on more than the heading: a named character reference
  outside the ISO 8859-1 names and a few others, and a full reference link
  `[text][label]`. Measured against GitHub's Markdown API on 2026-11-12, 183
  headings and 136 lines of inline Markdown, all alike but those `null`s
  and a bare URL GitHub links by itself ([ADR-0004, amended 2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
  Nothing a tool reads changes until it reads the field; spec-graph is to
  resolve an anchor against it beside the two it reads.

- **`color`: whether a report draws colour, and its marks in ASCII**, from
  what the caller read of the process and what its command line asked:
  `useColor` and `useAscii`, as [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) writes the rules. spec-brief,
  spec-graph and spec-guard each wrote the colour decision, and on their
  mains of 2026-11-12 the three answered alike for every one of 5,400
  combinations of the variables, a terminal and an option, which
  `tests/color.test.ts` holds them to ([ADR-0001, amended 2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0001-one-core-copied-by-hash.md)).

- **`report`: what a tool writes for a forge**: `githubCommand`,
  `escapeData` and `escapeProperty` for GitHub's workflow commands, with
  the end of a range and the columns where given; `gitlabIssues`,
  `gitlabSeverity` and `fingerprintKeys` for GitLab Code Quality, with the
  hash the caller gives and either of the two ways the tools write the key;
  `sarifLog` for SARIF 2.1.0, with columns, related places, fingerprints,
  properties, a rule's `helpUri`, `%SRCROOT%` and notes where given; and
  `findingText`, the message with its hint. `tests/report.test.ts` holds
  each tool's writer of 2026-11-12 against what the module builds from the
  same findings ([ADR-0001, amended 2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0001-one-core-copied-by-hash.md)).

- **`tests/text-guard.test.ts`: spec-guard's own line table and mask
  against `text`'s**, which every tool counts by: a lone `\r` ends a line
  in `text` and not in spec-guard, which also opens an empty line after a
  final `\n` and blanks a `\r` in a mask. Nothing in `text` changes; the
  test is what spec-guard reads before it moves ([ADR-0001, amended
  2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0001-one-core-copied-by-hash.md)).

- **`findClaims` in `markdown`: the list items that open with a label of a
  vocabulary the caller names**, `` - `Implemented`: ``, each with its label,
  every label its own text writes, and the item, whose range holds what is
  written under it. For spec-guard, which holds a claim to its evidence, and
  spec-graph, which holds a checklist or a ledger to the claims it cites
  ([ADR-0004, amended 2026-11-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)). Nothing that reads the scan changes.

- **`findCommitReferences` in `markdown`: the commits a document names**,
  `commit "Refuse a refund over its capture"` or `commit 1a2b3c4`, each with
  its kind, its subject or hash and its offsets. Marked, never guessed: the
  word, then a quoted subject or a hash of 7 to 40 digits on its line, and
  never in code, a comment or front matter. For spec-graph, which holds a
  register row and a checklist item to the commits they name ([ADR-0004,
  amended 2026-11-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)). Nothing that reads the scan changes.

- **`bindToItems`, `findItemIds` and `findRegisterRows` in `markdown`: what
  a comment annotates, the name a `@spec-item` gives an item, and a
  register's rows by key and status**, as spec-graph read them, for
  spec-brief, which names the claims a round raises and the rows it waits on
  by them, and for spec-graph, which reads through them next ([ADR-0004,
  amended 2026-11-08](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)). Nothing that reads the scan changes.

### Changed

- **The Windows legs ask for `windows-2025`, and a pull request runs a macOS
  leg again.** GitHub is retiring `windows-2025-vs2026`, and no run on the
  five repositories' mains since 2026-11-14 failed for want of a macOS runner
  ([ADR-0008, amended 2026-12-24](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md)).

- **`measure-scan.yml` measures a change to the Markdown scanner on its
  branch.** Dispatched by hand with `ref` set to the branch, it builds the
  branch and another commit (`baseline`, main unless named), compares every
  scan of a corpus whole, and times each build over it, the two taken in
  turn (`scripts/bench-scan.mjs`). The corpus is the Markdown of the
  dependencies, of `docs/`, and of the four tools. It reads with read-only
  permissions and never runs on a schedule. Development only: no module a
  tool ships changes.

- **The line recognisers' and the table search's loops end under every
  mutant.** In `markdown/`, an index a function hands back is taken with
  `| 0` where a loop reads it (`opening`, `atxLevel`, and the line
  index's offsets in the scan), so a function emptied to `undefined` reads
  as 0 rather than as `NaN`, which `charCodeAt` reads as 0 for ever. The
  setext underline reads its mark as a char code; `leadIndex` and
  `isSpaceOrTab` are bounded, and the link reader's walks over spaces stop
  at the paragraph's end; the table search checks before each turn that it
  moved on. Clock entries leave `mutation-baseline.json` ([ADR-0007,
  amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)). Development only: the same scans are made.

- **The inline reader's loops end under every mutant.** In
  `markdown/inline.ts`, the inline link's tail takes `skipSpaces`' index
  with `| 0`, so an emptied `skipSpaces` reads as 0 rather than as `NaN`,
  which `charCodeAt` reads as 0 for ever. The heading-slug test of
  `linear.test.ts` takes half its size under instrumentation only. Clock
  entries leave `mutation-baseline.json` ([ADR-0007, amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)).
  Development only: the same scans are made.

- **The glob matcher's loops end under every mutant.** In
  `pattern/automaton.ts`, the closure over the automaton's empty moves pops
  its stack in the loop's header, so neither its test nor its body made
  empty keeps it going, and a match takes the subject a code point at a time
  through the string's iterator, which reads a surrogate pair as one point
  and a lone surrogate as a point of its own, as `codePointAt` with a step
  over a pair's second half did. In `pattern/glob.ts`, the brace
  expansion's loop checks before each turn that it moved on, as the link
  walk's does. Four entries of the clock leave `mutation-baseline.json`
  ([ADR-0007, amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)). Development only: every glob matches the
  same paths.

- **`measure-scan.yml` measures the glob matcher too.** Beside the scan,
  `scripts/bench-scan.mjs` matches a fixed set of globs, in each dialect and
  case-sensitively and not, against every path of the corpus and a few
  paths off the Basic Multilingual Plane, lone surrogates among them,
  compares each answer with the other build's, and times the matching.
  Development only.

- **The line table's loops end under every mutant.** In `text/lines.ts`,
  `locate` finds an offset's line by reading the line's index bit by bit,
  the powers of two from the largest the table holds down to 1, halved by
  `>>>=`, where three mutants of `while (high - low > 1)` never ended.
  `lineStarts` goes on while `Math.max(lf, cr) >= 0`, one comparison,
  where a mutant of `lf !== -1 || cr !== -1` pushed a start at 0 for ever.
  Four entries of the clock leave `mutation-baseline.json` ([ADR-0007,
  amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)). Development only: the same lines and positions are
  found.

- **The link walk ends under every mutant.** The walk over a paragraph's
  links in `markdown/links.ts` checks at each turn that it moved on, and
  fails with an internal error where it did not, which no correct walk
  does. The check is the loop's condition, so a mutant that empties the
  walk's body, steps back, or reads a link's end as `undefined` fails at
  once where it ran out the mutation run's clock, and leaves
  `mutation-baseline.json` ([ADR-0007, amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)). Development
  only: the same links are found.

- **The scanner's loops end under every mutant.** In `markdown/scan.ts`,
  the front matter's line records and the body's shapes are made by length,
  not by a counter whose mutants ran past the last line or never reached it.
  The search for a code span's closing run fails with an internal error
  where a run would read as none, which no correct run is. The test of
  comments that never close is a quarter of its size under instrumentation,
  where a scan that searched to the end from each one ran out the mutation
  run's clock. Each of those mutants, a crash among them, is now a fast kill
  or an equivalent recorded beside its line, and leaves
  `mutation-baseline.json` ([ADR-0007, amended 2026-12-07](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-12-07-the-scanners-loops-bounded)). Development only:
  the same scan comes out.

- **spec-core runs the family's mutation gate on itself.** A pull request
  runs the mutants of the lines it changes, through `mutation.yml` and
  `scripts/mutation/` as the pull request has them, and fails on one
  undetected and unexplained; every mutant runs weekly, Monday 02:00 UTC,
  and by hand, against `mutation-baseline.json`, which starts empty. The
  sweep of every mutant on every pull request and push to main, its six
  shards, their merge, the timeline that balanced them and the `break`
  of 94.5 are gone; the score is reported, never a gate. Stryker's clock
  gives a mutant 40 seconds where it gave 5, and the mutation suite bounds
  a test at 30 seconds under it, where it allowed a minute, so a promise a
  mutant leaves unsettled is a kill. `links.ts` records its two equivalent
  mutants with one precise comment each, where one disable left out both;
  it behaves as before, and a tool's copy reads as changed until its next
  re-vendor. A precise comment over an operand now names the operand's
  mutants, whose replacement Stryker prints after the operand's own
  comments; a re-vendor of `mutation` brings that ([ADR-0007](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md) and [ADR-0010,
  amended 2026-12-06](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0010-the-family-mutation-gate.md)). Development only: no module a tool ships behaves
  differently.

- **The mutation gate's full run may hold a worker's crash, and its
  baseline records each entry's kind (schemaVersion 2).** A mutant whose
  test runner died under it twice, in one of the three ways Stryker 10.1.1
  writes it (a child process that exited with a code over 0 or by a
  signal, vitest 5.1.0's worker exit, or a heap out of memory), passes a
  full run where the baseline has a `crash` or `clock` entry of its key,
  and is recorded as kind `crash`; one that no such entry holds is new and
  fails. A crash never stands for a survivor's entry, nor a survivor for a
  crash's. Every other error still fails, an exit with code 0 among them,
  and the pull request's gate fails every error as before. The summary says
  how many crashes the baseline held and lists each; a pull request's
  lists them as read against no baseline. A baseline of schemaVersion 1
  still reads, its entries never holding a crash; the next
  `baseline.next.json` a tool commits has kinds. A replacement is keyed
  less the comments Stryker prints before it, in a run and in a baseline
  file alike, so an entry written with them still holds its mutant. The
  directive check reads a JavaScript file with the head configuration's
  `mutator.plugins`, as Stryker does. A re-vendor of `mutation` brings all
  of it ([ADR-0010, amended 2026-12-06](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0010-the-family-mutation-gate.md)). Development only: no module a tool
  ships changes.

- **`lineStarts` in `text` finds line ends with `indexOf`**, the engine's
  own scan, instead of a loop over every UTF-16 unit, which took two to
  three times as long on a large file. spec-guard's whole-engine bench was
  22% slower on the loop than on its own `indexOf` table, and is within 4%
  on this one. The table is the same for every text: an exhaustive test
  holds it to the loop it replaces over every text of up to seven
  characters of `a`, LF and CR.

- **A pull request runs no macOS leg**: GitHub could not supply a
  `macos-26` runner several times on 2026-11-12, and a leg it cannot start
  fails `all green`, which main's ruleset requires. macOS runs on main and in
  releases ([ADR-0008, amended 2026-11-13](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md#amended-2026-11-13-a-pull-request-runs-no-macos-leg)).

- **A pull request runs four legs of the suite's matrix, not nine**: Node
  22 and 26 on `ubuntu-24.04`, and Node 22 on Windows and macOS. A push to
  main, a manual run and a release still run every leg. With several pull
  requests open across the family, the runner queue, not the tests, set the
  pace. One job, `all green`, needs every other, so that a main ruleset can
  require a single check ([ADR-0008, amended 2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md)).

- **A worker of the mutation sweep that Stryker starts after a timeout
  begins with the order's record the others left, as on vitest 4.** The
  record of each test file's last verdict was kept in each worker's memory,
  so a worker started in place of one that timed out began with none, where
  vitest 4's began with the cache file every worker rewrote. Static mutants
  run last, mostly on such workers, and ran 23,734 to 29,259 tests before
  their kills in main's sweeps, against 11,731 to 17,936 on vitest 4. The
  workers of one sweep now share the record through a file in Stryker's
  sandbox, read once when a worker starts and written whole after each run;
  the sweep of the change read 17,621 with the score and the survivors
  unchanged ([ADR-0007](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md) and [ADR-0008, amended 2026-11-12](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md)). No module
  changes, and no file's hash.
  Upgrading: nothing for a tool's user. Each tool takes it in a pull request
  of its own, with a full sweep.

- **`scripts/vendor.mjs --check` names a module the tool has not copied
  that one it copied may import, and a module spec-core no longer has**, and
  after any difference it names the command that copies the tool's modules
  again: `to copy again, in spec-core: node scripts/vendor.mjs --into <tool>
  --modules <its modules>`, with `--dir` when it was given one. A module
  that gained a dependency in `modules.json` reached for a module the tool
  never had, and `--check` passed it. A directory with no `VENDOR.json` is
  refused with exit 2, where `--check` said the copy matched. Every line it
  printed before is printed as it was, and it exits 1 for a difference as
  before. `tests/vendor.test.ts` runs the script on tools made in a
  temporary directory; it had no test. A scheduled job is to run it against
  each tool once the four have copied round 29's modules.

- **The mutation sweep again runs first the test file that failed when the
  worker last ran it, as it did on vitest 4.** Vitest 5's cache, which the
  order in `vitest.mutation.config.ts` read, keeps a failure from a run
  narrowed by a test name pattern, or stopped at its first failure, until a
  run of the whole file passes, and shares it between Stryker's workers, so
  a file that killed one mutant ran first for every mutant after it. Main's
  sweeps on vitest 5 had a killed mutant run 10.46 to 11.18 tests before its
  kill, where those on vitest 4 had 6.89 to 7.91, and
  `src/markdown/scan.ts` 213 `i <= frontLines`, killed by its sixth test on
  vitest 4, timed out or stopped its worker. The order keeps its own record
  of each file's verdict now, by a reporter, `lastRun`, in the same file:
  the sweep of it read 9.58, and the mutants that are not static 4.91, as on
  vitest 4, with `scan.ts` 213 killed by its sixth test again; a second
  sweep read 10.03. The times stay the cache's: a record of each run's time
  as well, as vitest 4 kept them, read 9.60 ([ADR-0007](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md) and [ADR-0008, amended
  2026-11-09](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md#amended-2026-11-09-the-orders-record-carried-with-vitest-5)). No module changes, and no file's hash.
  Upgrading: nothing for a tool's user. A tool takes the record with its
  move to vitest 5, in each configuration file that copies `QuickestFirst`.

- **`links.ts` and `scan.ts` in `markdown` and `lines.ts` in `text` change
  in their text and not in what they answer.** The lines whose mutants a
  sweep told apart only by its clock are written again, or marked for the
  sweep to leave out where every way of writing them makes an equivalent
  mutant ([ADR-0007, amended 2026-11-08](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md#2026-11-08-what-a-clock-decided-written-out-or-marked)), and the header of `links.ts` says
  what a paragraph's end is where the text has no final line ending. Each
  of the three files has a new hash: a tool copies them at its next change,
  and its vendor test, which holds the copy it has, does not break.
  Upgrading: nothing to change.

- **The family lives in the spec-family organization, and its packages are
  `@spec-family/<name>`.** The five repositories moved on 2026-10-26 from
  DescentVTT to spec-family under the names they had, and the tools are
  published as `@spec-family/<name>`, their versions continuing: spec-brief
  0.12.0, spec-graph 0.21.0, spec-guard 0.30.0 and spec-harness 0.22.0 are
  the first under the new names. The `@descent-vtt` packages are
  deprecated, and no release under the new scope looks for one. The
  README, the guides and every link here name the new organization and
  scope; [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) records the move, and [ADR-0009](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md)'s user outside the family
  is outside spec-family.
  Upgrading: for each tool a project has,
  `npm uninstall @descent-vtt/<name>` and
  `npm install --save-dev @spec-family/<name>`; then `@spec-family/` in
  place of `@descent-vtt/` in every command, CI job and MCP configuration
  copied from the guides.

### Security

- **Every command in the guides gives `npx` the package's full name.** The
  adopting guide and the tutorial gave it a tool's command name alone: behind
  `--no-install` in the CI jobs, and with nothing in front in the quick start
  and in each of the tutorial's commands. Without the `@descent-vtt` scope
  those names are not the family's on npm: `spec-harness` is another
  publisher's package, and `spec-brief`, `spec-graph`, `spec-guard` and
  `spec-core` belonged to nobody on 2026-10-07. In a tree without the
  install - a fresh clone, a linked worktree before `npm ci`, a CI job
  without the install step - `npx` given the bare name fetches that package
  and runs it, unasked when no terminal is attached. `--no-install` stops
  the download, and still runs a copy an earlier fetch left in npm's cache
  and reports the other publisher's package as the one missing (npm 10.9.9,
  11.20.0 and 12.2.0, measured with a made-up name). The guides now write
  `npx --no-install @descent-vtt/<name>`, which runs the project's install
  or stops with an error that names this package, and
  [Names](docs/adopting.md#names) says why. [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) makes it the family's
  rule, and `tests/names.test.ts` holds every document, workflow, script and
  source file here to it.
  Upgrading: in a job or a script copied from the guide, write
  `@descent-vtt/` in front of the tool's name. If a bare name was ever run
  through `npx` on a machine, in a tree where the tool was not installed,
  empty npm's cache of fetched commands there: the `_npx` directory below
  the path `npm config get cache` prints.

### Documentation

- **What is decided here has a name, and the rules in `docs/rules/` are in
  force.** A comment that cited a decision by its number cites the rule that
  covers it, as `[[rule-name]]`, in every module but `path` and `records`, and
  in the scripts of `mutation`; a number that was a tool's own has the
  address of that decision at a commit. In this file each number links to the
  decision as it was. [`docs/reconciliation.md`](https://github.com/spec-family/spec-core/blob/15d6e8d2a5920c3f271f294b757a4b71e6f7b15d/docs/reconciliation.md) says where each section of the
  numbered documents went. Comments only: nothing reads differently, and no
  flag, exit code or name changes. Upgrading: the hash of each file with such
  a comment changes, and that of `scan.ts` in `records`, where a sample is
  said in words. The names are this repository's, so a tool that runs
  `spec-guard cites` with a family of names of its own leaves the copies out
  of it (`src/vendor`, `scripts/vendor`).
- The working agreements move from `CLAUDE.md` to `AGENTS.md`, as the four
  tools moved theirs: `CLAUDE.md` is the single line `@AGENTS.md`.
- `records`: the vector's `file-name-id` aspect says what spec-brief's id
  is compared with: this module's grammar (`isSlug` of the id against
  `isSlug` of the stem, and the two where both are slugs), not `readStem`
  or `recordNameOfFile`. A comment only; nothing reads differently.
- [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) writes the family's JSON envelope: `tool`, `toolVersion`,
  `schemaVersion`, `command`, `ok`, `summary` with `errors`, `warnings` and
  `notes`, and `findings`, each with `rule`, `severity`, `message`, `hint`
  and its place. During the freeze each tool adds the fields it lacks beside
  the ones it has - spec-graph and spec-guard `tool`, `toolVersion` and
  `schemaVersion`, spec-brief and spec-harness `toolVersion`, spec-guard
  `rule`, `severity` and `hint` on each failed result - and round 30 renames
  spec-graph's `version` and `diagnostics`, spec-guard's `formatVersion`
  and `errors`, and spec-brief's and spec-harness's `version`. The severity
  words are `error`, `warning` and `note`, every tool reads `warn` and
  `info` as two of them, and the text format is `human`, with `pretty`
  taken for it. The lifecycle table gains `deferred`, not in force in every
  tool, as the maintainer decided on 2026-11-12: spec-graph reads it as
  retired, as it does, and spec-guard stops executing a deferred document's
  directives from its first release in round 30, with an `Upgrading:` line.
  A file over 20 MiB is named and not read, in every tool that reads files
  by pattern: spec-guard's limit, which spec-graph raises its 4 MiB to. The
  paragraph on GitLab fingerprints no longer names as open the two defects
  spec-brief 0.3.0 and spec-guard 0.17.0 fixed.
- [ADR-0009](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md) and the overview say the freeze began with round 28's batch,
  spec-brief 0.14.0, spec-graph 0.25.0, spec-guard 0.34.0 and spec-harness
  0.25.0, where "the first release after round 27" also read as the patches
  between the rounds.
- The tutorial replays against round 28's releases, spec-brief 0.14.0,
  spec-graph 0.25.0, spec-guard 0.34.0 and spec-harness 0.25.0: `doctor`
  names them, and `spec-guard claims` hints `symbol="public void ..."`, the
  test prefix the project configured, where 0.33.0 hinted `fn test_...`.
  Its CI block runs `spec-harness audit --if-round`, which on `main` says
  there is no round and passes, and the README's diagram names every CI
  check. Step 2 says to run the commands in Git Bash on Windows.
- The adopting guide has a section for Spec Kit and OpenSpec - the layouts
  spec-graph reads, `ignoreStatus` for Spec Kit's `**Status**: Draft`, the
  extension that writes both tools' configuration and the CI job - and one
  for where else the tools run: spec-family/action, the Spec Kit extension,
  the two MCP servers and the Claude Code plugin. Its GitHub job names its
  image, `ubuntu-24.04`. Its notes on releases older than round 28's give
  way to one line naming those releases.
- The concepts gain finding, severity, hint and exit codes, with the split
  between `warning` and spec-graph's `warn`, `note` and its `info`;
  `ignoreStatus`; identifier family, which is not the spec family; citation,
  with spec-guard's ghost and stale citations; and spec-graph's selectors
  and project rules, the third way to extend the family. *Dispositions* says
  what the word means in spec-brief and in spec-graph, and that the rule id
  `stale-premise` names two checks.
- The overview says what sets the family apart, read against its neighbours
  on 2026-11-12: a rule stated in a sentence and held only while its
  document is accepted; one round's scope held at the write, the commit and
  CI; a protection lifted only by a signed ruling; and claims, ticks and
  figures in any Markdown held to evidence. No runtime dependencies, no
  account and npm's provenance are no longer among them, since Specgate has
  all three. Its neighbours gain Specgate, the closest of them, with its
  test-first guard for Claude Code and OpenCode; TestGuard, whose
  claim-driven mutation testing asks more of a test than `spec-guard prove`;
  and AWS's AI-DLC, whose deterministic sensors can hold a stage's gate.
  Each statement is linked to where it was read, with the date.
- The adopting guide's CI jobs run `spec-harness audit --if-round`, from
  spec-harness 0.25.0, after `premises`, in GitHub's annotations and
  GitLab's Code Quality: the round's report as a whole on a branch that
  names a brief, and one line and exit `0` on any other and on a round's
  last pull request, whose branch archived its brief, where `audit` alone
  exits `2`. Each job fetches the base with its history for it,
  `fetch-depth: 0` on GitHub and `GIT_DEPTH: 0` on GitLab, so `doctor` is
  one more step in the GitHub job rather than a second checkout.
- The overview's *Measured* section no longer copies each repository's
  mutation score, mutants, commit and run from one day's sweeps, which every
  release left behind. It links, for each repository, to where the score is
  kept - a tool's README, spec-core's [ADR-0007](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md) record - and to the runs of
  its sweep on main, and says which pushes run it: every push, except
  spec-harness's full sweep, which runs where a push changes what only it
  reads and each Monday. `tests/overview.test.ts` fails a percentage, a
  count, a run, a commit or a release written there again.
- [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) adds `ignoreStatus` to where a status is read: spec-guard and
  spec-graph each take the key, `true` for every document or an array of
  `path`-dialect globs for some, and read a document it names as one that
  declares no status. Both refuse a pattern that starts with `!`, and `.`,
  in the key, which the two had read two ways each. It is for a format that writes a status nobody
  maintains, as Spec Kit writes `**Status**: Draft` into every specification
  and never changes it, which spec-guard read as a draft whose directives do
  not run and whose `Implemented` requirements have no evidence. Left out,
  every status is read as before.
- The overview links `unknown-commit` in its row for orientation documents
  to spec-graph's page on commits, which names the rule, where it linked the
  page on orientation documents, which does not.
- The overview no longer ties spec-guard to ADRs. It holds code to the
  rules any Markdown states - a specification, an ADR, a README, an agent's
  instructions - and the table of documents, the table of problems and the
  paragraph on installing one tool say so, as do the adopting guide's first
  table and the glossary's assertion.
- **An overview of the family, `docs/overview.md`, for a reader who has
  never met it**: the problem first, one sentence for the family, the eight
  kinds of document the tools keep true with the tool and the rule for each,
  which problem each tool answers, the neighbours (Spec Kit, OpenSpec,
  Archgate, Mneme, adrkit, DocGuard, ctxgrd, Trailbun, spec-gates,
  dependency-cruiser and import-linter) as each project's own repository or
  documentation described itself on 2026-11-09, with the link, and what the
  tools do not do: the guard before a write works under Claude Code alone, a
  write through a shell passes it, and a ruling proves the agent did not sign
  it, not that two people reviewed. Each figure about the family links to
  where it is measured: the registry's manifests, and the mutation sweeps of
  main on 2026-11-09. The README and the adopting guide link to it.
- The concepts guide defines the words the tools' claims and evidence brought
  in, each as the tools read it and with a link to the reference page that
  owns it: `raises` and `awaits`, label and baseline, and, in a new section,
  lifecycle, record, obligation, checklist, ledger, register, protocol,
  figure, commit reference, orientation document and directive. No heading
  or anchor that was there moves.
- [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) says where a tool's documentation lives: its README is a front
  page, and its full reference is in its repository's `docs/reference/`,
  published in its package and linked relatively, while the guides that
  span the tools stay here. The two clauses that sent a reader to a tool's
  README for its severities and its status keys name its reference
  documents.
- The tutorial is recorded again, at spec-brief 0.13.0, spec-graph 0.24.0,
  spec-guard 0.33.0 and spec-harness 0.24.0, where it named 0.3.0, 0.10.0,
  0.17.0 and 0.7.0, and closes with one claim followed through spec-guard
  `claims`, spec-graph `diff` and spec-brief's `raises` and `awaits`. The
  Tutorial workflow replays every step against the releases the tutorial
  names on each change, and fails where an output reads otherwise
  (`scripts/tutorial.mjs`); each Monday it replays against npm's latest
  releases, and warns of what moved without failing. The concepts guide
  says what a claim is, and its links into spec-brief and spec-harness name
  the reference pages their READMEs moved those sections to.
- The adopting guide's CI jobs give every check `--format github` or
  `--format gitlab`: spec-graph `check` has written `github` since 0.10.0,
  where the guide said it wrote none and uploaded its SARIF, and
  `spec-harness premises` has written both since 0.7.0, where the guide
  gave it its exit code and log alone. Code scanning is an option beside
  them, with the upload pinned at spec-guard's v4.39.1. The jobs name Node
  26, the Active LTS since 28 October 2026. `doctor` in CI is described as
  spec-harness 0.24.0 has it: the base is read as `origin/main` where the
  checkout has no `main`, so the step that made the branch is for 0.23 and
  earlier, and no plugin is required on a runner.
- The adopting guide lists what exit `2` covers as [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) has it since
  2026-10-08, an error a tool did not expect and an output its reader closed
  among them, and says why its GitLab job lets exit `1` through and never
  `2`. [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) records the one line each tool prints for a closed output.
- [ADR-0005](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md) states the family's rule for an input that is set and names
  nothing - an empty `--root`, a list of separators alone, a number outside
  what an option documents, a variable of a tool's own that it cannot use:
  exit `2` and a line that names it, never a run as if it had not been
  given. It says which variables stay lenient, as conventions other programs
  set, and how the tools read those one way: `NO_COLOR` off and over
  `FORCE_COLOR`, `FORCE_COLOR=0` off and any other value on, `TERM=dumb` off
  unless colour is forced, and `CI` not read for colour. The adopting guide
  lists the refusal under exit `2`.
- [ADR-0009](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md) promises, from each tool's first release after round 27, two
  consecutive minors with its JSON fields and exit codes unchanged, and from
  then on a new rule first as a warning or behind an option; and the user its
  1.0 asks for is someone other than the tools' author, in any organization.
  Each tool's release can say both.
- The concepts guide says what a ruling proves, that the agent did not sign
  it, and what it does not: it is not two-person review or separation of
  duties, and nothing checks that the signer is not the brief's author.

### Changed since ffe9b8a

What the tools that copied ffe9b8a - all four - see when they copy again.

- `scripts/vendor.mjs` names the copy's source
  `https://github.com/spec-family/spec-core`, in `VENDOR.json` and in the
  README it writes beside the copies, where it named the repository's
  address under DescentVTT. No module changes with it, and no file's hash:
  `VENDOR.json` holds the hashes of the modules' files, and not of itself
  or of the README.
  Upgrading: a tool's `tests/vendor.test.ts` that holds `source` expects the
  new address.

### Changed since 7e41240

What the tools that copied 7e41240 - all four - see when they copy again.

- `pattern`: a leading `./` goes with the slashes after it, as POSIX reads
  them, so `.//docs` is `docs` in every dialect, inside braces too: it was
  `/docs`, rooted at the filesystem's root in `path` and `ripgrep` and
  anchored at the repository root in `gitignore`, and `./{/docs,x}` rooted
  `/docs` the same way. `.//./` is refused as `./` is ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
  Upgrading: a test that pins `.//docs` as rooted changes; the tool's
  changelog says that `.//docs` now reads as `./docs`.
- `markdown`: `renderScalar` writes a value plain when it starts with a
  letter of any script, so a status written back as `封存` is `封存`, no
  longer `"封存"`. A value with `: ` or ` #`, a space at either end,
  full-width punctuation, or a digit or a mark first is still quoted
  ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
  Upgrading: nothing to change; a test that pins the quoted form of such a
  value changes.
- `markdown`: front matter reads a key of any script - a letter or `_`
  first, then letters, marks, digits and `_.-` - so `título: Caché` is the
  entry `título`, where it was the problem `not a "key: value" line` and no
  entry. A digit or a mark first, a space, punctuation and a full-width
  colon are still no key ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
  Upgrading: such a line is an entry now, not a problem a tool reports; a
  test that pinned the problem changes.

### Added since 7e41240

- `pattern`: `rebaseGlob(entry, directory, options)` rewrites a list entry
  typed in a directory below the root to read from the root, each brace
  alternative on its own: `{/docs,x}` typed in `sub` is `{/docs,sub/x}`, a
  `!` stays in front, and a `..` that climbs above the root is refused
  ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
- `pattern`: `globAlternatives(source, options)` gives the alternatives a
  pattern's braces give, each rooted or not as `parseGlob` reads it and
  its text without the `./` and slashes it starts with, so a tool that
  reads alternatives one by one - spec-brief refusing a rooted one,
  spec-guard anchoring one and handing each to ripgrep - no longer expands
  braces or reads a leading `./` and `/` itself ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
- `text`: `displayWidth(text)` gives the columns a string takes in a
  terminal, per grapheme cluster: an East Asian Wide or Fullwidth character
  or an emoji sequence two, a mark, a joiner, a format or a control
  character none, anything else one, with Unicode 16.0's widths. A tool
  lines up a table's columns with it ([ADR-0002](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0002-pure-and-total.md)).

### Changed since 56c7e54

What the tools that copied 56c7e54 - all four - see when they copy again.

- `pattern`: a leading `/` on a brace alternative means what it means on
  the pattern written alone, so `{/docs,x}` is `/docs` or `x`. In the
  `path` dialect `{/docs,x}` matched `docs` and what is beneath it, asked a
  `literal` function about `docs` and named the base `''`; it now matches
  `/docs` and what is beneath it, rooted at the filesystem's root, which no
  relative path is under, asks about `/docs`, and names the base `/`. In the
  `ripgrep` dialect it matched a `docs` at any depth and now matches only
  the whole path `/docs`. In `gitignore` it excluded every `docs` directory
  and now only the one at the root, as `/docs` does. `{//docs,x}`,
  `{/./docs,x}`, `{.//docs,x}` and `{a,/b}c` read the same way, as
  `//docs`, `/./docs`, `.//docs` and `/bc` do. `/{docs,x}`, `{docs,x}`,
  `{a/,b}` and `a/{/b,c}` - `a/b` or `a/c`, as `a//b` is `a/b` - read as
  they did, and `{/,a}` is refused as it was ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).

### Changed since f9ce375

What the tools that copied f9ce375 - all four - see when they copy again.

- `pattern`: a brace alternative that names no path is refused in every
  dialect, as the same text written alone is, and the refusal names the
  alternative as the braces expanded it. In the `path` and `ripgrep`
  dialects `{./,a}` matched every path, its `./` read since f9ce375 as the
  contents of `.`, where `./` alone is refused; it is now
  `the braces expand to "./", which names no path`, and so are `{./}`,
  `{.,a}/` and `.{/,a}`. `gitignore` refused those already. Patterns every
  dialect refused as `the pattern names no path` are refused naming the
  alternative: `{.,a}` as `the braces expand to ".", which names no path`,
  `{/,a}` and `{//,a}` as `"/"` and `"//"`, and in `gitignore` `{./,a}` as
  `"./"`; `{,a}`, `{a,}` and `{}` as
  `the braces expand to an empty pattern`. A pattern without braces is
  refused in the words it was, and `a{,.ts}`, `src/{./,a}`, `{./a,b}` and
  `{a/,b}` read as they did ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
- `pattern`: `/./` and `/.//` are refused as `/.` is,
  `the pattern names no path`, where the `path` and `ripgrep` dialects read
  them as the root's contents, every rooted path. `gitignore` refused them
  already ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).

### Changed since 65ef842

What the tools that copied 65ef842 - all four - see when they copy again.

- `pattern`: a trailing `/` on a brace alternative means that directory's
  contents, as one on the whole pattern does. In the `path` dialect
  `{src/,lib}` matches `src/a.ts` and not `src`, where it matched `src`
  itself as a literal, read by `literal` as a file, a directory or either;
  `src` is no longer passed to a `literal` function, and the alternative's
  base is `src` where it was `''`. In the `ripgrep` dialect the alternative
  is matched against the whole path, as `src/` is: `{src/,*.md}` matches
  `src/deep/a.ts` and no longer `lib/src`. The `gitignore` dialect reads it
  as before, the directory and everything in it ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
- `pattern`: a pattern that compiles to more than `MAX_STATES` states is a
  refusal, as its documentation always said. `parseGlob` returns
  `{ ok: false, error: 'the pattern compiles to more than 65536 states' }`
  and `parseGlobList` names the entry, `"<pattern>": the pattern compiles
  to more than 65536 states`, where both threw `AutomatonTooLarge`;
  `compileGlob` throws a `GlobError`, `invalid glob "<pattern>": the
  pattern compiles to more than 65536 states`, where it threw
  `AutomatonTooLarge`. The message is the one `AutomatonTooLarge` carried.
  No function the module exports throws `AutomatonTooLarge` any more, and
  a caller that caught it - spec-brief's `parseGlob` does - catches nothing;
  the class stays exported, so that catch still compiles. What a `literal`
  function throws still passes through both ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).

### Changed since 119345e

What the tools that copied 119345e see when they copy again.

- `markdown`: a link reference definition cannot interrupt a paragraph, as
  CommonMark has it. `[r]: r.md` on the line under a paragraph's text, a
  lazy continuation line in a block quote or a list item included, is that
  text: it is no longer listed, no reference link is read through it, and
  its brackets are the paragraph's. A definition is still read at the start
  of the document, after a blank line, a heading, a thematic break, code,
  front matter or an HTML block a comment opens, in a block quote opened on
  its line, and under another definition ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- `markdown`: a definition's label holds no unescaped bracket and at most
  999 characters, as CommonMark's link label does. `[[r]: r.md](z.md)` is a
  link to `z.md` with the text `[r]: r.md`, where it was a definition of
  `r.md](z.md)`, and a label of 1000 characters defines nothing. A label
  with an escaped `]`, `[a\]b]: x`, is now read ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- `markdown`: a second bracket holding a bracket or more than 999 characters
  is no label, and the bracket before it is read as a shortcut: with `[r]`
  defined, `[r][a[b]c]` gives `r`'s destination and then reads `[b]`, where
  it gave nothing for `[r]` ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).

### Changed since 8840d36

What the tools that copied 8840d36 see when they copy again.

- `markdown`: a link inside a link's text is the link, and the brackets
  around it and what follows them are text, as CommonMark reads it:
  `[a [b](inner.md) c](outer.md)` gives `inner.md`, and no longer
  `outer.md`, at any depth and in every bracket form - with `[ref]` defined,
  `[a [ref] c](x.md)` gives the shortcut alone. A link in an image's alt text
  leaves the image an image, and a link may still hold an image ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- `markdown`: `MarkdownScan.unclosedFrontMatter` gives the kind, line and
  offsets of front matter opened on the first line and never closed, which
  the scan reads as no front matter, so a tool can say so. The rest of the
  document is read as before ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- `markdown`: `Block.tag` names an HTML block's element, lowercased -
  `script`, `pre`, `style` or `textarea` - and is `null` for code ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- Both fields are new and every other field is as it was; a caller that
  builds a `Block` or a `MarkdownScan` itself, as a test double might, adds
  them.
- `pattern`: `**` inside a name is refused with advice written from the
  pattern: `docs/**.md` is told `docs/**/*.md` for any depth or `docs/*.md`
  for one level, `src/a**` `src/a*/**` or `src/a*`, where every such pattern
  was told `docs/**/*.md` or `*.md`. The message's first clause is as it was
  ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).

### Changed since cbe2223

What the tools that copied cbe2223 see when they copy again.

- `markdown`: an image inside a link's text is read, after the link - a badge
  wrapped in a link, `[![build](badge.svg)](actions)`, gives both
  destinations, where the image went unread ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).
- `markdown`: links, list items and the `directives` mask are made the
  first time each is read. A caller reading none of them - spec-guard's
  query - scans 28% faster; every answer is identical ([ADR-0004](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0004-markdown-structure.md)).

### Added

- `path`: repository paths that refuse to leave the repository, POSIX
  arithmetic independent of the host, link destinations.
- `text`: line tables for LF, CRLF and CR; offset-preserving masks.
- `pattern`: globs in three named dialects (`path`, `ripgrep`, `gitignore`)
  compiled to one non-backtracking automaton; `globWitness` (a shortest path
  every scope matches and no protected scope does, or a proof there is none);
  `globCovers`; `parseGlobList` with `!` entries; the regex matcher from
  spec-graph as `compileRegex`. `**` inside a name is refused rather than
  read one of the three ways the tools read it ([ADR-0003](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0003-glob-dialects.md)).
- `markdown`: one pass exact about code and comments per CommonMark, three
  masks, headings, list items, links, tables, front matter.
- `jsonrpc`: MCP over JSON-RPC 2.0 for both protocol eras, with tools,
  resources and prompts, and line framing with cancellation.
- `scripts/vendor.mjs`: copy modules into a tool with a SHA-256 per file, and
  check a tool's copy.
- The mutation gate: `break` at 94, under the first two full sweeps (95.37%
  at cbe2223, 94.89% at 8840d36). Tests pin what the second sweep found
  unpinned - list item columns, the items a marker leaves open, images in a
  link's text, the JSON-RPC error codes and `_meta` keys - and the
  equivalent mutants carry comments ([ADR-0007](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0007-verification.md)).
