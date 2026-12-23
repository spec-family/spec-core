# The shared core

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## module-dependencies-declared

**Modules depend only as `modules.json` says.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "module boundaries"; unchecked: a bare
`import 'x'` and `require`

- **Dependencies between modules are declared in `modules.json`** and held by
  `tests/boundaries.test.ts`: `pattern` may use `path`, `markdown` may use
  `text`, nothing else crosses. A module copied on its own brings exactly what
  it needs.

## nothing-imported-from-outside

**No module imports anything outside the library, `node:` included.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "module boundaries", for `import …
from`, `export … from` and `import()`; unchecked: a bare `import 'x'`,
`require` and a global

- **No module imports anything outside the library, `node:` included.**
  Everything here is a pure function
  ([pure-functions-only](#pure-functions-only)); the disk, git and the process
  stay in each tool's edge modules. Directory walking in particular stays in
  the tools: spec-brief skips 11 directories, spec-graph 17, spec-guard
  deliberately 4, and each has its reason.

## copied-and-verified-by-hash

**Tools copy the sources and record each file's SHA-256.**

**Status:** active  
**Check:** `tests/vendor.test.ts`, "vendor --check"; `vendor.test.ts` in each
tool; not so in spec-guard and spec-graph, which have no test of their
imports, and spec-graph none of its empty `dependencies`; unchecked: the
commit and the licence in spec-harness

- **Copied, not depended on.** `scripts/vendor.mjs --into <tool> --modules …`
  copies the sources into `src/vendor/spec-core/` and writes `VENDOR.json`
  with the commit and the SHA-256 of every file, and spec-core's `LICENSE`,
  which each tool lists in its package `files`: its `dist` carries the
  compiled copies, so it ships their notice. Each tool adds one test that
  recomputes the hashes. The tools keep `dependencies` empty, and a test that
  every import is relative or `node:`; nothing new enters their toolchains;
  and every change to the core arrives in a tool as a diff someone reviews.
  Why it is copied is in [the
  record](../records/2026-09-26-core-copied-not-depended-on.md).

- An update is one PR per tool. That is the cost, and it is also the review.

- The copies are identical on disk, so `.gitattributes` forces LF here and in
  each tool.

## core-stays-private

**The package is not published; a tool names the commit it copied.**

**Status:** active  
**Check:** unchecked: `private: true` in `package.json`, which npm refuses to
publish

- **Not published.** `private: true`. The export map names each module as a
  subpath (`@spec-family/spec-core/pattern`), so a tool that took the
  published package would change where its imports point, and no name they
  bring in. The likeliest reason to publish is `pattern` on its own: it
  decides whether two globs can name the same file, which a glob matcher does
  not.

- spec-core has no releases. Its CHANGELOG says what a tool's next copy
  brings, and the tool's release that copies it classifies each change.

  **Its version names a generation of what the tools share, not a release.**
  It is there so that what the tools share can be named in a word ([the
  record](../records/2026-12-13-one-grammar-for-record-names.md)); a tool's
  `VENDOR.json` names the commit. Nothing is published or tagged, and a copy
  is identified by its commit and its hashes
  ([copied-and-verified-by-hash](#copied-and-verified-by-hash)). The version
  moves by what a tool's next copy brings, read as a tool's own version is: a
  minor where it can turn a tool's run red.

## copies-are-measured-here

**Copies are mutation-tested here, not in the tools.**

**Status:** active  
**Check:** `mutation-gate.test.ts` in each tool: its `mutate` takes nothing
under `src/vendor/`; `vendor.test.ts` in spec-brief, for coverage; unchecked:
coverage in the other three

- **Mutation testing of a copy happens here, not in the tool.** Each tool
  leaves `src/vendor/**` out of its own Stryker and coverage configuration:
  the mutation runs of this repository are the measurement, and a tool's score
  is not diluted or padded by code it does not own.

## reports-built-not-written

**`color` decides and `report` builds; the tool reads and writes.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "module boundaries": neither module can
reach a disk or a terminal by an import; not so in spec-graph and spec-guard,
which build their own SARIF log; unchecked: what a tool does with the answer

- **`color`** decides from what the caller read of the process - its
  environment, whether the stream is a terminal, the platform, the tool's own
  variable for ASCII - and what its command line asked, as
  [colour-variables](tool-runs.md#colour-variables) and
  [marks-asked-one-way](tool-runs.md#marks-asked-one-way) write the rules.

- **`report`** builds a run's GitHub workflow commands, GitLab Code Quality
  report and SARIF log, and leaves the writing to the tool. It escapes a
  workflow command and takes its title from the tool, since each writes its
  own; `githubCommand` writes a column where it is given. The hint follows the
  message, and `findingText` drops a message's own full stop first. GitLab's
  fingerprint is a hash of the finding's identity. `fingerprintKeys` writes
  the identity in either of the two forms the tools use, since a change of
  form reopens every issue once; the hash is the caller's, because nothing
  here imports `node:crypto`. `sarifLog` takes each part of a log (columns,
  related places, `%SRCROOT%`, a fingerprint) where it is given, and writes
  `semanticVersion` beside `version`. `tests/report.test.ts` compares what the
  module builds from a finding with what each tool's own writer of 2026-11-12
  built from it.

## one-way-to-count-lines

**LF, CRLF and a lone CR end a line, in every tool but spec-brief.**

**Status:** active  
**Check:** `tests/text.test.ts`, "the line table"; `line-anchors.test.ts` in
spec-guard, `markdown.test.ts` and `release-account.test.ts` in spec-graph,
`answers.test.ts` in spec-harness; `rules.test.ts` in spec-brief, for its lone
CR; not so in spec-guard, for where a line comment ends and for the lines of
imports in JavaScript and TypeScript, and in spec-harness, for the lines of
the allowed signers; unchecked: the lines `cites` names in spec-guard, and
those of unread front matter in spec-harness

- **`text`** counts `\n`, `\r\n` and a lone `\r` as a line's end, as
  CommonMark does, and that is the count every tool but spec-brief reports
  lines by. A brief's lines end at `\n` and `\r\n` only, because the hash that
  seals an archived brief is taken over them; spec-brief reports a lone `\r`
  as a finding.

## copies-checked-weekly

**A tool whose copy is behind is a red run on Monday.**

**Status:** active  
**Check:** `tests/vendor.test.ts`, "vendor --check"; unchecked:
`vendor-check.yml`, its Monday and its list of tools

**A copy that falls behind is found every week.** The hashes hold a copy to
its record, not to this repository: a tool that does not copy again would go
on shipping a module that has since been fixed here, and only a person running
`--check` would see it. So `.github/workflows/vendor-check.yml` runs
`scripts/vendor.mjs --check` against each tool's main every Monday, and on
demand, and fails for each tool whose copy differs, naming the files and the
command that copies them again. It writes nothing: a tool behind is a red run
that a person acts on, not a pull request opened for them. A tool that copies
the mutation gate's scripts keeps them in `scripts/vendor/spec-core`, a copy
with its own record, and a second step checks that one with `--dir`, even when
the first is red; a tool with no such copy yet is named so in the run's
summary.

## pure-functions-only

**An answer depends on its arguments and the runtime's Unicode.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "module boundaries", for imports;
unchecked: a global, such as a clock or the environment

- **Pure.** No module performs I/O or reads the clock, the environment or the
  platform. A function's answer depends on its arguments and nothing else, so
  a result computed on Windows is the result computed in Linux CI.
  `serveLines` takes its byte source and its writer as arguments for this
  reason. The one exception is the runtime's Unicode: which class a character
  has (`\p{L}`), what its other case is, and where a grapheme cluster ends
  ([terminal-width-table](#terminal-width-table)). Two runtimes with the same
  Unicode version (`process.versions.unicode`) agree on every platform; with
  different versions they can differ where a character or a rule changed
  between them. One Node release can have two versions: the downloads of
  nodejs.org carry their own, and a build against the system's ICU has the
  system's.

  **A request to the client waits on a timer it is given.**
  `createClientRequester` sends a request of the server's own, such as
  `roots/list`, and answers `null` when no answer comes within its limit. The
  limit is the clock, so the caller passes `setTimeout` and `clearTimeout` in
  as `timer`, as it passes `serveLines` its byte source and its writer, and
  the module still reads no clock. A test passes a timer it fires by hand.

The tools keep their edges (disk, git, process) and gain nothing that could
surprise a security review.

## terminal-width-table

**Widths are a fixed table; the runtime says where a cluster ends.**

**Status:** active  
**Check:** `tests/text.test.ts`, "reads Unicode 16.0's widths, at the edges of
the runs" and "counts an emoji sequence as two, whatever its first character's
own width"; `impact.test.ts` in spec-guard, `report.test.ts` in spec-graph and
spec-brief; unchecked: that the segmenter is given a locale

`displayWidth`, the columns a text takes in a terminal, counts per grapheme
cluster with `Intl.Segmenter`, as a terminal draws them, and reads general
categories and emoji properties with `\p{...}`, since an emoji sequence takes
two columns; all are of the Unicode version the runtime ships. Its widths are
a fixed table, Unicode 16.0's East Asian Width, whichever version the runtime
has, and the segmenter is given a locale, so the host's default is never read.
Where two runtimes agree is in [pure-functions-only](#pure-functions-only).
Segmenting here instead would copy a second Unicode table into every tool to
settle characters no document the family reads holds.

## bounded-by-the-input

**No answer takes longer than a stated function of its input.**

**Status:** active  
**Check:** `tests/boundaries.test.ts`, "compiles no pattern at run time";
`tests/markdown/linear.test.ts`; `tests/records/linear.test.ts`;
`tests/pattern/glob.test.ts`, "cost"; unchecked: that a new reader gets such a
test

Everything in this library is run by the spec-* tools, in CI, next to secrets,
over files anyone can write: a Markdown document, a glob in a brief's front
matter, a pattern in a configuration file, a message on an MCP pipe. That an
answer comes in bounded time is therefore not a preference.

- **Total, and bounded by its input.** No function takes longer than a stated
  function of the size of what it reads, whatever that input says:

  - No user-supplied string is compiled to a `RegExp`
    (`tests/boundaries.test.ts` refuses the constructor anywhere in `src/`).
    Globs and regular expressions run on automata that keep a set of live
    states, so a match costs at most the pattern's size times the subject's
    length.

  - Where a question has no such bound - the witness search over automata a
    scope must avoid, which tracks subsets of their states - the search has a
    budget and answers `undecided` when it meets it. `undecided` is never read
    as yes or as no by a tool; it is reported.

  - Every loop ends by construction, and the scanner makes one pass over a
    document plus work proportional to what it finds.

## refuse-rather-than-guess

**Malformed input is an error with a reason.**

**Status:** active  
**Check:** unchecked: a reviewer reads each new reader's failure path

- **Refuse rather than guess.** A malformed pattern, an unsupported YAML
  construct, a protocol message in the wrong shape - each is an error with a
  reason, never a best-effort reading. A typo read as a literal is a scope
  that matches nothing and reports clean.

## mcp-revisions-served

**Both MCP servers speak the newest revision and those most clients use.**

**Status:** active  
**Check:** `tests/jsonrpc.test.ts`, "the legacy era", "the modern era";
`mcp.test.ts` in spec-guard; `vendor.test.ts` in spec-harness, for its copy

Both MCP servers, spec-guard's and spec-harness's, serve the newest revision
and those most clients still speak: 2024-10-07 to 2025-11-25, and 2026-07-28.
