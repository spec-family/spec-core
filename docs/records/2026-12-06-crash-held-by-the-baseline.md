# The baseline may hold a worker's crash

**Decided:** 2026-12-06 by the maintainer. This record was made on 2026-12-24
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/1849246a0ed1694da8e9c2ed3da74794a664aa92/docs/adr/0010-the-family-mutation-gate.md).

## Context

A full run tries every mutant of a repository and fails on one that its baseline,
the list of those known, does not hold.

The first full runs of the tools' branches met mutants whose vitest worker
died under them on one run and were killed or timed out on the next. Each
failed the run as an error with no verdict, and each got a one-mutator
disable, which leaves the mutant out of every run, killed or not, and says
nothing when the crash stops.

## Options

1. Keep such a disable for each of these mutants.
2. Let the baseline hold the crash, as it holds a mutant that survives.

## Decision

The maintainer chose on 2026-12-06 to let a full run's baseline hold such a
crash instead, with four conditions: only Stryker's own reason for a worker's
death counts, pinned in a test to the version the directive reader is pinned
to; a crash stands only for an entry that is a clock Timeout or a crash, never
for a survivor, nor a survivor for it; the summary counts the crashes it held
on a line of their own; and the pull request's gate is unchanged.

## Consequences

An entry of the baseline says of which kind it is, since the second condition
needs that. The file went to `schemaVersion` 2 for it, and a file of version 1
still reads, with no entry that can hold a crash.

## Rules changed

None: on that day no rule had a name. What counts as a crash is in
[worker-crash-allowlist](../rules/mutation-gate.md#worker-crash-allowlist), and
how an entry holds one in
[baseline-entries-by-kind](../rules/mutation-gate.md#baseline-entries-by-kind).
