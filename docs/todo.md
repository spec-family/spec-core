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
`sarifLog` cannot say all that theirs do: in spec-graph the help text of a
rule and the level `none`, in spec-guard a warning about the run and a run
that failed.

It is done when `sarifLog` takes these where they are given, and both tools
build with it the log they write today. The rule's check then no longer names
them, and this entry is deleted.

## copy-tests-in-each-tool

**Give each tool the tests that its copy of spec-core asks for.**

**Next:** when one of the three tools below next changes its tests

[copied-and-verified-by-hash](rules/shared-core.md#copied-and-verified-by-hash)
asks each tool for a test that every import is relative or `node:`; spec-guard
and spec-graph have none. In spec-harness no test asks for the commit in
`VENDOR.json`, or for spec-core's licence in the package.
[copies-are-measured-here](rules/shared-core.md#copies-are-measured-here) keeps
the copy out of a tool's coverage; in spec-guard, spec-graph and spec-harness
no test asks for that.

It is done when each of these has a test that fails without it. The checks of
the two rules then no longer name the three tools, and this entry is deleted.
