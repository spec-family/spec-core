# A pull request answers for the mutants of the lines it changes

**Decided:** 2026-12-06 by the maintainer, who had chosen the model the day
before. This record was made on 2026-12-24 from [the document that held the
decision until then](https://github.com/spec-family/spec-core/blob/1849246a0ed1694da8e9c2ed3da74794a664aa92/docs/adr/0010-the-family-mutation-gate.md).

## Context

A mutant is a copy of the code with one small change, made to see whether a test
notices it. A sweep, as it was called then, ran all mutants of a repository.

Each of the five repositories ran its own mutation sweep with its own scripts:
a sharded full sweep on every push to main, an incremental sweep on pull
requests that started from the file main's last sweep published, and a `break`
on the merged score. A score is a gate on the whole tree, so a pull request
that left new survivors passed while the total stayed above the line. They
piled up until a release: in round 29 spec-graph had 114 new ones and
spec-guard 25, and four sessions did nothing but kill them. The incremental
file is also why every push to main swept the whole tree, which for
spec-harness was about 270 runner minutes a push.

## Options

1. Keep the score as the gate, with a `break` that a run must not fall under. It
   says nothing of a pull request's own lines, and every push pays for the whole
   tree.
2. Hold each pull request to the mutants of the lines it changes, and let a full
   run watch the rest.

The maintainer chose this model on 2026-12-05. It had run elsewhere with the
same Stryker.

## Decision

The second. A pull request fails on a mutant of its lines that no test notices
and no comment explains. Every mutant runs weekly and before a release, and a
full run fails on one that the baseline, a list of those known, does not hold.
The score is reported and gates nothing. The scripts are spec-core's, and the
four tools have copies of them.

## Consequences

- A survivor fails the pull request that made it. Nothing piles up for a
  release, and the maintainer's survivor-diff check before a release should
  read zero.

- A pull request costs in proportion to what it changes: the plan and
  Stryker's start, a few minutes, and the shards its mutants need. Main's
  pushes cost nothing in mutation.

- The scripts are one copy.

- The history of each tool's sweep is in its own mutation document:
  [spec-guard's](https://github.com/spec-family/spec-guard/blob/fb0f6b870ff036e90da22e288e0da593c341bbb5/docs/adr/0003-mutation-testing.md),
  [spec-graph's](https://github.com/spec-family/spec-graph/blob/227ad377798463baa3e09b3542de32b0d45673af/docs/adr/0007-mutation-testing.md),
  [spec-harness's](https://github.com/spec-family/spec-harness/blob/cf1b712cea21797336ec39f8f3a21898ddc14b5d/docs/adr/0010-toolchain-and-verification.md)
  and
  [spec-brief's](https://github.com/spec-family/spec-brief/blob/55e3ca6db88272e173e258dedcb34054e7537fb9/docs/adr/0009-mutation-testing.md).

## Rules changed

None: on that day no rule had a name. What holds today is in [the rules of the
mutation gate](../rules/mutation-gate.md#changed-lines-gated).
