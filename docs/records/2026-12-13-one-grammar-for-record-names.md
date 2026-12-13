# One grammar for record names, read once in spec-core

**Decided:** 2026-12-13 by Norman Hsu, in his answer to the seven questions of the round-31 design for slug-named records

## Context

dev-method 1.10.0 names a decision record `docs/records/YYYY-MM-DD-<slug>.md`
and has code cite it as `[[slug]]` or `[[YYYY-MM-DD-slug]]`. The four tools
each read a record's name with an expression of their own, and each misread
one:

- spec-graph 0.29.0 read the stem `2026-11-11-vendor-the-checks` as ADR-2026,
  so every dated record of one year was one document, and `node-22-floor` as
  NODE-22.
- spec-guard's `{n}` family read the digits 2026 out of the same stem.
- spec-harness read the branch `brief/rotate-tokens` as the brief `rotate`:
  its id ended at the first hyphen.
- spec-brief numbers every brief and reads its id from the file name up to
  the separator, so a brief could not have a slug for its id at all.

A fix in each tool would be four readings that drift apart again, as the
status words did before ADR-0005 wrote them down once.

## Options

- Each tool keeps its own expression and gains a date rule: four rules to
  keep in step, and nothing to show they are.
- One module in spec-core with the grammar, the reading of a stem and the
  citation scanner, copied into each tool by hash (ADR-0001), with a vector
  of cases each tool's suite must agree on: one place to change, and a
  disagreement fails a suite instead of a user's run.

## Decision

Norman accepted the design's answers to all seven questions with
「全部照建議 (Recommended)」, "all as recommended". The `records` module
holds:

- **The grammar.** ASCII, compared exactly. A slug is two words or more of
  `a-z` and `0-9` joined by single hyphens, a letter first, at most 100
  characters. A dated name is a real day of the Gregorian calendar, a hyphen,
  and one word or more, a letter first, at most 100 characters after the
  date. `whyNotARecordName` decides both, and gives the first rule a text
  breaks; it is exported, so a tool that reports a malformed name gives the
  same reason as the scanner.
- **One reading of a stem**, in this order: a date's shape, which is never a
  number; spec-graph 0.29.0's numbered reading, moved here unchanged with
  its words that number a part; a slug; anything else.
- **Whether a file is a named record**, `recordNameOfFile`. A stem that read
  as a number before stays numbered. A whole slug whose number is foreign to
  its directory, `oauth2-login` in `docs/records/`, names itself when the
  file declares that stem as its `id`. The escape applies only where the
  number is foreign, so an `id:` that repeats a numbered file's name, as
  Docusaurus writes one, changes nothing. The family directories move here
  from spec-graph.
- **A branded template and a scanner.** `makeNameTemplate` refuses a
  template whose delimiters could run into a name. `scanNameCitations` gives
  each text between them a citation, a malformed attempt with its reason, or
  nothing, so TOML's `[[package]]` and C++'s `[[deprecated("x")]]` stay
  prose. It is linear in its input.
- **The conformance vector**, `src/records/vector.ts`, copied with the module
  and read only by tests, frozen, with each tool's allowed exceptions keyed
  to the rows they cover and their reasons.

## Consequences

- spec-core is 0.2.0 (ADR-0009, amended 2026-12-13). spec-guard,
  spec-graph, spec-harness and spec-brief each copy `records` and must carry
  the same hash of it when they release.
- A tool's own expression for a record name is a defect: it reads through
  this module or names the exception in the vector.
- A stem that opens with a date's shape is no number in any tool, which can
  turn a run red where a dated file was a numbered document before. Each
  tool's release notes say so.
- A change to the grammar is a change here and a re-vendor in four tools
  before any of them releases.

## Rules changed

None: spec-core keeps no `docs/rules/`. The decisions it amends are
[ADR-0005](../adr/0005-the-family-contract.md) and
[ADR-0009](../adr/0009-versions-before-1-0.md), each with an amendment dated
2026-12-13 that links here.
