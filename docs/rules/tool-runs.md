# How a tool runs

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## three-exit-codes

**0 clean, 1 found something, 2 cannot be trusted.**

**Status:** active  
**Check:** each tool: `cli.test.ts` in guard, graph and brief,
`integration/cli.test.ts` in harness; a configuration that did not load, in
guard: `config.test.ts`; a directory that does not exist:
`refused-inputs.test.ts` in guard, `cli-refusals.test.ts` in graph

- **Exit codes.** `0` the run was clean. `1` it found something, or refused an
  action. `2` its result cannot be trusted: a configuration that did not load,
  an unknown key, a directory that does not exist, a question it could not
  decide. A tool never falls back to defaults and reports clean.

## unexpected-error-exits-two

**A run that ends on an error no code names is exit 2 with a stack.**

**Status:** active  
**Check:** each tool: `cli-contracts.test.ts` in guard, `cli.test.ts` in graph
and brief, `integration/cli.test.ts` in harness; the launcher: `e2e.test.ts`
in guard, `bin.test.ts` in graph and brief

**An error a tool did not expect is `2`.** A run that ends on an error none of
the tool's code names - a defect, a stream that refused a write, a value it
never checked - has a result that cannot be trusted, and the tool says so
itself: `<tool>: unexpected error:` and the stack on stderr, so that a report
of it can be acted on, nothing on stdout for it, where a script reads a
document, and exit `2`. Left to Node, an uncaught error is the stack and exit
`1`, which [three-exit-codes](#three-exit-codes) reads as "it found
something", and a pipeline that lets `1` through while a tool is adopted
([Adopting](../adopting.md#ci)) lets the crash through with it.

The error is caught in the command line's entry point, which is given its
streams, so a test holds it in process. What nothing awaits - a stream's
`error` event, such as a pipe its reader closed, a timer's callback in a
session that stays open - never reaches that function, and the launcher, which
owns the process, answers it the same way. A hook is no exception: `2` is what
makes an agent's host hold the write spec-harness's guard could not check. A
command that stays open answers the failure of one request or one run as its
own documents say, and ends this way only when the command itself cannot go
on.

## foreseen-error-in-one-line

**A foreseen exit 2 is one line, no stack.**

**Status:** active  
**Check:** each tool: `cli-contracts.test.ts` in guard, `cli.test.ts` in graph
and brief, `integration/cli.test.ts` in harness; the launcher: `e2e.test.ts`
in guard, `bin.test.ts` in graph and brief; unchecked: a launcher whose stream
fails for another reason, a full disk; not so in spec-graph, where some
refusals take two or three lines

**An exit `2` a tool could foresee says so in a line.** `unexpected error:`
and a stack are for an error none of the tool's code names, so that a report
of a defect can be acted on. A reader that closes a tool's output is no
defect: `| head` does it every day, and the stack sent a person looking for
one.

Each tool prints one line and no stack,

```text
<tool>: stdout was closed before all of the output was written
```

and exits `2`: the answer did not arrive, and the part of a document a script
was handed is not the document. The exit code is not `0`, which would say the
answer was given, nor `1`, which is a finding.

The failed write is `EPIPE`: Node ignores the signal a closed pipe sends on
Linux and macOS, and reports the error instead. Its own streams never throw it
where it is awaited. They report it as an `error` event, which only the
launcher can answer, in every case measured on Windows and in each tool's
tests of its launcher on Linux and macOS, behind a shell's pipe as behind a
parent process's. The entry point answers in the same words where a caller's
own stream does throw it. The error is read by its code, which is enough while
a tool writes to no pipe but stdout and stderr; one that comes to write to
another, a child's input, must tell them apart before it says "stdout". When
stderr is the stream that closed there is nowhere left to say anything:
nothing is written, to stdout either, and the exit is still `2`. A write that
fails for any other reason, a full disk, keeps `unexpected error:` and its
stack. An output smaller than the pipe is written whole before its reader
leaves, and that run ends as it would have.

The same goes for an error a tool raises itself with a message written for a
person, such as a git command that failed or a value in the environment no
date can be made of: it is that message on one line, `<tool>: <message>`, and
exit `2`. The stack is kept for what nothing named.

## empty-input-refused

**An input that is set and names nothing is refused.**

**Status:** active  
**Check:** each tool: `refused-inputs.test.ts` in guard,
`cli-refusals.test.ts` in graph, `cli.test.ts` in brief, `unit/usage.test.ts`
in harness; a number out of range, in graph: `cli-options.test.ts`; a
configuration that is a directory: `config.test.ts` in guard,
`integration/cli.test.ts` in harness; an argument the server does not take:
`query.test.ts` in guard; a variable that is off for `0`, `false` and empty:
`report.test.ts` in graph; not so in spec-guard under `--engine auto`, which
says nothing of a `SPEC_GUARD_RG` that does not run, nor in spec-graph, where
some refusals take two or three lines

**An input that is set and names nothing is refused.**

A value that names nothing is most often a variable that was not set where the
command was written, `--root "$DIR"`, and the pipeline that wrote it is the
one that cannot see the difference.

Each is exit `2` and one line that names the option or the variable, what it
holds and what to do:

- an option that takes a value, given an empty one - whitespace alone too,
  where the value is a name, an id, a path, a pattern or a number - unless
  emptiness means something for that option and its documentation says so, as
  spec-guard's `--exclude=` clears a list;

- an argument a command does not take, and a value given to an option that
  takes none;

- a path that is not what the option needs: a root that is a file, a root that
  is not there and that the command does not make, a configuration that is a
  directory;

- a list that names nothing, `","`;

- a number outside what the option documents;

- a tool's own environment variable set to something the tool cannot use,
  refused by the run that reads it: a run that never reads the variable is not
  stopped by it.

Asked for and not delivered is a refusal as well: a run told to use one
engine, one file or one date does not answer with another. A variable of the
family's own that turns something on is off for `0`, `false` and empty, and is
documented where its option is.

## colour-variables

**`NO_COLOR`, `FORCE_COLOR`, `CI` and `TERM` are read one way.**

**Status:** active  
**Check:** `tests/color.test.ts`, "colour"; that a tool reads them so:
`reporter.test.ts` in guard, `report.test.ts` in graph, `cli.test.ts` in
brief; unchecked: `CI` in guard and brief

What is not the family's own stays lenient. `NO_COLOR`, `FORCE_COLOR`, `CI`,
`TERM` and the terminal's own variables are conventions that other programs
set, and a value a tool does not know is no reason to stop a run. The tools
read them one way all the same:

- `NO_COLOR` set to anything turns colour off, as its specification has it,
  and wins over `FORCE_COLOR`;

- `FORCE_COLOR` turns colour off for exactly `0` and exactly `false`, on a
  terminal too, and any other value forces it on;

- either of the two set to nothing is as unset;

- `TERM=dumb` turns colour off unless colour is forced. It is the terminal
  saying it draws none, Node answers it the same way (`getColorDepth({ TERM:
  'dumb' })` is 1 on 24.18.1, and 4 with `FORCE_COLOR=1` beside it), and
  escapes written to such a terminal are wrong;

- `CI` decides nothing about colour.

The family's reading of `FORCE_COLOR` is not Node's, and is not meant to be.
On Node 24.18.1 `getColorDepth` gives colour for `1`, `true`, `2`, `3` and the
empty string, and none for any other value, `FALSE`, `no` and `yes` among
them; and with `FORCE_COLOR=1` beside `NO_COLOR=1` it gives colour. The family
keeps `NO_COLOR` first, an empty value as unset and a value it does not know
as a request for colour, and takes from Node and from `supports-color` the one
spelling of off that both read.

## unmatched-pattern-refused

**An unmatched pattern among several is named, and most commands refuse it.**

**Status:** active  
**Check:** spec-guard's `unmatched-specs.test.ts`; for `--family`,
spec-graph's `cli-unread.test.ts`; not so in spec-graph's `check`, `graph` and
`query`, which say nothing of a pattern of documents that matches none beside
others that do

**A pattern among several that matches no file is refused.**

In spec-guard a run, `prove`, `impact` and `query` refuse each such pattern by
name, exit `2`. `--allow-empty` lets a run, `prove` and `impact` through, and
the pattern is still named; a session that waits for files, `--watch` and the
server, carries on and says which pattern it is; and a document a script reads
carries the patterns. spec-graph says a `--family` that has no document,
beside ones that have, with a note, and goes on, unless the name is a mistyped
one: [mistyped-family-refused](#mistyped-family-refused).

**`cites` names such a pattern, and a strict check fails for it.**
spec-guard's `cites` names a pattern that matches no file beside others that
do, on stderr and in the document a script reads, and under `--strict` exits
`1` where its families are read off the specs, as it does there when no
pattern matched at all. Each pattern is held to what the list is held to, by
the command's own rule: where `cites` is given its families by name, no spec
at all is no failure, and one pattern of several is named and no more
(spec-family/spec-guard#51).

## no-option-taken-falsely

**An option that would say what is not so is refused.**

**Status:** active  
**Check:** each tool: `cli.test.ts` in brief and guard, `cli-refusals.test.ts`
and `cli-unread.test.ts` in graph, `unit/usage.test.ts` in harness; not so in
spec-guard's `mcp`, which refuses `--no-color`

**An option is refused where taking it would say what is not so.**
spec-brief's `init --strict` tells its reader that something was strict, and
`init --config team.json` that a configuration was written there, so each is
refused, as an option that means nothing to a command is in every tool. An
option that asks a command to leave out what it never does asks for what is
already so, and is taken: `--no-color` by a command that prints none, and by
spec-brief's `init` `--no-git` and `--no-config`, since it asks git nothing
and opens no configuration. A script passes such an option to every command it
runs. Two things of which one would go unread are refused together: `--config`
beside `--no-config`, and an argument beside the option that names the same
thing.

## hook-line-holds-no-write

**A wrong line of Claude Code's hook is exit 0 and holds no write.**

**Status:** active  
**Check:** spec-harness's `integration/released-lines.test.ts`

**Claude Code's hook says what is wrong with its own line with `0`, and holds
no write for it.** A hook exits `2` for a write its guard could not check:
[unexpected-error-exits-two](#unexpected-error-exits-two). What is wrong with
the line that starts Claude Code's hook - a line it cannot read, a `--root` on
it that is no directory - is one line to the person (`systemMessage`) and exit
`0`. That line is in a settings file, and `2` from it holds every write of the
session, the one that mends the line among them; so does `1` where its entry
sets `onFailure: "block"`. A brief the line names that is not one is a write
the guard cannot check, and is `2`. git's hook is not read this way: a line it
cannot read is exit `2`, which stops one commit.

## marks-asked-one-way

**On Windows, marks are ASCII unless asked for or the terminal draws them.**

**Status:** active  
**Check:** `tests/color.test.ts`, "ASCII marks"; `--ascii` and `--no-ascii`:
`ascii-report.test.ts` and `cli.test.ts` in guard, `cli-options.test.ts` and
`cli-unread.test.ts` in graph; `TERM`: `reporter-contracts.test.ts` in guard,
unchecked in graph; `--no-ascii` over the variable: `refused-inputs.test.ts`
in guard; not so in spec-guard's `mcp`, which refuses `--ascii`

**`TERM` is no sign of a terminal that draws.** A tool whose report has marks
beyond ASCII draws them on Windows where `WT_SESSION` or `TERM_PROGRAM` is set
to something, and in ASCII otherwise; `TERM` decides nothing there. Git for
Windows sets it for everything it starts, and the Cygwin and MSYS2 runtimes
for every program built on them, by the version of Windows and not by what the
output is drawn on; spec-guard's [document on its
configuration](https://github.com/spec-family/spec-guard/blob/fb0f6b870ff036e90da22e288e0da593c341bbb5/docs/adr/0014-configuration-and-watch.md#amended-2026-10-11-term-is-no-sign-of-a-terminal-that-draws-the-marks)
has the sources as read. spec-graph and spec-guard read it so. It is
`TERM=dumb`, for colour, that the tools still read.

**The marks of a report are asked for one way.** `--ascii` draws the ASCII
marks and `--no-ascii` the others, on any platform, in spec-graph and
spec-guard; either wins over the tool's variable (`SPEC_GRAPH_ASCII`,
`SPEC_GUARD_ASCII`: off for empty, `0` and `false`, and asking for ASCII
only), which wins over what the terminal says of itself. A command that draws
no mark takes `--ascii`, which is true of what it writes, and refuses
`--no-ascii`, which is not, as each takes `--no-color` and refuses `--color`;
the two together are refused (spec-family/spec-graph#85,
spec-family/spec-guard#55).

## mistyped-family-refused

**A list of families that mistypes one is refused.**

**Status:** active  
**Check:** spec-graph's `cli-unread.test.ts`

**A list of families that mistypes one is refused, and a name before its first
document is not.**

A citation of a family no document here belongs to is prose to spec-graph,
with a list or without one, so a name on the list that has no document costs
the check nothing by itself: a family listed before its first document, and a
run over part of a repository with the whole list, read what they would read
with no list, and are said in a note. The list costs a finding where it also
leaves out a family the documents do belong to: `RFCS` written for `RFC` would
turn the corpus's exit `1` into `0`. There the check stops, exit `2`, and
names both. A refusal follows what an input costs the answer, not only that it
names nothing.

## opposites-refused-together

**An option beside its opposite is refused.**

**Status:** active  
**Check:** spec-guard's `opposites.test.ts`; spec-graph's
`cli-options.test.ts`; spec-brief's `cli.test.ts`

**An option beside its own opposite is refused, in every tool that has one.**

Each pair is exit `2` and one line that names both, in either order.
spec-graph, spec-guard and spec-brief have such pairs; spec-harness has no
option with an opposite. The same option twice is that option once, and an
opposite alone wins over a configuration, the environment and the terminal.

## one-value-per-option

**A one-value option given two different values is refused.**

**Status:** active  
**Check:** each tool: `two-values.test.ts` in guard, `cli-unread.test.ts` in
graph, `cli.test.ts` in brief, `integration/cli.test.ts` in harness

**An option that takes one value is given one.**

Every tool refuses two values that differ: exit `2`, one line that names both.
Two values are compared as each is read, not as it is written, so `--root .`
beside `--root ./` names one directory, asks one thing and is taken once. An
option that adds to a list each time it is given still does; a list written in
one value is one value.

**On Windows a drive letter names its volume in either case.** Two values of a
path option are compared as each is resolved, without asking the disk; on
Windows a drive letter's case is no difference, so `--root C:\x` beside
`--root c:\x` is one directory. Microsoft's *Naming Files, Paths, and
Namespaces* (learn.microsoft.com, *Naming Conventions*, read 2026-10-19) says
drive letters are case-insensitive, `D:\` and `d:\` naming the same volume, so
on Windows each tool folds the case of a drive letter before it compares two
such values. The rest of the path is compared as resolved: Microsoft's page
says NTFS can be made to tell names apart by case, so whether two names are
one directory is the disk's to say, not the line's. A repository-relative path
is compared case-sensitively on every host.

## wrong-line-before-help

**A line wrong by itself is refused, `--help` on it or not.**

**Status:** active  
**Check:** each tool: `two-values.test.ts` in guard, `cli-options.test.ts` in
graph, `cli.test.ts` in brief, `integration/cli.test.ts` in harness;
unchecked: an empty value beside `--help` in guard, which is answered today

**A wrong command line is refused with `--help` or `--version` on it.** Each
of the four tools refuses an option it does not know beside `--help`, exit
`2`, so a line that is wrong by itself in any other way is refused there too.
What only the disk can tell, and what a command still needs, may be answered
with the help.

`--help` beside `--version` asks for two answers of which one would go unread.
It is refused, exit `2`, with a line that names both.

## nothing-measured-is-said

**A check that read nothing says so, and `--strict` refuses.**

**Status:** active  
**Check:** spec-guard's `empty-scope.test.ts` and `spec-status.test.ts`,
spec-graph's `cli-unread.test.ts`, spec-harness's
`integration/premises-cli.test.ts`, case by case; unchecked: a new check; not
so in spec-brief's `lint`, `matrix` and `schedule`, which pass under
`--strict` with no brief

- **Nothing measured is not clean.** A check that inspected nothing - an empty
  scope, a diff that was never read, a base equal to the head - says so, and
  under `--strict` refuses.

## large-file-named-not-read

**A file over 20 MiB is named, not read.**

**Status:** active  
**Check:** spec-guard's `too-large.test.ts`; spec-graph's `left-out.test.ts`;
unchecked in spec-brief and spec-harness, whose sources have no such limit

**A file over 20 MiB is named, not read.** A tool reading the files a pattern
or a directory gives it reads none larger than 20 MiB, 20 × 1,024 × 1,024
bytes, and names each it left out: in the JSON document a script reads, in a
list of what was skipped with the reason, and in the text report as a note.
Such a file is never counted as read, so its findings are not reported clean.

Each tool keeps the number in its own source for now; spec-core exports none
(the maintainer's decision of 2026-11-12).

## no-prompts-no-network

**No prompt, no network, no model.**

**Status:** active  
**Check:** unchecked: a reviewer looks for a new import or endpoint

- **No prompts, no network, no model.** A tool runs unattended in CI and under
  an agent. None calls an LLM: the agent is the LLM, and a tool's answers must
  be the same every time.

## git-is-read-only

**Tools read git; only the harness makes temporary worktrees.**

**Status:** active  
**Check:** spec-brief's `io.test.ts`, "real git"; spec-harness's
`integration/sandbox.test.ts`, "a worktree, whatever ends its job"; unchecked
in spec-graph and spec-guard

- spec-brief, spec-graph and spec-guard **read git and never write it**.

- spec-harness may create **temporary worktrees** to run an agent or a probe
  in isolation. It always removes them, including on interruption, and it
  **never touches the user's own working tree**: a failed round is discarded
  by discarding its worktree.
