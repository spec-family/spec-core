# A deferred document is not in force

**Decided:** 2026-11-12 by the maintainer. This record was made on 2026-12-23
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/5618f0d818c733e499534bd64570d9e5a11388c3/docs/adr/0005-the-family-contract.md).

## Context

The family has one table that says what each status word of a document means
in each of its tools. spec-brief schedules the work, spec-guard runs the rules
of the documents in force, and spec-graph reports what refers to a retired
one.

spec-brief writes `deferred` itself, the fourth of its statuses, for a brief
whose work is set aside, and the table had no row for it, so the two tools
that read a status read it two ways: spec-graph as retired (its lifecycle
reference lists `deferred` and `postponed` with `superseded`), spec-guard as
in force, since its list of the words that withhold a document is closed and
`deferred` is not on it.

## Options

The other reading, in force everywhere, was weighed and not taken. A deferred
brief holds its goals, the assertions that the fix is in, and the fix is the
work that was set aside, so spec-guard executing them fails a build on a rule
its team chose not to act on yet: a false positive, which costs more than a
miss. spec-guard keeps its list closed because every word on it is another way
for a rule to stop being enforced without anyone deciding so; `deferred` is a
word the family's own tool writes when a person decides exactly that, which is
the case the list is for. Nor is it read as `draft` in spec-graph: graph's
phase answers whether a document can absorb new work, and work built on a
decision that was put off waits on something that may not come.

## Decision

**`deferred` is not in force.**

In no tool does a deferred document bind before it is taken up again.
spec-guard runs none of its rules, as for `draft`. spec-graph reads it as
retired, as before.

## Consequences

The four tools are released together, a round at a time. In rounds 28 and 29
they were to keep their JSON fields and exit codes as they were: that is the
freeze.

Decided by the maintainer on 2026-11-12. spec-guard follows in round 30, the
first round after the freeze: a document that ran its directives would stop
running them, and a run that failed on one would pass, which the freeze keeps
for a later minor.

## Rules changed

None: on that day no rule had a name. What the word means in each tool now is
in [lifecycle-words](../rules/document-status.md#lifecycle-words).
