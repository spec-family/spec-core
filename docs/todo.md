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
