# Before 1.0 a minor release can turn a run red, and a patch cannot

**Decided:** 2026-09-30 by the maintainer. This record was made on 2026-12-24
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/9ec32f523ce0958d6a051477dc8f146373ecd565/docs/adr/0009-versions-before-1-0.md).

## Context

The four published tools were at 0.x, and each checked the work of other
repositories in CI. Semantic versioning says of 0.x only that anything may
change at any time, and npm's default range, `^0.16.0`, takes every patch of a
minor.

An outside review on 2026-09-29 found that patches of the tools changed what a
run does. Between 2026-09-07 and 2026-09-30 the tools tagged 70 versions; of
their 39 patch releases 21 had a *Changed* section. spec-graph 0.9.8, a patch,
stopped a run with exit `2` on the pattern `{./,docs}`, which had read every
path before. Each change was right by itself. What was missing was a rule that
says which of them a patch may carry.

## Options

| Option | Why not |
| --- | --- |
| 0.x as semantic versioning leaves it: anything in any release | A caret range then takes a release that turns CI red, which is the evidence above. |
| Go to 1.0 now | Formats and exit codes changed in the last week; a 1.0 whose majors come monthly promises less than this does. |
| Leave it to users to pin exact versions | Moves the work to every repository, and a pinned tool stops receiving the patches that remove false positives. |
| Release after every merged fix | Seventy tags in 24 days is more change than a user can read; batching gives each release one CHANGELOG section worth reading. |
| Upper bounds on spec-harness's `peerDependencies` | A refusal at install time for every sibling minor, where the run-time check already refuses what it cannot read. |

## Decision

Until a tool reaches 1.0, whatever can turn a passing run red, or change what a
script reads, comes in a minor release. A patch carries only what cannot.

**The precedent is ESLint's**, a linter that gates CI, where fixing a rule
changes what the rule reports: its [semantic versioning
policy](https://github.com/eslint/eslint#semantic-versioning-policy) makes a
bug fix that reports fewer errors a patch and one that reports more a minor,
and recommends `~` so a build takes only patches. On 0.x, npm's `^` is that
`~`.

Decided with it: a warning before a flag, a key or a field is removed, one
release a tool in each round of work, a CHANGELOG that opens with this policy,
what a tool needs before 1.0, and lower bounds alone in the
`peerDependencies` of spec-harness.

## Consequences

The first releases under the policy came out the same day: spec-brief 0.3.0,
spec-graph 0.10.0, spec-guard 0.17.0 and spec-harness 0.7.0. Most releases since
then are minors. A user reads those before taking them, and need not read the
patches.

On 2026-11-08 the maintainer added that a new rule comes first as a warning.

## Rules changed

None: on that day no rule had a name. What holds today is in [the rules on
names, documents and
releases](../rules/tool-releases.md#version-says-what-changes).
