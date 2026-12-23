# Five tools, not eleven

**Decided:** 2026-09-26 by the maintainer. This record was made on 2026-12-23
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/dfbd6367ecd21ec85c6e5847f54aa60d7f72baeb/docs/adr/0006-five-tools-not-eleven.md).

## Context

There were three tools, spec-brief, spec-graph and spec-guard, and plans for
eight more. A review of the plans against the code found that some did the
same work twice, that some went against decisions already taken, such as the
one that no pattern compiles to a `RegExp`, and that some promised what the
family cannot do.

Symbol-level call graphs need a parser the family does not have.

## Options

Build each of the eight as planned, or give the part of it that a program can
do to the tool that has the data for it. What the review found stands against
the first.

Eleven repositories, each with CI, ADRs, releases and a mutation sweep, is
also more than one maintainer can hold to the standard the first three set.

## Decision

**Five repositories.** Each planned tool's deterministic part moves into the
tool whose data it needs; each non-deterministic part goes to the agent,
guided by prompts, and checked by a tool.

| Planned | Where it lives | What changed |
| --- | --- | --- |
| spec-core | **spec-core** | modules: `path`, `text`, `pattern`, `markdown`, `jsonrpc` |
| spec-brief-author | cancelled | its context, guard and status became spec-harness; its wave scheduling became `spec-brief schedule` |
| agent-brief-harness | **spec-harness** | the family's one agent-facing tool; named like its siblings |
| spec-probe | `spec-harness probe` | runs a declared test at the base commit in a temporary worktree; a failure signature is declared (JUnit XML or exit code and message), not compared as prose |
| spec-escalate | `spec-harness escalate` / `rule`, and a spec-brief hook | the ruling is a signed git object verified against allowed signers from the base branch; spec-brief's archive accepts a verified ruling for a protected path |
| spec-decompose | `spec-brief schedule`, plus prompts | cycles, waves by layering and collision colouring, deferrals with observable triggers - all deterministic; the prose goal is the agent's |
| spec-mutation | `spec-guard prove` | mutations applied in memory through spec-guard's `Io`, so every assertion is shown to fail on a violation it should catch |
| spec-code-graph | `spec-guard cites` and `spec-guard impact` | citations of specs in code comments (ghost and superseded ones) and module-level blast radius from spec-guard's import graph; symbol level waits for a parser API |

The family, by the question each tool answers:

| Tool | Question |
| --- | --- |
| spec-brief | Is this round's contract complete, can these rounds run in parallel, and is this one really done? |
| spec-graph | Do the documents agree with each other? |
| spec-guard | Does the code do what the documents say, and can each rule actually fail? |
| spec-harness | What does an agent need to start this round, may it touch this file, and did it stay inside the lines? |
| spec-core | (none - it is how the other four read Markdown, paths and patterns the same way) |

## Consequences

- One new repository, `spec-harness`, instead of seven.

- The smallest useful install is still one tool: spec-guard alone guards the
  code; spec-brief alone manages rounds. spec-harness is the entry point for a
  repository that wants the whole loop, and its `init` configures the others
  to agree from the first day.

## Rules changed

None: on that day no rule had a name.
