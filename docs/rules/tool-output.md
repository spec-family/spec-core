# What a tool writes

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## finding-and-hint

**One defect, one finding, with a hint that names the next action.**

**Status:** active  
**Check:** `envelope.test.ts`, `annotations.test.ts` and `cites.test.ts` in
spec-guard; `report.test.ts` and `report-formats.test.ts` in spec-graph;
`report.test.ts` in spec-brief; `unit/audit.test.ts` and
`unit/formats.test.ts` in spec-harness; unchecked: that one defect is one
finding, and the hint in spec-graph's JSON; not so in spec-brief, where some
findings have no hint, and in spec-guard, whose SARIF and text report of a run
and of `prove` leave most hints out

- A finding has a rule id, a severity, a place (file, line, column where there
  is one), a message, and a **hint that names the next action**. One defect is
  one finding.

## format-versions

**A document in a tool's own JSON form carries the version of that form.**

**Status:** active  
**Check:** `envelope.test.ts`, `sarif.test.ts` and each command's own test in
spec-guard; `report.test.ts`, `report-formats.test.ts`, `cli.test.ts` and
`diff.test.ts` in spec-graph; `report.test.ts` in spec-brief;
`integration/guard.test.ts` and `unit/formats.test.ts` in spec-harness;
unchecked: that the number moves when a field goes or is renamed; not so in
spec-brief's `archive` and `unarchive`, which offer only text and JSON

- Every JSON document that a command writes in a form of the tool's own
  carries a format version, and a change that removes or renames a field bumps
  it. SARIF has a version of its own; GitLab's Code Quality and GitHub's
  commands have none. Where findings have places, SARIF 2.1.0, GitHub
  annotations and GitLab Code Quality are offered, so the family is not
  GitHub-only.

## stable-fingerprints

**A fingerprint names what a finding is about, never its words or line.**

**Status:** active  
**Check:** `tests/report.test.ts`, "GitLab Code Quality";
`annotations.test.ts`, `cites.test.ts`, `claims-report.test.ts` and
`spec-status.test.ts` in spec-guard; `report.test.ts` in spec-graph and
spec-brief; `unit/formats.test.ts` in spec-harness; not so in spec-guard and
spec-harness for the findings that are told apart by the sentence that
describes a rule, nor in spec-guard for a note of `prove`, which is `minor`,
and for `critical` in cases that its reference does not name

- **A GitLab Code Quality issue stays the same issue while its finding does.**
  Its `fingerprint` is the SHA-256 of the finding's identity - the rule, the
  file (or the document's id, which outlives a rename), and the subject the
  finding is about: a brief id, a symbol, a pair of briefs, a target - with
  the occurrence index added for the second and later findings that share one
  identity. Never the message, the hint or the line: GitLab tells a new issue
  from one it has seen by the fingerprint, and a reworded message or a moved
  line would show as one problem fixed and another found. When the file that a
  finding names is renamed, its issue closes and a new one opens, except in
  spec-graph where a number or an `id` of its own names the document. When one
  of several findings alike is fixed, the issue that closes is the last of
  them. `severity` is `major` for an error, `minor` for a warning and `info`
  for a note; `critical` and `blocker` are for the cases a tool's reference
  documents name - in spec-guard a failing assertion, a rule that survived
  `prove`, a ghost citation and a stale one under `--strict`; in spec-graph an
  error that is one without `--strict`. The `description` holds the hint, the
  next action, after the message. A tool that does otherwise has a defect to
  fix, not a dialect.

## one-json-envelope

**A tool's own JSON documents open with the same fields.**

**Status:** active  
**Check:** `envelope.test.ts`, `reporter.test.ts`, `prove.test.ts`,
`cites.test.ts` and `claims-report.test.ts` in spec-guard; `report.test.ts`
and `cli.test.ts` in spec-graph; `report.test.ts` and `cli.test.ts` in
spec-brief; `integration/guard.test.ts` and `integration/audit.test.ts` in
spec-harness; not so in spec-guard, where `cites` and `claims` count in their
own words, some findings are not under `findings`, `--print-baseline` answers
in text, and `ok` is `true` where a pattern matches no file, though the run
fails; in spec-graph, where `ok` is `true` when `--max-warnings` fails the
run, and what `--ratchet` fails for is not under `findings`; in spec-harness,
where `audit` and `premises` have no `summary` and `probe` can answer in text;
in spec-brief's `archive` and `unarchive`; in spec-brief and spec-harness,
whose commands share one `schemaVersion`; nor in spec-guard, spec-graph and
spec-brief where the folder they take as their root lies below the
repository's: `file` then starts at that folder

`version` alone would mean the tool in one document and the format in another,
so each has a name of its own. Every JSON document a command writes for a
script - `--format json`, spec-guard's `--json` - is one shape:

```json
{
  "tool": "spec-guard",
  "toolVersion": "0.39.0",
  "schemaVersion": 2,
  "command": "check",
  "ok": false,
  "summary": { "errors": 1, "warnings": 0, "notes": 0 },
  "findings": [
    {
      "rule": "assert-absence",
      "severity": "error",
      "message": "\"legacyClient\" must not appear in src/billing: expected no matches, found 2",
      "hint": "fix the code, or the rule if the decision it records has changed",
      "file": "docs/adr/0003-billing.md",
      "line": 12,
      "column": 1
    }
  ]
}
```

- `tool` is the command's name, without the scope; `toolVersion` the release's
  version, as its `package.json` gives it; `schemaVersion` an integer, the
  version of this command's document, which a field removed, renamed or given
  another meaning moves and a field added does not. Each command's document is
  versioned on its own.

- `command` names the command that wrote the document, in a tool that has more
  than one; spec-guard's run, which takes no command word, writes `check`.

- `ok` is whether the run passed: with warnings and notes alone it is `true`,
  unless an option such as `--strict` fails the run. `summary` counts the
  findings by severity, and `findings` holds one entry for each defect
  ([finding-and-hint](#finding-and-hint)).

- A finding has `rule`, `severity`, `message` and `hint`, and its place, as
  far as it has one: `file`, repository-relative POSIX, and `line`, from 1,
  with `column`, `endLine` and `endColumn` where the tool has them. A finding
  that has no hint yet leaves the field out rather than writing an empty one,
  and is a defect to fix by [finding-and-hint](#finding-and-hint).

- Whatever else a tool says of a finding is a field of its own beside these,
  as spec-brief's `brief` and spec-graph's `related` are; whatever else a
  document holds is a field of its own beside `findings`, as spec-graph's
  `files` and spec-guard's passing assertions are.

- A document that holds no findings, such as spec-graph's graph export or
  spec-guard's `query`, carries `tool`, `toolVersion`, `schemaVersion` and
  `command`, and the rest is its own.

The envelope is not SARIF, which has its own schema and names the tool in
`tool.driver`, nor GitLab's Code Quality array or GitHub's workflow commands,
whose shapes are the forge's; not a file a tool writes to read back itself,
such as spec-graph's baseline, which keeps the version key that its tool gives
it, or a kept answer; and not yet the `structuredContent` of every MCP
server's answer (the todo `structured-content-in-the-envelope`).

## severity-words

**`error`, `warning`, `note`; `warn` reads as `warning`, `info` as `note`.**

**Status:** active  
**Check:** `family-aliases.test.ts` and `report.test.ts` in spec-graph;
`config.test.ts` and `cli.test.ts` in spec-brief; `envelope.test.ts` and
`annotations.test.ts` in spec-guard; `unit/workspace.test.ts` and
`unit/formats.test.ts` in spec-harness; not so in spec-graph, whose help,
reference, text and Markdown reports write `warn` and `info`, nor in
spec-brief for the severity that a plugin gives, nor in spec-brief and
spec-harness, whose help and reference write `pretty`

- **The severity words are `error`, `warning` and `note`, and a tool that
  reads a severity takes `warn` and `info` for two of them.**

  The family's words are SARIF's, in what a tool writes and wherever it reads
  a severity - a configuration's `rules` or `severities`, an option - and
  there it takes `warn` as `warning` and `info` as `note` too, beside `off`
  where it takes `off`. So the same words work in both tools that read a
  severity, spec-graph and spec-brief; spec-guard and spec-harness have no
  setting for it. A tool's output maps them one way: SARIF `error`, `warning`,
  `note`; GitHub's workflow commands `error`, `warning`, `notice`; GitLab
  `major`, `minor`, `info`, and `critical` in the cases of
  [stable-fingerprints](#stable-fingerprints). The text format is named
  `human`, and every tool takes `pretty` for it. Both names stay accepted; a
  tool's help and reference write `human`.

## tools-talk-through-clis

**One tool reads another's JSON, and runs its code only as a plugin.**

**Status:** active  
**Check:** unchecked: in each tool, a reviewer looks for an `import`, an
`import()` or a `require` under `src/` that names a package of the family, and
for one under `dependencies` in `package.json`; in spec-harness, also for a
tool that is started anywhere but in `src/siblings.ts`

- **Tools talk through their CLIs.** One tool reads another's versioned JSON;
  none imports another's package. A plugin is no such import: spec-brief loads
  the modules that a repository names under `plugins` in its
  `.spec-brief.json`, and spec-harness ships one. Shared code arrives only
  through spec-core copies
  ([copied-and-verified-by-hash](shared-core.md#copied-and-verified-by-hash)).
  Each tool can be released and pinned on its own, and dropped where no other
  needs it: spec-harness needs spec-brief.

## kept-answers-list-inputs

**An answer is reused only where everything it was made of reads the same.**

**Status:** active  
**Check:** `integration/given-again.test.ts` in spec-harness; `inputs.test.ts`
in spec-brief; unchecked: what a kept ruling needs, for no tool keeps one
today

- **A tool may give another's answer again without starting it, where that
  answer named everything it was made of and each reads the same.** On Windows
  a start of Node is most of what a tool costs, and spec-harness needs
  spec-brief's list of briefs before every write. An answer that may be kept
  lists, in the versioned JSON, every input it was read from: each file with a
  digest of its bytes, each directory whose entries were listed, with the
  entries, and the version of the tool that answers; where that tool asked git
  which files there are, what git read for that answer too, the index and each
  ignore file that bears on it, or the answer says it is not to be kept. Today
  spec-brief's `list` writes such a list, and spec-harness's hook for Claude
  Code keeps that answer; every other answer is asked for each time. The tool
  that asked may keep that answer and its list as state of its own
  ([state-outside-the-tree](document-status.md#state-outside-the-tree)), and
  give it again only when every input on the list reads as listed. An input it
  cannot read, one that reads otherwise, a list that names nothing, an answer
  that names no list, and any doubt, start the other tool: a kept answer may
  make a check quicker and never different. Nothing is imported, and the list
  is held to what the answering tool read by that tool's own tests, so a
  reader never guesses what it read. An answer a person's signature stands
  behind, a ruling, is kept only with the commit it was verified at and the
  bytes of the signers file in its list.
