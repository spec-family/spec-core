# Todo

Work that is open, one entry under each name. The pull request that does the
work deletes its entry.

## file-limit-in-brief-and-harness

**Give spec-brief and spec-harness the limit of 20 MiB on a file they read.**

**Next:** when spec-brief or spec-harness next changes how it reads files

[large-file-named-not-read](rules/tool-runs.md#large-file-named-not-read) is a
rule for every tool. spec-guard and spec-graph keep it. spec-brief and
spec-harness do not: they read a file of any size, and no test of theirs asks
for a limit.

It is done when each of the two leaves a file larger than 20 MiB unread, names
it in its JSON document and in its text report, and has a test that shows
both. The rule's check then names the two tests, and this entry is deleted.

## guard-keeps-the-run-rules

**Bring three answers of spec-guard to the rules on how a tool runs.**

**Next:** when spec-guard next changes its command line

spec-guard's `mcp` refuses `--no-color` and `--ascii`, and
`tests/cli.test.ts` there asks for that. The rules
[no-option-taken-falsely](rules/tool-runs.md#no-option-taken-falsely) and
[marks-asked-one-way](rules/tool-runs.md#marks-asked-one-way) have it take
both. `spec-guard --spec= --help` prints the help and exits `0`, where
[wrong-line-before-help](rules/tool-runs.md#wrong-line-before-help) refuses
it. A `SPEC_GUARD_RG` that names a program that does not run goes unsaid under
`--engine auto`, where
[empty-input-refused](rules/tool-runs.md#empty-input-refused) refuses it.

It is done when `mcp` takes both options, the line with `--spec=` exits `2`,
and `--engine auto` says that the program did not run, or the rule names that
exception. Each has a test, the rules' checks no longer name spec-guard as an
exception, and this entry is deleted.

## brief-strict-over-no-briefs

**Have spec-brief refuse `--strict` over no briefs.**

**Next:** when spec-brief next changes `lint`, `matrix` or `schedule`

[nothing-measured-is-said](rules/tool-runs.md#nothing-measured-is-said) has a
check that inspected nothing refuse under `--strict`. With no brief to read,
spec-brief's `lint`, `matrix` and `schedule` say so and exit `0`, with
`--strict` as without it.

It is done when each of the three refuses there, and has a test that shows it.
The rule's check then names the test, and this entry is deleted.

## graph-refusal-in-one-line

**Have spec-graph say each refusal in one line.**

**Next:** when spec-graph next changes what a refusal says

[foreseen-error-in-one-line](rules/tool-runs.md#foreseen-error-in-one-line)
and [empty-input-refused](rules/tool-runs.md#empty-input-refused) ask for one
line. spec-graph writes two for an option it does not know, for patterns that
match no document, for `query` without a selector and for a mistyped family,
and three for a configuration that is a directory.

It is done when each is one line, and a test holds every refusal to that. This
entry is then deleted.

## revisit-core-copying

**Decide again whether spec-core is copied, and whether five tools do.**

**Next:** when one of the conditions below holds

The tools copy spec-core's modules
([copied-and-verified-by-hash](rules/shared-core.md#copied-and-verified-by-hash)),
and what could have been a sixth tool is a command of one of the five
([the record](records/2026-09-26-five-tools-not-eleven.md)). Both were decided
with a condition that opens them again:

- Revisit when a second maintainer owns one module, when a module gains users
  outside the family, or when the copy step causes friction a hash does not
  catch.

- A feature that was folded into a tool earns a repository of its own in the
  same way: when its users, its maintainer or its release rhythm diverge from
  its host's.

It is done when a new record says what was decided. This entry is then
deleted.

## sarif-through-report

**Have spec-graph and spec-guard build their SARIF log with `report`.**

**Next:** when `src/report/sarif.ts` next changes

[reports-built-not-written](rules/shared-core.md#reports-built-not-written)
has `report` build the SARIF log of every tool. spec-brief and spec-harness
take it from there. spec-graph and spec-guard build their own, because
`sarifLog` cannot say all that theirs do:

- in spec-graph, the help text of a rule and the level `none`;
- in spec-guard, the `name` of a rule, a warning about the run, a run that
  failed, a message on the place of a result, an empty `relatedLocations`,
  and a version without `semanticVersion`.

It is done when both tools build their log with it, and nothing that theirs
says is lost. The rule's check then no longer names them, and this entry is
deleted.

## copy-tests-in-each-tool

**Give each tool the tests that its copy of spec-core asks for.**

**Next:** when one of the three tools below next changes its tests

[copied-and-verified-by-hash](rules/shared-core.md#copied-and-verified-by-hash)
asks each tool for a test that every import is relative or `node:`; spec-guard
and spec-graph have none. In spec-graph no test asks for the empty
`dependencies` either. In spec-harness no test asks for the commit in
`VENDOR.json`, or for spec-core's licence in the package.
[copies-are-measured-here](rules/shared-core.md#copies-are-measured-here) keeps
the copy out of a tool's coverage; in spec-guard, spec-graph and spec-harness
no test asks for that.

It is done when each of these has a test that fails without it. The checks of
the two rules then no longer name the three tools, and this entry is deleted.

## guard-lone-cr-in-source

**Have spec-guard end a line of source at a lone `\r`, as everywhere else.**

**Next:** when spec-guard next changes how it reads comments or imports

A lone `\r` ends a line comment in JavaScript, TypeScript, C#, Java, Python
and some others, and not in Go, Rust or the shell. spec-guard reads the
comment on to the next `\n` in all of them. Where the language ends it sooner,
spec-guard takes the code between the two for a comment: `@assert-absence`
passes where that code has what it forbids, and so does
`@assert-import-absence` in the languages whose imports it reads.

[one-way-to-count-lines](rules/shared-core.md#one-way-to-count-lines) has
every tool but spec-brief end a line at a lone `\r`. spec-guard's reader of
imports for JavaScript and TypeScript ends one at `\n` alone, so a rule about
imports names a wrong line in a file with a lone `\r`. For a match in such a
file, spec-guard names the right line and shows the text up to the next `\n`.

It is done when spec-guard has a test of each that fails without it. The
rule's check then no longer says "not so in spec-guard", and this entry is
deleted.

## harness-lone-cr-in-signers

**Have spec-harness number the lines of allowed signers as everywhere else.**

**Next:** when `src/signers.ts` in spec-harness next changes

[one-way-to-count-lines](rules/shared-core.md#one-way-to-count-lines) has
every tool but spec-brief end a line at a lone `\r`. `spec-harness doctor`
numbers the lines of the file of allowed signers at `\n` and `\r\n` only, so
its text and its JSON document name a wrong line below a lone `\r`. OpenSSH
reads that file line by line at `\n`, so what counts as one signer stays.

It is done when a test in spec-harness holds those numbers to the rule, or the
rule names this file as an exception. The rule's check then no longer has
spec-harness under "not so in", and this entry is deleted.

## glob-options-stay-required

**Hold by a test that a glob's dialect and its case have to be given.**

**Next:** when `tests/pattern/glob.test.ts` next changes

[dialect-is-named](rules/glob-dialects.md#dialect-is-named) and
[characters-and-case](rules/glob-dialects.md#characters-and-case) say that
`dialect` and `caseSensitive` are required and have no default. Only the type
`GlobOptions` says so in the source. If either gets a default there, the
typecheck and the tests in `tests/pattern/` still pass. A caller without types
is not refused: without `caseSensitive` case is ignored, and without `dialect`
a literal is a file and nothing else.

It is done when a test calls `parseGlob` without each of the two under
`// @ts-expect-error`, so that `npm run lint` fails once one may be left out.
The checks of the two rules then name that test and no longer say
"unchecked", and this entry is deleted.

## extended-glob-test-exact

**Refuse every extended glob in core, and never a class in its place.**

**Next:** when `src/pattern/glob.ts` next changes

[malformed-pattern-refused](rules/glob-dialects.md#malformed-pattern-refused)
has every extended glob refused: a group holding a `|` after `*`, `?`, `+`,
`@` or `!`. Core looks for the `(` and for a `|` with no `)` before it, and
that is not exact. `*((a)|b)`, where a group stands before the `|`, is read as
characters, and nothing is said. `[!(|]x`, where the `!`, the `(` and the `|`
stand in a class, is refused as an extended glob.

It is done when core refuses the first pattern and reads the second, with a
test of each, and each tool has that copy. The rule's check then no longer
says "not so in", and this entry is deleted.

## list-comments-name-git

**Say where a list of patterns differs from a `.gitignore`.**

**Next:** when `src/pattern/glob.ts` next changes, and in spec-graph when its
`src/glob.ts` does

[last-match-wins](rules/glob-dialects.md#last-match-wins) says what a `!` entry
of a list takes out that git leaves ignored. These texts still say that a list
reads as a `.gitignore` does:

- in spec-core the comment over `parseGlobList`: "read the way a `.gitignore`
  reads";
- in spec-graph the comment over `createGlobMatcher`: "Later patterns win, so"
  an example "reads the way a `.gitignore` does". The example does, but not
  every list;
- in spec-graph the decision that its globs are the family's path dialect: "a
  leading `!` takes a path back out, as a `.gitignore` does". What it says of
  the bare names given to `--ignore` is right.

It is done when each of them names the difference. Then this entry is deleted.

## graph-and-guard-read-alike

**Settle where spec-graph and spec-guard read one status in two ways.**

**Next:** when either of the two next changes how it reads a status

[deliberate-differences](rules/document-status.md#deliberate-differences)
names the three differences that are deliberate. Any other is not decided yet,
except what a rule in `docs/rules/document-status.md` says of one tool by its
name or leaves to each tool. `Archived` in a later paragraph and a name such
as `0003-template-engine.md` are open although a rule names one tool there.
Those that are known, the first two to be settled first:

- **Two words in one value.** spec-guard takes the first word. spec-graph
  looks for a word anywhere, and for a retirement first. So `Accepted, amends
  the deprecated ADR-3` is retired in spec-graph, and `Proposed, accepted by the
  team` is in force there: both are wrong. `Accepted, superseded by ADR-9` is
  retired in spec-graph, and spec-guard runs its rules. The first line of a `##
  Status` section and each entry of its list are read in the same way.
- **`Superceded by ...`**, the spelling of adr-tools (its `src/adr-new`, read
  2026-12-23). spec-graph retires the document; spec-guard does not know the
  word, and runs its rules.
- **What stands before the word**: a date, a number, a quote mark, an emoji, a
  link, code marks, the box of a tick list (`- [x] Superseded`). spec-graph
  reads past it; spec-guard finds no status it can read.
- **`Archived` in a later paragraph**, after `Accepted`. spec-guard runs no
  rule of the document; in spec-graph it stays in force.
- **Code in a `## Status` section.** The section ends there in spec-graph;
  spec-guard reads on.
- **An empty place**: a `status:` with nothing in it, front matter that is
  never closed, an empty `## Status` section. spec-graph goes on to a section or
  a table, not to a label. spec-guard stops, and keeps the document in force.
- **A table with a status word in another header**: `| Status | Approved by |`
  over `| Superseded | A |`. spec-guard reads `Superseded`; spec-graph reads
  `Approved by`, and keeps the document in force.
- **TOML front matter.** spec-guard reads its `status`; spec-graph does not,
  and reports a problem.
- **A name such as `0003-template-engine.md`**, which is no template's.
  spec-graph reads no status in it either.
- **A heading `## State` or `## Status:`.** spec-graph reads the section.
  spec-guard does not, and keeps the document in force.

spec-guard's `docs/reference/document-status.md` is behind its code: it does
not name `deferred`, and says that a table of more than two columns is never
read.

It is done when both tools read each of these in one way, or the rule names it
as deliberate. The checks of
[where-a-status-is-read](rules/document-status.md#where-a-status-is-read) and
[status-section-is-history](rules/document-status.md#status-section-is-history)
then no longer say "not so in …", and this entry is deleted.

## guard-status-list-whole-path

**Hold spec-guard to what the rule says of `ignoreStatus`, or name its exceptions.**

**Next:** when spec-guard next has a release that may change results

[status-not-read-by-path](rules/document-status.md#status-not-read-by-path)
says that one pattern names the same documents in spec-graph and spec-guard,
and that a status the key names is not read. In spec-guard it is not so in
three places:

- A pattern with no `/` names a file at any depth: `*.md` is every document
  there, and in spec-graph only those at the top of the repository. `**/*.md` is
  every document in both.
- With `true`, a run still warns of front matter whose status it cannot read,
  and `query` still names the status of a document. With a list neither happens.
- `cites` does not read the key, so it still reports a comment that cites a
  retired document.

What `query` and `cites` do is a decision of spec-guard (its ADR-0010), to be
kept or changed.

It is done when each of the three is as the rule says, with a test in
spec-guard, or the rule names it as an exception. The rule's check then no
longer says "not so in spec-guard", and this entry is deleted.

## paths-in-another-case

**Decide where a path in another case names the same file.**

**Next:** when one of the tools below next changes how it finds a file

[paths-compare-case-sensitively](rules/document-status.md#paths-compare-case-sensitively)
says that case counts on every host, except in a path that spec-guard or
spec-harness is asked about. That exception is decided, and stays. Case does
not count in these places either:

- In spec-graph a link to `B.md` finds the file `b.md` on every host, by a
  decision of its own.
- In spec-guard `specs` and `roots` are looked up on the disk. On one that
  ignores case, as on Windows, `Specs/a.md` finds `specs/a.md`; in CI on Linux
  it finds nothing. There `roots` can also name one folder twice, as `lib` and
  `Lib`, and on every host as `lib` and `lib/`.
- In spec-brief the directories `briefs` and `archive` are looked up in the
  same way.

It is done when each of these places is held to its spelling, or the rule
names it as one more exception. The checks of the rule and of
[roots-name-module-folders](rules/document-status.md#roots-name-module-folders)
then no longer say "not so", and this entry is deleted.

## status-tests-in-each-tool

**Give each tool the tests that the rules on documents ask for.**

**Next:** when one of the tools below next changes its tests

The behaviour is there, and no test asks for it:

- [deliberate-differences](rules/document-status.md#deliberate-differences):
  in spec-graph, that a file named a template has no status where it says
  `accepted` or `superseded`; in spec-guard, that such a file's status is read,
  and that a value in braces leaves it in force.
- [status-section-is-history](rules/document-status.md#status-section-is-history):
  in both, that a numbered list in a `## Status` section is not read as a
  history.
- [status-words-in-english](rules/document-status.md#status-words-in-english):
  in both, that a `Status` label with a full-width colon is not read.
- [roots-name-module-folders](rules/document-status.md#roots-name-module-folders):
  in spec-guard, that no flag sets `roots`, that a glob with `[` or `!` is
  refused, and that a folder after the first must be there.
- [paths-compare-case-sensitively](rules/document-status.md#paths-compare-case-sensitively):
  in spec-guard, that `cites` and the MCP server take a path as the disk spells
  it.
- [state-outside-the-tree](rules/document-status.md#state-outside-the-tree):
  in spec-harness, that a sandbox is made outside the working tree.

It is done when each of these has a test that fails without it. The checks of
these rules then name those tests, and this entry is deleted.

## structured-content-in-the-envelope

**Open every answer of an MCP server with the envelope.**

**Next:** when the MCP server of spec-guard or spec-harness next changes

Those two have an MCP server, and `structuredContent` is the JSON of an answer.
[one-json-envelope](rules/tool-output.md#one-json-envelope) does not hold for
all of it yet: an answer is to open with `tool`, `toolVersion`,
`schemaVersion` and `command`. In spec-guard `check_architecture` and
`get_dependents` do so. The others do not: `get_architectural_rules` and
`check_claims` in spec-guard, and `start_round`, `check_path`,
`request_escalation`, `audit_round` and `list_rounds` in spec-harness.

It is done when each of them opens with the four fields, beside what it has
today. `command` is the command that the answer stands for, as `impact` for
`get_dependents`, or its own name where there is none. spec-guard's
`outputSchema` names the four, and a test in each tool fails where one of them is
missing. The rule then says so in place of naming this entry, which is deleted.

## every-document-in-the-envelope

**Bring the JSON documents that still differ into the envelope.**

**Next:** when one of these documents next changes in its tool

[one-json-envelope](rules/tool-output.md#one-json-envelope) has `errors`,
`warnings` and `notes` under `summary`, every defect under `findings`, an `ok`
that is `true` only where the run passed, and a `schemaVersion` for each
command. Known to differ:

- **spec-guard.** `summary` of `cites` lacks the three counts, and `claims` has
  `totals` in its place. Some findings of the other formats are not under
  `findings`: that nothing was verified or read, that a family of citations was
  not read, that a file or a document could not be read whole, and that a
  document is not in force. So `ok` can be `false` with `findings` empty. In a
  run and in `prove`, `ok` is `true` where a pattern matches no file, though the
  command exits `2`. `--print-baseline` writes text, with `--json` too.
- **spec-graph.** `ok` is `true` where `--max-warnings` fails the run. An entry
  of the baseline that nothing needs any more fails the run under `--ratchet`.
  JSON has it only under `baseline`, and SARIF and the formats of GitHub and
  GitLab do not have it.
- **spec-harness.** `audit` has the counts under `counts`, and `premises` has
  none. `probe --format json` writes a line of text where the brief declares no
  probe.
- **spec-brief.** What keeps `archive` and `unarchive` from their work is under
  `plan.blocking` and `plan.warnings`. Neither command writes SARIF, or the
  format of GitHub or GitLab, which
  [format-versions](rules/tool-output.md#format-versions) asks for.
- **spec-brief and spec-harness** have one `schemaVersion` for all their
  commands. spec-harness refuses a number that it does not know, so a change in
  `lint` alone would keep it from reading `list`.
- **spec-guard, spec-graph and spec-brief** start `file` at the folder they take
  as their root, such as the one that `--root` names. Where it lies below the
  repository's root, a forge looks for the file in the wrong place.

Not decided is whether these are findings, which now stand under words of their
own: what spec-graph could not read in a document (`problems`, only in JSON and
in its text report); what `guard`, `rulings`, `doctor` and `probe` of
spec-harness refuse or find wrong; and a pattern that matches no file in `query`
and `impact` of spec-guard (`unmatchedSpecs`).

What is missing is added beside what a document has, and moves no number. A
field that goes, is renamed or gets another meaning, as `ok` and `file` do here,
moves the number of its command, with an `Upgrading:` line in the CHANGELOG,
which announces it a minor release ahead
([deprecated-before-removed](rules/tool-releases.md#deprecated-before-removed)),
and only after a release of spec-harness that reads the new number, where
spec-harness reads that command. A command that gets a number of its own starts
from the one it has today. Where `file` starts elsewhere, an issue in GitLab
whose fingerprint holds the path closes and opens once more, and the
`Upgrading:` line says so.

It is done when that question is answered, each document named here fits the
rule or a rule names what stays as it is, and a test in each tool holds it. The
checks of the two rules then no longer say "not so in …", and this entry is
deleted.

## hints-on-every-finding

**Give every finding a hint, in every format.**

**Next:** when spec-brief or spec-guard next changes how it writes a finding

[finding-and-hint](rules/tool-output.md#finding-and-hint) wants a hint that
names the next action. Known to be missing:

- spec-brief: some findings of its rules `field`, `id`, `must-contain` and
  `dependency` have no hint.
- spec-guard: the SARIF and the text report of a run and of `prove` leave most
  hints out, and their JSON has none for a `spec-warning`. The hint of
  `ghost-citation`, and that of `stale-citation` where a successor is known, say
  what was found, not what to do. That of `rule-unprovable` does not fit a rule
  that already fails on the code as it is. `unread-comments` has a hint only
  under `--strict`.
- spec-graph: no test notices a finding without its hint in the JSON.

It is done when each finding of the four tools has a hint that says what to do,
in the text report, in JSON, in SARIF and in the formats of GitHub and GitLab,
and a test in each tool fails where a format leaves it out. The check of the
rule then no longer says "not so in …", nor that spec-graph's JSON is unchecked,
and this entry is deleted.

## fingerprints-without-sentences

**Take the sentences out of the fingerprints, and settle two severities.**

**Next:** when spec-guard or spec-harness next changes its Code Quality report

[stable-fingerprints](rules/tool-output.md#stable-fingerprints) lets no
wording into a fingerprint, and fixes each `severity`. Known to differ:

- spec-guard's findings of `prove` and of rules on import cycles and layers, and
  spec-harness's findings about an assertion, are told apart by the sentence
  that spec-guard writes to describe the rule. When a release changes that
  sentence, each such issue closes and a new one opens.
- spec-guard writes `minor` for `rule-unprovable`, a note of `prove`. The rule
  has `info` for a note.
- spec-guard writes `critical` for a citation it cannot read, for one that fits
  two documents, and for every finding of `claims`. Its `docs/reference/ci.md`
  names none of these.

A fingerprint that is made in another way closes and opens each such issue once
more, so both tools change theirs one time only, in a minor release whose
CHANGELOG says it.

It is done when a test for each kind of finding named here changes the
describing sentence and finds the same fingerprint, the note is `info`, and the
reference names every case of `critical`. The check of the rule then no longer
says "not so in …", and this entry is deleted.

## one-set-of-severity-words

**Write the family's words everywhere, and read them in a plugin too.**

**Next:** when one of these tools next changes its help or how it reads a plugin

By [severity-words](rules/tool-output.md#severity-words) a tool writes
`warning` and `note`, reads `warn` and `info` too, and calls its text format
`human`. Known to differ:

- spec-graph's help, reference and list of rules write `warn` and `info`, and
  so do its Markdown report and the mark of `--strict` in its text report.
- The help and the reference of spec-brief and spec-harness write `pretty`, and
  give `human` as its other name.
- spec-brief refuses a plugin whose rule has the severity `warn` or `info`. In
  a single result of a plugin it passes over them, and the finding gets the
  rule's own severity, so a rule that is an error stays one.

It is done when all of these write the family's words, and a plugin may use
`warn` and `info`. The tools go on reading `warn`, `info` and `pretty`
wherever they read them today, and the tests that hold this stay. The check of
the rule then no longer says "not so in …", and this entry is deleted.

## support-window-at-stable

**State a support window in each tool before its 1.0.**

**Next:** when one of the two conditions below holds

Before 1.0 only the latest minor release of a tool gets security fixes, and the
`SECURITY.md` of each tool says so. A tool states a window when it goes to 1.0,
and [what-stable-takes](rules/tool-releases.md#what-stable-takes) says how long
that one is. Whether a tool needs one earlier is open.

- Take this up when a tool meets the first two conditions for 1.0, or when a
  tool's users ask for a support window before then.

It is done when the `SECURITY.md` of each of the four tools says which versions
get which fixes, and for how long. A window that starts before 1.0, or that is
another one than the rule has, is the maintainer's to decide, and a record says
what was decided. This entry is then deleted.

## graph-refuses-unmatched-patterns

**Have spec-graph refuse a pattern of documents that matches none.**

**Next:** when spec-graph next plans a minor release

[unmatched-pattern-refused](rules/tool-runs.md#unmatched-pattern-refused) has a
pattern among several that matches no file refused, so that a misspelled name
does not pass for a document that was checked. spec-graph 0.32.1 does not do
so. `spec-graph check docs/one.md docs/tow.md`, where the second file is not
there, exits `0` and does not name it. That is so in every format, and under
`--strict`. Alone, the same name exits `2`. `graph` and `query` do the same, and
so do all three with a pattern under `patterns` in `.spec-graph.json`.

It is done when `check`, `graph` and `query` each refuse such a pattern by name,
exit `2`, whether it was typed or stands under `patterns`, and a test for each
of the six cases shows it. The patterns that spec-graph uses when nobody names
one are not refused. An exclusion that matches nothing is refused, as in
spec-guard. That turns runs red that pass today, so it goes out in a minor
release, with an `Upgrading:` line that says to correct the pattern or to take
it out. The rule's check then no longer says "not so in …", and this entry is
deleted.

## guard-entries-run-node

**Have spec-guard's documents start its server and its hook with `node`.**

**Next:** when spec-guard next changes its reference

[full-package-names](rules/tool-releases.md#full-package-names) has a hook or a
server entry in a project run `node` with the path of the installed file. In
spec-guard 0.39.0 two documents show
`npx --no-install @spec-family/spec-guard` in its place:
`docs/reference/query-and-mcp.md` in the entry for the server, and
`docs/reference/ci.md` in the pre-commit hook. On Windows `npx` is a `.cmd`
file, which a program that uses no shell does not start; the first document says
so itself.

It is done when both run
`node node_modules/@spec-family/spec-guard/bin/spec-guard.js` with the
arguments they have today, the paragraphs beside them no longer explain `npx`,
and a test in spec-guard fails where one of them runs `npx`. The rule's check
then no longer says "not so in …", and this entry is deleted.

## openings-say-what-is-kept

**Correct what the CHANGELOGs of the four tools promise at their start.**

**Next:** when one of the four tools next has a release

[changelog-states-the-policy](rules/tool-releases.md#changelog-states-the-policy)
has the opening of a CHANGELOG promise nothing that its history does not keep.
Three promises are not kept:

- Those of spec-brief, spec-graph and spec-harness say that a JSON field is
  removed only after a release that warns of it. spec-brief 0.16.0, spec-graph
  0.27.0 and spec-harness 0.27.0 removed fields without one.
- That of spec-guard says that each entry under *Changed* says what to do when
  upgrading. Eleven of them since 0.17.0 do not, nearly all because there is
  nothing to do.
- Those of spec-brief, spec-graph and spec-guard say that no patch can turn a
  run red. A security fix can
  ([version-says-what-changes](rules/tool-releases.md#version-says-what-changes)).
  `SECURITY.md` of spec-graph says the same as its CHANGELOG, and spec-guard's
  `AGENTS.md`, `CONTRIBUTING.md` and
  [record of its releases](https://github.com/spec-family/spec-guard/blob/main/docs/adr/0019-releases-are-staged-by-ci.md)
  repeat the two lists without the exception.

It is done when every place named in the third point has the exception, and
the first three openings say of a JSON field what
[deprecated-before-removed](rules/tool-releases.md#deprecated-before-removed)
says, and from which release on, and spec-guard's says of its entries what
[changelog-states-the-policy](rules/tool-releases.md#changelog-states-the-policy)
says. The check of `changelog-states-the-policy` then no longer says "not so
in …", and this entry is deleted.

## anchors-no-heading-gives

**Read the anchors that no heading gives here, once two tools need them.**

**Next:** when a second tool resolves an anchor

- **What else names an anchor.** An HTML `id` or `name` in the document,
  `<a id="x"></a>`, a `{#custom-id}` that a site generator reads, and a
  fragment written percent-encoded, `#%E6%A6%82%E8%A6%81`, are each an anchor
  a reader can follow that no heading gives. Each is left to the tool that
  resolves anchors until two tools need it.

spec-graph is the one tool that resolves anchors, and it reads each of these
itself. It is done when a second tool resolves an anchor, `src/markdown/` reads
these for both, each case with a test, and both tools have a release that reads
them through it. This entry is then deleted.

## inline-comments-end-with-paragraph

**End an inline comment with its paragraph, as CommonMark does.**

**Next:** when `src/markdown/scan.ts` next changes how a comment is read

A comment that opens in the middle of a line runs to the next `-->`, wherever
that stands
([commonmark-decides-code](rules/markdown-reading.md#commonmark-decides-code)).
CommonMark ends it with its paragraph: where no `-->` stands before that, the
`<!--` is text. The two differ in a document such as this one, which is two
paragraphs in CommonMark, and here has a comment from the one into the other:

~~~md
A comment opens with <!-- in the text.

A program closes it with `-->`.
~~~

What stands between the `<!--` and the `-->` is in the comment here, so the
headings, links and claims there are not read.

No document in the family's repositories had such a comment on 2026-12-24.

A directive that opens in the middle of a line and goes on past a blank line is
read today, and would be text. No rule may stop running for that without a word.

It is done when an inline comment ends with its paragraph, and each of the four
tools has a minor release that reads it so and whose CHANGELOG says so. From
that release on, a tool that reads directives reports each one that opens in a
paragraph and is not closed in it. The rule then no longer names the difference,
and this entry is deleted.

## y-and-n-are-quoted

**Quote `y` and `n` where a front matter value is written back.**

**Next:** when `src/markdown/frontmatter.ts` next changes

[one-key-written-back](rules/markdown-reading.md#one-key-written-back) has a
value written plain only where it reads back as the same string. YAML 1.1 reads
`y`, `Y`, `n` and `N` as [booleans](https://yaml.org/type/bool.html), and
`renderScalar` writes the four plain. So spec-brief, the one tool that writes
with it, gives a brief of a type named `y` the line `type: y`, which a program
that reads YAML 1.1 may take for `true`.

It is done when `renderScalar` quotes the four, a test says so, and spec-brief
has a release with it. The check of
[one-key-written-back](rules/markdown-reading.md#one-key-written-back) then no
longer says "not so in …", and this entry is deleted.

## rows-read-alike

**Read a register's rows and an item's name in one way in both tools.**

**Next:** when spec-graph next changes how it reads a register

How a row and a name are read is here once, so that the tools answer alike.
spec-brief reads both through `findRegisterRows` and `findItemIds`. spec-graph
finds the item of an annotation through `bindToItems`, and reads the rows and
the `id` itself. The two tools differ in this:

- **A key cell that opens with an anchor**, as in
  `` <a id="refund-limit"></a>`refund-limit` ``, which spec-graph's reference
  shows for a register whose rows a link is to reach. spec-graph reads the key
  `refund-limit`; spec-brief says that the document has no such row.
- **A table with no status column**, but with one such as `Depends on`.
  spec-graph reads its rows, each with no status; `findRegisterRows` reads none,
  so spec-brief says that the document has no such row.
- **An `id` with spaces at its ends**, as in `id=" refund-limit "`. spec-graph
  takes the spaces off; spec-brief says that the document has no such claim.

The documents of both tools say something else than the rules. spec-brief's
reference, a hint and its
[decision on claims and rows](https://github.com/spec-family/spec-brief/blob/main/docs/adr/0012-a-brief-names-the-claims-it-raises.md)
have the column of the status after that of the key. spec-graph's reference
names the item below an annotation first, also for one indented under another
item.

It is done when spec-graph reads the rows and the `id` through spec-core, both
tools have a release in which the three cases read as they do in spec-graph
today, the rule names a table with no status column, and the documents and
the hint say what
[register-rows-by-key](rules/markdown-reading.md#register-rows-by-key) and
[annotations-bind-below](rules/markdown-reading.md#annotations-bind-below) say.
The checks of the two rules then no longer say "not so in …", and this entry is
deleted.

## claims-under-any-marker

**Read a claim wherever the marker of its item stands.**

**Next:** when `src/markdown/lists.ts` next changes how an item is read

[claims-open-an-item](rules/markdown-reading.md#claims-open-an-item) says that a
list item whose text opens with a label in a code span is a claim, and a nested
item one of its own. `findClaims` reads the last item of this document, and not
the two before it, though CommonMark shows a label at the start of each:

~~~md
-
  `Implemented`: the label is on the line under a bare marker

- - `Implemented`: the item is on its parent's marker line

- `Implemented`: the label follows the marker
~~~

`spec-guard claims` asks for no evidence for the first two. It says only that a
label stands in prose. spec-graph counts neither, and where a brief names one,
spec-brief says that the document has no such claim.

No document in the family's repositories had a claim written so on 2026-12-24.

It is done when both are read as claims, a test says so of each, and
spec-guard, spec-graph and spec-brief, which read claims, each have a minor
release with it whose CHANGELOG says that more is read, and that a claim read
from then on needs its evidence. The check of
[claims-open-an-item](rules/markdown-reading.md#claims-open-an-item) then no
longer says "not so in …", and this entry is deleted.

## headings-of-more-lines

**Read every line of a heading that is underlined.**

**Next:** when `src/markdown/headings.ts` next changes

A heading over a line of `=` or `-` may have more than one line of text. The
document below has one heading in CommonMark, with `a` and `b` as its text. The
scan reads the last line alone, so the heading's `text`, its `slug`, its
`anchor` and its `githubAnchor`
([anchors-as-rendered](rules/markdown-reading.md#anchors-as-rendered)) are all
made of `b`:

~~~md
a
b
---
~~~

spec-graph takes a link to `#b` there, and reports one to `#a-b` or `#ab` as
broken. Which anchor GitHub gives such a heading is not measured yet.

No document in the family's repositories had such a heading on 2026-12-24.

It is done when the text of such a heading is all its lines, its `githubAnchor`
is what GitHub's Markdown API gives, measured as for the others in
`tests/markdown/github-anchors.ts`, and spec-graph and spec-brief each have a
minor release with it. The `Upgrading:` line of spec-graph's says that the
`slug`, the `anchor` and an item id made of them move. spec-brief finds a
section by the text of its heading, so its line says that a section may be found
that was not, and that one may no longer be found. The check of
[anchors-as-rendered](rules/markdown-reading.md#anchors-as-rendered) then no
longer says "not so in …", and this entry is deleted.
