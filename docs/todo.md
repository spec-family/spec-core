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
