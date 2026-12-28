# Documents and their status

What holds today, one rule under each name.

## paths-compare-case-sensitively

**Case counts, except in a path spec-guard or spec-harness is asked about.**

**Status:** active  
**Check:** `tests/path.test.ts`, "repository paths"; spec-guard's
`case.test.ts` and `glob-contracts.test.ts`; spec-harness's
`integration/guard.test.ts`; unchecked: that spec-guard's `cites` and MCP
server take a path as the disk spells it; not so in spec-graph for the target
of a link, nor, on a disk that ignores case, in spec-guard for `specs` and
`roots` and in spec-brief for `briefs` and `archive`

- Paths are repository-relative POSIX, compared **case-sensitively on every
  host**. spec-guard's `query`, `impact`, `cites` and MCP server, and
  spec-harness's `guard`, hook and `check_path`, first take a path that they
  are asked about as the disk spells it, so that another spelling does not get
  past a rule or a protection. Globs are one of three named dialects
  ([dialect-is-named](glob-dialects.md#dialect-is-named)).

## roots-name-module-folders

**`roots` names the folders module names start from.**

**Status:** active  
**Check:** spec-guard's `lean-roots.test.ts`; not so for one folder in two
spellings, as `lib` and `lib/`, which is taken; unchecked: that no flag sets
it, that a glob with `[` or `!` is refused, and that a folder after the first
must be there

- **`roots` names the folders where module names start.** A Lean import, like
  a Java package or a Python module, names a file from a source folder and not
  from the repository root, so a tool that resolves such names needs the
  folders. The family's key for them is `roots`, at the top of a tool's
  configuration:

  ```json
  { "roots": ["src", "packages/core/src"] }
  ```

  - It is a list of folders, repository-relative POSIX, tried in the order
    written: the first that holds a module is where it is.

  - One string is one folder on every system. No glob, which would make a root
    a set of folders with no order among them; no `.`, `..` or empty segment,
    no backslash, nothing absolute; no folder twice. Each is a configuration
    error, exit `2`, with a line that names the entry.

  - A folder that is not there refuses the run, exit `2`, as a malformed
    configuration does: modules would resolve nowhere, and each rule that
    reads them would pass on names alone.

  - No flag sets it. A project's layout is not one run's choice.

  - What a tool does when the key is left out is its own: spec-guard looks for
    Lean's modules beside the nearest `lakefile.toml` or `lakefile.lean`.

  spec-guard reads this key, for Lean. A tool that later resolves module names
  takes it, in this shape, rather than one of its own. spec-graph's
  `orientation.roots`, the folders a bare file name in an orientation document
  is looked up in, is a narrower key inside `orientation`, about where a
  document writes a path from, and stays as it is.

## document-is-the-record

**No manifest, index or state file in the working tree.**

**Status:** active  
**Check:** unchecked: a reviewer looks for a file that a tool writes into the
working tree unasked; spec-graph writes its baseline, the findings a
repository accepts, only when a person asks for it

- **The document is the record.** No tool keeps a manifest, an index or a
  state file in the working tree. A brief's lifecycle is its directory and its
  `status`; a wave is computed from `dependsOn`, `affectedFiles` and `wave`.

## where-a-status-is-read

**Where each tool looks for a status, and in which order.**

**Status:** active  
**Check:** `spec-status.test.ts` and `status-history.test.ts` in spec-guard;
`status-label.test.ts`, `status-sections.test.ts`, `status-tables.test.ts`,
`status-history.test.ts`, `extract-documents.test.ts` and
`lifecycle-vocabulary.test.ts` in spec-graph; `unit/reader.test.ts` in
spec-harness; `dialects.test.ts` in spec-brief; not so in spec-guard, which
also reads a table by its header where another header holds a status word, as
`Approved by`, and which stops at a front matter `status:` with nothing in it,
nor in spec-graph for front matter in TOML

- **Where a status is read.** Front matter first: `status`, and the other keys
  a tool's reference documents list; in spec-graph the `status` of its own
  `@spec-node` directive comes before it. spec-harness reads no other place,
  and spec-brief reads the directory instead where its configuration names no
  key. Where the front matter names none, spec-graph and spec-guard go on to a
  `## Status` section, then a `Status:` label, and spec-graph then to the
  directory a document is in. spec-graph and spec-guard read one more place,
  **a table of exactly two columns before the document's first `##` heading**:
  a row whose left cell, the header row included, is exactly `Status` or
  `State` once emphasis is stripped, in any case, gives its right cell as the
  status. It ranks after a `## Status` section and before a label, and front
  matter still wins. A legend of status words or a register of documents is
  not the document's own status, so a table after the first `##` is never read
  for one, and a table of another shape before it only as the last item of
  this rule gives.

  **A `Status:` label may open a bullet list item**, as MADR 2 writes it: `*
  Status: accepted`, `- Status: superseded by [ADR-0005](0005-example.md)`.
  The marker is `-`, `*` or `+` followed by a space or a tab, with at most
  three spaces before it. An ordered item (`1. Status: …`) is not read, nor
  one with more than three spaces before it, nor one by itself with a tab
  before it; a nested item with two or three spaces, or a tab, is read as any
  other. The first label before the document's first `##` heading counts, and
  the value is read by the same rules as a label on a line of its own.

  - One more table is read, whatever its number of columns: before the first
    `##` heading, with one row, under a header that names a status key and
    whose other headers are names and no status. None of those is empty or
    names the documents of a register, as `ID` and `ADR` do. The status is
    that row's cell under the key. Any other table of two columns is read by
    its left cells, as the first paragraph of this rule says.

## status-section-is-history

**A `## Status` section is read whole, as history.**

**Status:** active  
**Check:** `status-history.test.ts` in spec-guard and spec-graph; unchecked:
that a numbered list is not read as a history; not so in spec-graph, which
stops at code in the section, and which takes a retirement word that the first
line or an entry only mentions

**A status section is read as a history, and a value as it is written.**
spec-graph and spec-guard both do so, each with its own words:

- A `## Status` section is read whole. A later paragraph or list entry that
  opens with a word retiring the document is its status, and a first line that
  already does so is kept. A sentence that only mentions such a word, or a
  wrapped line that begins with one, is not. In spec-guard the retiring words
  are `superseded`, `deprecated`, `rejected`, `archived` and `deferred`;
  `draft` and `proposed` withhold a document but do not retire it, and do not
  win from a later line.

- A section that holds only a bullet list is a history read to its end: the
  last entry that names a status is the status, and a retiring entry anywhere
  still wins. Where the last entry opens with a word that the tool does not
  know, [deliberate-differences](#deliberate-differences) says what each of
  the two tools does. `- Proposed`, `- Accepted` is in force in both tools,
  and `- Accepted`, `- Superseded by ADR-2` is retired. A paragraph beside the
  list makes the section read from its first line. A history is read as
  written oldest first, as adr-tools and MADR append to it, so a list written
  newest first reads as its oldest entry.

- A list marker (`-`, `*` or `+` and a space) and struck text (`~~...~~`) that
  open a value are not part of it: `~~Accepted~~ Superseded by ADR-2` is
  superseded.

## deliberate-differences

**Where spec-graph and spec-guard differ on purpose.**

**Status:** active  
**Check:** `status-history.test.ts` in spec-guard and spec-graph; for the
words `spec-status.test.ts` in spec-guard and `lifecycle-vocabulary.test.ts`
in spec-graph; unchecked: a plain status, such as `accepted`, in a file named
a template, in both, and in spec-guard a value in braces

**These differences between spec-graph and spec-guard are deliberate; any
other is not decided yet, except what a rule in
`docs/rules/document-status.md` says of one tool by its name or leaves to each
tool.** The first is a word a tool does not know, in the last entry of a list
under `## Status`, where no entry retires the document: spec-graph passes over
that entry and reads the last one whose word it knows, and spec-guard, for
which the last entry that opens with any word is the status, keeps the
document in force, as it does for an unknown word everywhere. Its rules then
run, which errs toward checking and never toward a false green. The second is
a template. spec-graph reads no status in a file with the word `template` in
its name (`adr-template.md`, `0000-template.md`) or in a value that offers a
choice (`{proposed | accepted | ...}`), since its status is a placeholder.
spec-guard keeps reading a template file's status, which withholds it where
the placeholder says `proposed` or `superseded`: in spec-guard no status means
in force, and a template's directives are examples, not rules to run. A value
in braces opens with no word, so spec-guard keeps that document in force and
says its status cannot be read, the warning a field left unfilled should
raise. The third is the words: spec-graph knows more of them than spec-guard
for a document that is retired or a draft, such as `obsolete` and `in
progress`, and spec-guard keeps such a document in force on purpose, so that
no rule stops because of a word nobody decided about. `superceded`, the
spelling of adr-tools, is not decided yet.

## status-not-read-by-path

**`ignoreStatus` names documents whose status is not read.**

**Status:** active  
**Check:** `ignore-status.test.ts` in spec-guard and spec-graph; not so in
spec-guard, where a glob with no `/` names a file at any depth, where with
`true` a run still warns of a status it cannot read and `query` still names
the status, and whose `cites` does not read the key

**A repository can say which documents' status is not read.** spec-guard and
spec-graph each take the configuration key `ignoreStatus`: `true` for every
document the tool reads, or an array of globs for the documents whose
repository-relative path one of them matches, each read in the `path` dialect
([dialect-is-named](glob-dialects.md#dialect-is-named)) and against the whole
path, so that one pattern names the same documents in both tools. Neither
takes a pattern that starts with `!`, or the pattern `.`, in this key; each
refuses one, exit `2` with a line that names it. Each could be read in two
ways - `!` as a negation or as a path that matches nothing, `.` as every
Markdown file or as an error - and refusing both keeps every list that both
tools accept naming the same documents. A refusal can be lifted later, where a
meaning once given could not be taken back. A document it names is read as one
that declares no status: what it writes in front matter, a section, a label or
the table is not read for one, and each tool does with it what it does with
any document that writes none: spec-guard keeps it in force, and spec-graph
reads the directory it is in. Left out, or `false`, the key changes nothing.
`ignoreStatus: true` is the key's form of spec-guard's `--ignore-status`,
which executes the directives of every document not in force; the array names
some documents only. spec-graph reads the same key with the same meaning, so
the two tools agree on whose status they read.

The key is for a document format that writes a status nobody maintains.

A template can write `**Status**: Draft` into every document made from it, and
nobody changes the line after that. Reading that `Draft` as anything else
would be a guess at what a team meant, and no longer reading the label would
leave unread every team that does keep one up to date. A repository that knows
its format writes a word nobody changes says so, for the paths where it does;
everywhere else a status is read.

## state-outside-the-tree

**What lives only while work is in flight is kept outside the working tree.**

**Status:** active  
**Check:** spec-harness's `integration/edges.test.ts`, "keeps state under the
git common directory, creating it on demand", and
`integration/given-again.test.ts`; unchecked: where a sandbox is made, and
that nothing is written anywhere else

- State that exists only while work is in flight lives **outside the working
  tree**: an escalation waiting for a person under the git common directory
  (`.git/spec-harness/`), and a sandbox in use, which is a worktree of its
  own, in the system's temporary directory. Only its outcome is written back
  into a document.

  An answer that one tool keeps of another, to give it again while everything
  it was made of reads the same
  ([kept-answers-list-inputs](tool-output.md#kept-answers-list-inputs)), is
  state of the same kind: outside the working tree, removed at any time with
  no answer changing.

## lifecycle-words

**What each status word means in each tool.**

**Status:** active  
**Check:** spec-guard's `spec-status.test.ts`; spec-graph's
`lifecycle-vocabulary.test.ts` and `history.test.ts`; spec-brief's
`corpus.test.ts`, `rules.test.ts` and `schedule.test.ts`

- **These lifecycle words mean the same in every tool that reads them:**

  | status | spec-brief | spec-guard executes assertions | spec-graph |
  | --- | --- | --- | --- |
  | `draft`, `proposed` | `draft` only, by default: a brief not yet active | no | not yet in force |
  | `accepted`, `active` | `active` only, by default: the round in progress | yes | in force |
  | `rejected`, `deprecated`, `superseded` | - | no | retired |
  | `deferred` | a brief set aside: not scheduled, not active | no | retired: absorbs no new work |
  | `archived` | a closed round, frozen | no | **a record, not retired**: depending on it is normal |

  A `deferred` document binds in no tool until it is taken up again.
  spec-guard executes none of its directives, as for `draft`, and lists it
  with the other documents not in force; spec-graph reads it as retired. A
  word that is not in the table can be read by one tool alone, as
  [deliberate-differences](#deliberate-differences) says.

## paused-items-kept

**A paused document keeps its open items.**

**Status:** active  
**Check:** spec-graph's `set-aside.test.ts`

**A document set aside keeps its open items.** spec-graph's
`orphaned-obligation`, which reports the open items a retired document still
holds, does not fire on one whose status is `deferred` or `postponed`: its
work is paused, not dropped, and a deferred brief holds its unticked items on
purpose. The two words stay retired in every other rule, so an item handed to
such a document is still a ghost hand-over and a document resting on it a
stale premise.

## premises-and-goals

**Premises run on every build, goals when a round closes.**

**Status:** active  
**Check:** spec-harness's `integration/premises-cli.test.ts` and
`integration/premises-and-plugin.test.ts`, and `integration/audit.test.ts` for
the goals

A premise a brief asserts (the defect still exists) and a goal it asserts (the
fix is in) are different: premises run on every build with `--ignore-status`
so that a stale brief fails CI; goals run when the round closes. A brief says
which is which by the heading that an assertion stands under; `spec-harness
premises` runs the premises, and `spec-harness audit` the goals.

## status-words-in-english

**Status words are English, except those a repository names itself.**

**Status:** active  
**Check:** spec-guard's `spec-status.test.ts`; spec-graph's
`english-only.test.ts`; spec-brief's `rules.test.ts` and `dialects.test.ts`;
spec-harness's `unit/reader.test.ts`; unchecked: a full-width colon after a
status label

**Status words are English in every tool, except those a repository names
itself.** No tool reads a document's status word or status key in another
language, `狀態` and `状态` among them, nor a full-width colon after a status
label. But spec-brief reads the key and the words that a repository names in
the `status` setting of its configuration, in any language.

A document may be written in any language and writes its status in English:
`status: superseded` in front matter, or `Superseded by ADR-0007` under a `##
Status` heading for the tools that read one. The maintainer chose one
language: a small team keeps one vocabulary up to date, and a heuristic in a
second language is where false positives come from. The table that spec-graph
and spec-guard read before the first `##` heading has the keys `Status` and
`State`. A status in another language is then a word no tool knows, and each
treats it as it treats any such word: spec-guard keeps the document in force,
so no document goes dark by accident.

## record-names-read-once

**A record's name is read in spec-core's `records` alone.**

**Status:** active  
**Check:** `tests/records/`; `cites-names.test.ts` in spec-guard,
`record-names.test.ts` in spec-graph, `records.test.ts` in spec-brief;
`unit/branch.test.ts` in spec-harness, for the ids in a branch's name;
unchecked: a second reader that agrees with spec-core's

- **A record's name is read once, in spec-core.** A slug, a dated name such as
  `2026-12-13-one-grammar-for-record-names`, the reading of a file's stem and
  the citation `[[name]]` are spec-core's `records` module, and every tool
  that reads one reads it through that module: a stem that opens with a date's
  shape is never a number, and a whole slug is never a heading's id.
  spec-harness reads none of them: it finds the ids in a branch's name with
  code of its own, and a test holds that code to the branch names that
  spec-core lists. A tool that reads one differently names the case and its
  reason in the module's conformance vector, or its suite fails ([the
  record](../records/2026-12-13-one-grammar-for-record-names.md)).

## two-human-gates

**A person approves the brief and its archive.**

**Status:** active  
**Check:** unchecked: a reviewer looks for a person's approval of the brief
before the first change to code, and of the pull request that archives it

- **Two human gates**: approving a brief before work starts (its scope and
  what it protects), and approving the archive when it ends. Everything
  between is the agent's.

## rulings-cannot-be-forged

**A ruling comes through a channel an agent cannot use.**

**Status:** active  
**Check:** in spec-harness: `integration/rulings.test.ts`,
`integration/origin.test.ts`, `integration/ruling-origin.test.ts`,
`integration/ruling-brief.test.ts` and `integration/ruling-hook.test.ts`;
`unit/held.test.ts`, for what is read of a row that was signed; unchecked:
that there is no other channel, which no test can show

- A ruling that lifts a protection must arrive through a channel an agent
  cannot impersonate - a signature by a key the agent cannot use, or a review
  on the forge by a different identity. A hash an agent can compute is not a
  signature.

## rule-files-need-a-person

**The forge protects the rule files; CI reads the base branch's rules.**

**Status:** active  
**Check:** unchecked: settings of the forge, which no test can hold; a person
compares them with [Adopting](../adopting.md), and `spec-harness init` prints
what to set

- In a repository where agents write the code, the rule files (ADRs, tool
  configuration, brief protections) are protected by the forge (CODEOWNERS,
  branch rules), and CI checks a change against the **base branch's** rules,
  not the ones the change itself carries. CODEOWNERS is one forge's way, and
  GitLab Free has no Code Owners approval and no required approval rules. The
  requirement, on any forge: nothing reaches the base branch without a person
  merging or approving it, and a person reads every change to a rule file
  before it does - the CI configuration that runs the checks included, since a
  change can remove the job that would fail it. GitHub meets it with
  `CODEOWNERS` and required review from code owners on a protected branch;
  GitLab Premium with Code Owners and *Require approval from code owners*;
  GitLab Free with a protected branch that no one may push to and only
  Maintainers may merge, agents at the Developer role, and *Pipelines must
  succeed*, so that a person merges every change. [Adopting](../adopting.md)
  has the settings for GitHub and GitLab.

## breaking-a-clause-needs-a-record

**A tool that breaks a clause records why.**

**Status:** active  
**Check:** unchecked: for each departure that a check in these documents
names, a reviewer looks for the tool's record of why, and in each AGENTS.md
for the link; not so in the four tools, whose link still leads to the numbered
document these rules came from, and in spec-graph, spec-brief and spec-harness
to its section on names alone, which is here
[full-package-names](tool-releases.md#full-package-names)

Each tool's AGENTS.md links to the family's contract in spec-core - the rules
on [how a tool runs](tool-runs.md), [what it writes](tool-output.md), the
status of documents and [names and releases](tool-releases.md) - instead of
restating it, and a tool that breaks a clause of it records why, in a record
of its own.
