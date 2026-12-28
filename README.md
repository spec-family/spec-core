# spec-core

The shared core of the **spec-\*** tools: how they read paths, patterns and
Markdown the same way, and how their servers speak MCP. Pure TypeScript, no
dependencies, no I/O, copied into each tool byte for byte and verified there
by hash ([copied-and-verified-by-hash](docs/rules/shared-core.md#copied-and-verified-by-hash)).

If you are looking for a tool to run, you want one of the four below. This
repository is where their common ground is written, tested and decided.

## The family

Agents write the code; the tools decide, deterministically, whether it is
right against what the repository's documents say; a person approves the two
things only a person should.

| Tool | The question it answers | Start with |
| --- | --- | --- |
| [spec-brief](https://github.com/spec-family/spec-brief) | Is this round's contract complete? Can these rounds run in parallel without writing the same file? Is this one really done? | `lint`, `matrix`, `schedule`, `archive` |
| [spec-graph](https://github.com/spec-family/spec-graph) | Do the documents agree with each other and with the record they cite - references, lifecycles, open items handed to documents that no longer hold, work marked done without its evidence, commits and paths that are not there? | `check` |
| [spec-guard](https://github.com/spec-family/spec-guard) | Does the code do what the documents assert, and can each assertion actually fail? | `spec-guard`, `query`, `prove` |
| [spec-harness](https://github.com/spec-family/spec-harness) | What does an agent need to start this round, may it touch this file, did it stay inside the lines, and who ruled on the exceptions? | `init`, `context`, `guard`, `audit` |

```text
          goal ─▶ agent drafts briefs ─▶ spec-brief lint / schedule ─▶ person approves
                                                                            │
    spec-harness context ◀──────────────────────────────────────────────────┘
          │  (brief + the documents it cites + rules in force from spec-guard)
          ▼
    agent works in a worktree ── spec-harness guard (hooks) ── escalate ─▶ person rules
          │
          ▼
    spec-harness audit ─▶ spec-brief archive --dry-run ─▶ person approves ─▶ archive
          │
          ▼
    CI, every change: spec-guard (code ↔ docs), spec-graph (docs ↔ docs, commits, paths),
                      spec-brief lint / matrix, spec-harness premises / audit --if-round
```

**The smallest useful install is one tool.** spec-guard alone holds code to
what its documents say. spec-brief alone manages rounds of work and proves parallel waves
cannot collide. `spec-harness init` sets up all four so they agree from the
first day - which directories hold briefs, which statuses retire a document,
which globs mean what.

What the family shares, whatever you install (the rules on [runs](docs/rules/tool-runs.md), [output](docs/rules/tool-output.md), [status](docs/rules/document-status.md) and [releases](docs/rules/tool-releases.md)):

- **One package each, zero runtime dependencies**, no account, no API key, no
  IDE. Node 22 or later.
- **Exit codes that mean something:** `0` clean, `1` found something, `2` the
  result cannot be trusted. Nothing measured is never reported as clean.
- **No model inside.** The agent is the model. A tool's answer is the same
  every time you ask.
- **The document is the record.** No manifest, index or state file in your
  tree.
- **False positives cost more than misses**, and every finding says what to do
  next.

Why five tools and not the eleven once planned: [the record of 2026-09-26](docs/records/2026-09-26-five-tools-not-eleven.md). The family's documentation:

- [Overview](docs/overview.md): which document each tool keeps true, which
  problem each answers, how the family differs from its neighbours, and what
  the tools do not do.
- [Adopting](docs/adopting.md): from one tool to the whole loop, CI on GitHub
  Actions and GitLab CI, and the forge settings for a repository where agents
  write most of the code.
- [Concepts](docs/concepts.md): brief, round, wave, ruling, base and the rest
  of the family's words, each in a sentence or two.
- [Tutorial](docs/tutorial.md): the whole loop in ten steps on a small
  repository, with the output of each.
- [Versions before 1.0](docs/rules/tool-releases.md#version-says-what-changes): what a
  release's number promises about your CI.

## Names

Each tool is on npm under the `@spec-family` scope and installs a command
named without it: `@spec-family/spec-guard` installs `spec-guard`. Until
2026-10-26 the tools were published as `@descent-vtt/<name>`, and
[Adopting](docs/adopting.md#names) says how a project moves to the new
names. The same names without the scope are not this project. On npm,
`spec-harness` is another publisher's package, and `spec-brief`,
`spec-graph`, `spec-guard` and `spec-core` belonged to nobody on
2026-10-07: whoever registers one decides what it runs. spec-core itself is
published under no name; it reaches a tool as a copy.

`npx` fetches and runs the package of whatever name it is given when the
project has none installed, so the family always gives it the full one:
`npx --no-install @spec-family/spec-guard` in a project that installed the
tool, `npx @spec-family/spec-guard` where nothing is installed.
[Adopting](docs/adopting.md#names) has the reasons, and what was measured
([full-package-names](docs/rules/tool-releases.md#full-package-names)).

## Modules

| Module | What it gives | Used by |
| --- | --- | --- |
| `path` | Repository paths that refuse to leave the repository; POSIX arithmetic independent of the host; link destinations. | all |
| `text` | Line tables for `\n`, `\r\n` and `\r`; offset-preserving masks; the **display width** of a string in terminal columns, per grapheme cluster - East Asian Wide and Fullwidth characters and emoji sequences two, marks and joiners none - for lining up a table's columns. | all |
| `pattern` | Globs in three named dialects - `path`, `ripgrep`, `gitignore` - on one non-backtracking automaton, a malformed one refused with a reason (for `docs/**.md`, the two patterns it may have meant: `docs/**/*.md` and `docs/*.md`); a shortest **witness** path two scopes share, less what either protects, or a proof there is none; scope inclusion; each brace **alternative** as it is read, rooted or not and without its leading `./` and slashes; a pattern typed in a subdirectory **rebased** onto the root, brace alternative by alternative (`{/docs,x}` typed in `sub` is `{/docs,sub/x}`); the regex matcher behind spec-graph's `~=`. | all |
| `markdown` | One pass that is exact about code and comments per CommonMark: headings, list items with their extent and checkboxes, the **claims** among them (an item opening with a label such as `` `Implemented` ``), the **commit references** in the prose (`commit "Subject"`, `commit 1a2b3c4`), the item a comment annotates and the name a `@spec-item` gives it, the **rows of a register** kept as a table, links in six forms (a link inside a link is the link, and a definition never interrupts a paragraph, as CommonMark reads them), tables, front matter and word of any that never closes, code and raw-text HTML blocks, each HTML block with its tag, and three masks for three questions. | all |
| `color` | Whether a report draws colour, from `NO_COLOR`, `FORCE_COLOR`, `TERM=dumb`, a terminal and `--color`/`--no-color`, and whether its marks are ASCII, from the tool's own variable, the platform and the terminal - each as the caller read it, as [colour-variables](docs/rules/tool-runs.md#colour-variables) and [marks-asked-one-way](docs/rules/tool-runs.md#marks-asked-one-way) write the rules. | spec-brief, spec-graph, spec-guard, as each moves to it |
| `report` | GitHub workflow commands and their escaping; GitLab Code Quality issues, fingerprinted by a hash the caller gives, in either of the two ways the tools write the key; a SARIF 2.1.0 log with columns, related places, fingerprints and `%SRCROOT%` where given; a finding's message with its hint. | all four, as each moves to it |
| `records` | The names of decision records: a slug, a dated name of a real day, and `whyNotARecordName`, the first rule a text breaks; the one reading of a file's stem (a date's shape is never a number) and of the number its title opens with, whether a file is a named record, the foreign number a whole-slug name takes and the `id` that takes it back, and `[[name]]` citations under a template, each answered as a citation, a malformed attempt with its reason, or prose. A conformance vector every tool's suite runs over. | spec-guard, spec-graph, spec-harness, spec-brief, from round 31 |
| `jsonrpc` | MCP over JSON-RPC 2.0 without an SDK: both protocol eras (the `initialize` handshake through 2025-11-25, and 2026-07-28), tools, resources, prompts, line framing with cancellation. | spec-guard, spec-harness |

```ts
import { compileGlob, globWitness } from './vendor/spec-core/pattern/index.js';

const mine = compileGlob('src/**', { dialect: 'path', caseSensitive: true });
const theirs = compileGlob('**/*.ts', { dialect: 'path', caseSensitive: true });
const schema = compileGlob('src/db/schema.ts', { dialect: 'path', caseSensitive: true, literal: 'file' });

globWitness([mine, theirs]);           // { kind: 'found', path: 'src/.ts' }
globWitness([mine, theirs], [schema]); // still found: only the schema is protected
```

## Using a module in a tool

```bash
# in spec-core
node scripts/vendor.mjs --into ../spec-brief --modules pattern,markdown
node scripts/vendor.mjs --check ../spec-brief
```

The first copies the modules (and the modules they import) into
`src/vendor/spec-core/` and writes `VENDOR.json` with the commit and a SHA-256
per file. The tool keeps a test that recomputes those hashes, excludes
`src/vendor/**` from its own mutation runs and coverage, and commits the copy
as an ordinary diff.

The second compares the tool's copy with its record and with spec-core as it
is now. It names each file edited or missing in the tool, each file changed,
added or removed in spec-core since the copy, a module the tool has not
copied that one it copied may import, and a module spec-core no longer has;
then the `--into` command that copies the tool's modules again. It exits 0
when the copy matches, 1 for a difference, and 2 for arguments it cannot
read or a directory with no `VENDOR.json`.
`.github/workflows/vendor-check.yml` runs it against each tool's main every
Monday and fails for a copy that has fallen behind.

## Rules

What is decided here stands as named rules in `docs/rules/`, one document a
topic, and those are in force. The decisions whose reasons still matter are in
`docs/records/`, by date.

| Topic | What its rules decide |
| --- | --- |
| [The shared core](docs/rules/shared-core.md) | One core, pure and total, copied into each tool and verified by hash |
| [Glob dialects](docs/rules/glob-dialects.md) | Three named dialects on one automaton |
| [Reading Markdown](docs/rules/markdown-reading.md) | Exact about code and comments, and simple about the rest |
| [How a tool runs](docs/rules/tool-runs.md) | Exit codes, input and options that are refused, no prompts and no network |
| [What a tool writes](docs/rules/tool-output.md) | Findings and hints, severities, the JSON envelope, versions of a format |
| [Documents and their status](docs/rules/document-status.md) | Where a status is read, what each word means, and what needs a person |
| [Names, documents and releases](docs/rules/tool-releases.md) | Package names, the shared guides, what a version says before 1.0, what 1.0 takes |
| [Tests and toolchain](docs/rules/tests-and-toolchain.md) | Verified against something outside the code, and latest is not newest |
| [The mutation gate](docs/rules/mutation-gate.md) | Which mutants a pull request and the weekly full run answer for |

Until 2026-12-28 these decisions were ten numbered documents, and a text
written before that may still name one by its number, as the tools' published
changelogs do. [This table](https://github.com/spec-family/spec-core/blob/15d6e8d2a5920c3f271f294b757a4b71e6f7b15d/docs/reconciliation.md)
says where each section of them went. Its links show the rules as they stood on
that day, so look up what holds now in `docs/rules/`, by the rule's name.
[The documents themselves](https://github.com/spec-family/spec-core/blob/15d6e8d2a5920c3f271f294b757a4b71e6f7b15d/docs/adr/README.md)
can be read at the same commit.

## Security

Report a vulnerability privately through the Security tab; [SECURITY.md](SECURITY.md) says how, and where fixes ship.

## License

MIT
