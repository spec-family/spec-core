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
