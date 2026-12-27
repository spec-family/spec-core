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
status words did before [the contract](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md#documents-and-state) wrote them down once.

## Options

- Each tool keeps its own expression and gains a date rule: four rules to
  keep in step, and nothing to show they are.
- One module in spec-core with the grammar, the reading of a stem and the
  citation scanner, copied into each tool by hash ([copied-and-verified-by-hash](../rules/shared-core.md#copied-and-verified-by-hash)), with a vector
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
- **Whether a file is a named record**, `recordNameOfFile`, and **the
  foreign number a whole-slug name takes**, `slugReadAsNumber` (as changed
  later that day, below). A stem that read as a number before stays
  numbered. A number is foreign when its prefix names no family the family
  directories name: not ADR, RFC, KEP, PROPOSAL, DESIGN, PRD or SPEC, in any
  directory. A whole-slug stem takes a foreign number from itself where it
  reads as one, `oauth2-login`, and otherwise from its title,
  `auth-sessions.md` under `# OAuth2 sessions`. spec-graph reports that
  number as `slug-read-as-number`, and an `id` that is the stem takes it
  back and names the file by it: the escape. One function answers both.
  Anywhere else an `id:` that repeats the file's name changes nothing: as
  Docusaurus writes it, `adr-0001-use-postgres.md` stays ADR-0001 in
  `docs/architecture/` as in `docs/adr/`, and `sprint-12.md`, whose name
  took no number, reads as it did. The family directories move here from
  spec-graph, and so does its reading of the number a title opens with,
  `numberOfTitle`, under which a title whose whole text is a slug is no
  number.
- **A branded template and a scanner.** `makeNameTemplate` refuses a
  template whose delimiters could run into a name. `scanNameCitations` gives
  each text between them a citation, a malformed attempt with its reason, or
  nothing, so TOML's `[[package]]` and C++'s `[[deprecated("x")]]` stay
  prose. It is linear in its input.
- **The conformance vector**, `src/records/vector.ts`, copied with the module
  and read only by tests, frozen, with each tool's allowed exceptions keyed
  to the rows they cover and their reasons.

## Consequences

- spec-core is 0.2.0 ([core-stays-private](../rules/shared-core.md#core-stays-private)), and 0.3.0 with the
  change below. spec-guard, spec-graph, spec-harness and spec-brief each
  copy `records` and must carry the same hash of it when they release.
- A tool's own expression for a record name is a defect: it reads through
  this module or names the exception in the vector.
- A stem that opens with a date's shape is no number in any tool, which can
  turn a run red where a dated file was a numbered document before. Each
  tool's release notes say so.
- A change to the grammar is a change here and a re-vendor in four tools
  before any of them releases.

## Changed 2026-12-13: foreign numbers, and the escape only where it is needed

**Decided:** 2026-12-13 by Norman Hsu, on the review of spec-graph#206, by
one principle: an `id:` that equals the file's name changes nothing unless
it is needed.

The first reading had a number foreign when its prefix was not the family of
its file's directory, and spec-graph took the escape for any `id` equal to a
name `recordNameOfFile` read. The review found two classes:

- **Outside a family directory every prefixed number was foreign.**
  Docusaurus's `docs/architecture/adr-0001-use-postgres.md` with
  `id: adr-0001-use-postgres` became a slug, and its citations broken
  references, errors by default. `docs/architecture/use-postgres.md` under
  `# ADR-0007: Use Postgres` with `id: use-postgres` lost its number too. A
  numbered repository with no `id` at all, `adr-0003-root.md` or
  `docs/adr-001-use-x.md`, warned `slug-read-as-number`.
- **The escape was wider than the rule.** `docs/sprints/sprint-12.md` with
  `id: sprint-12` lost the number spec-graph 0.29.0 read from its
  declaration, though its name took none and the rule could never fire
  there, and a citation of SPRINT-012 broke. The rule and the escape were two
  predicates that a comment said agreed.

So:

- **A known family's number is never foreign**, in any directory: ADR, RFC,
  KEP, PROPOSAL, DESIGN, PRD and SPEC, the families the directories name.
  `isForeignNumber` takes the prefix alone.
  - The residue: a slug that opens with `adr-N` or `rfc-N` cannot take the
    escape, and is that family's number.
  - A prefix no known family owns is still foreign wherever it stands:
    `dec-0002-y.md`, `prop-0001-x.md` and `pep-0008.md` warn in spec-graph,
    and `id: <NUMBER>` keeps such a number where it is meant.
- **The escape applies only where the stem or the title, read without the
  declaration, takes a foreign number**, which is where
  `slug-read-as-number` fires. `slugReadAsNumber(path, title, declaredId)`
  answers both, and `recordNameOfFile` takes its escape from it. A stem that
  reads as a number has no title read, so `recordNameOfFile` needs none: a
  slug stem names itself whatever its title. A tool that numbers a file,
  spec-graph's identity and spec-guard's `{n}` family, asks
  `slugReadAsNumber`; one that asks whether a file is a named record, a
  `{slug}` family, asks `recordNameOfFile`.
- **The vector** carries the number as a column, `slugNumber`, read with the
  row's title, and the review's reproductions as rows. spec-graph's
  exceptions name the two titles of a known family and the one of a foreign
  number it keeps with no `id`, and, under a new aspect, `declared-id`, the
  five names whose declaration spells a number spec-graph reads as 0.29.0
  did. T3's class names the escaped name prose reaches too.

spec-core is 0.3.0: a copy of it refuses, under a spec-guard `{slug}`
family, `docs/records/adr-0007.md` with `id: adr-0007`, which the copy at
0.2.0 named, so it can turn a run red ([core-stays-private](../rules/shared-core.md#core-stays-private)). No
tool has released a copy of 0.2.0.

## Rules changed

None: spec-core keeps no `docs/rules/`. The decisions it amends are
[the family contract](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0005-the-family-contract.md#documents-and-state) and
[versions before 1.0](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0009-versions-before-1-0.md#decision), each with an amendment dated
2026-12-13 that links here.
