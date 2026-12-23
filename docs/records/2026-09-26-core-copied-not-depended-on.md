# One core, copied into each tool and verified by hash

**Decided:** 2026-09-26 by the maintainer. This record was made on 2026-12-23
from [the document that held the decision until
then](https://github.com/spec-family/spec-core/blob/dfbd6367ecd21ec85c6e5847f54aa60d7f72baeb/docs/adr/0001-one-core-copied-by-hash.md).

## Context

spec-brief, spec-graph and spec-guard each had a Markdown scanner and a glob
engine of its own. The three gave different answers for one pattern and one
path, and each had fixed defects that the others still had.

Every tool also promises zero runtime dependencies. Sharing code must not
break it.

## Options

| Option | Why not |
| --- | --- |
| A runtime dependency on `@spec-family/spec-core` | Breaks every tool's promise to have none, adds a package to every install and a version to coordinate across four releases. |
| Bundle at build time | A bundler as a devDependency in every tool, source maps through it, and a published tarball whose code no longer matches the repository's files. |
| A monorepo | Four repositories' history, CI and release pipelines moved for a benefit the copy already gives. |
| Keep three copies | They have already drifted. |

## Decision

**One repository, five modules, each copied byte for byte into the tools that
use it, and each copy verified by hash.**

```text
path      POSIX paths; repository paths that refuse to leave the repository
text      line tables, offsets, offset-preserving masks
pattern   glob dialects, a non-backtracking automaton, witnesses; the regex matcher
markdown  code, comments, headings, lists, links, tables, front matter
jsonrpc   MCP over JSON-RPC 2.0, both protocol eras, line framing
```

## Consequences

- A change to a module reaches a tool as one pull request there, which is also
  its review.
- A defect in a module is a defect in every tool that copies it.
- The modules have grown since; `modules.json` lists them.

## Rules changed

None: on that day no rule had a name. What the decision asks of spec-core and
of the tools now is in [the rules on the shared core](../rules/shared-core.md).
