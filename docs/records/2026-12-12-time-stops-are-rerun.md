# A mutant stopped on time alone is run again

**Decided:** 2026-12-12 by the maintainer. This record was made on 2026-12-24
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/1849246a0ed1694da8e9c2ed3da74794a664aa92/docs/adr/0010-the-family-mutation-gate.md).

## Context

Every full run of spec-harness ended five to eight mutants on Stryker's clock,
three or four of them new against the baseline and a different few each run,
though each was killed within a second when replayed alone, and the order of
the test files was not the cause (spec-harness#209). The release sweep of
0.27.0 failed on them twice (runs 47789548501 and 47806496390). Those runs
also had 65 to 84 kills each on the mutation suite's own 15 s bound, which
Stryker's vitest runner reports as Killed with vitest's message
`Test timed out in 15000ms.`: a failed test, whatever failed it. Both are a
stop on time alone: unconfirmed until a rerun in the same instrumented code,
with every limit wider, confirms it, and never refuting a comment before that.
A kill on a limit that the rerun confirms is a kill; a Timeout of the clock
that it meets again stays one.

## Options

1. Run fewer mutants at once, so that each has more of the machine.
2. Run each such mutant again, alone and with wider limits, and take that result.

## Decision

The maintainer took that rule on 2026-12-12, and not a lower concurrency
(three mutants at once on the runner's four cores), which might make fewer
such stops but could never make none.

## Consequences

A full run no longer fails because the machine was slow for a moment. A shard
that met no such stop pays nothing for it, and one that did pays a second start
of Stryker and the mutants it runs again.

## Rules changed

None: on that day no rule had a name. What is run again, and what its result
counts for, is in
[stops-on-time-are-rerun](../rules/mutation-gate.md#stops-on-time-are-rerun).
