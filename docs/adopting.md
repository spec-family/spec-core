# Adopting the spec-* tools

Start with the smallest set that answers a question you already have. Each
tool is one package with no dependencies; adding the next one later changes
nothing about the first.

| You want to... | Install | Run in CI |
| --- | --- | --- |
| keep code honest to what its Markdown says: specifications, ADRs, READMEs, agent instructions | `@spec-family/spec-guard` | `spec-guard` |
| keep the documents consistent with each other | `@spec-family/spec-graph` | `spec-graph check` |
| run rounds of work from briefs, some in parallel | `@spec-family/spec-brief` | `spec-brief lint`, `spec-brief matrix` |
| let agents run those rounds inside the lines | all of the above and `@spec-family/spec-harness` | the above, `spec-harness premises` and `spec-harness audit --if-round --require-measured`, plus `spec-harness init --write` once |

The [overview](overview.md#which-problem-which-tool) goes from the problem
you have to the tool and the rule that answers it, document by document.

Node 22 or later, whatever language the repository is written in. A
repository with no JavaScript of its own, such as a .NET solution, keeps a
`package.json` with `"private": true` and the tools as its only
`devDependencies`, commits the lockfile, and ignores `node_modules/`.

The documents may be written in any language, with the status in English -
`status: accepted` in front matter, or `Accepted` under a `## Status`
heading - which is the one set of status words for the tools that read one
([status-words-in-english](rules/document-status.md#status-words-in-english)); a brief
has [four words of its own](concepts.md#brief).

Give `npx` the package's full name, and `--no-install` wherever the project
has installed the tool: `npx --no-install @spec-family/spec-guard`. The
command's name alone is not this project's on npm; [Names](#names) has what
that costs and what was measured.

The tools install and run the same under npm 10, 11 and 12. Each is one
package with no dependencies and no install script, so npm 12, which runs a
dependency's install script only where `allowScripts` in `package.json` names
the package, blocks nothing of theirs and asks you to approve nothing. Under
npm 12, `npx` writes two `npm notice run` lines to stderr before a tool
starts; what the tool prints, in every `--format`, is on stdout as before.

The words these pages use - brief, round, wave, ruling, base - are defined in
[concepts](concepts.md), and the [tutorial](tutorial.md) runs the whole loop
on a small repository, with the output of every step.

## The whole loop, once

```bash
npm install --save-dev @spec-family/spec-brief @spec-family/spec-guard @spec-family/spec-graph @spec-family/spec-harness
npx --no-install @spec-family/spec-harness init            # read the plan
npx --no-install @spec-family/spec-harness init --write    # apply it
```

`init` makes the tools agree from the first day: spec-brief's brief and
archive directories, spec-graph reading the archive as history (an archived
brief is a record, not a retired decision), the base branch rounds are
measured from, the Claude Code hooks and MCP server. It merges into files you
have and changes nothing until `--write`.

## Where else the tools run

The same commands run from four other places, each a thin layer over the
packages above:

- **[spec-family/action](https://github.com/spec-family/action)**, a GitHub
  Action that runs one tool's command at the release you name, with no
  install of your own, annotates the pull request and can write SARIF for
  code scanning. It exits as the tool does.
- **[The Spec Kit extension](https://github.com/spec-family/spec-kit-extension)**,
  which gives a Spec Kit project the configuration and the CI job below and
  has its agent run the checks after `tasks` and `implement`
  ([Spec Kit and OpenSpec](#spec-kit-and-openspec)).
- **Two MCP servers**, for an agent that should ask before it writes:
  `spec-guard mcp` answers which rules are in force for a path
  ([spec-guard's reference](https://github.com/spec-family/spec-guard/blob/main/docs/reference/query-and-mcp.md)),
  and spec-harness's server starts a round, checks a path against the brief
  and asks a person for a ruling
  ([spec-harness's reference](https://github.com/spec-family/spec-harness/blob/main/docs/reference/mcp.md)).
  Both are listed in the official MCP Registry, as
  `io.github.spec-family/spec-guard` and `io.github.spec-family/spec-harness`;
  `spec-harness init` registers its own in `.mcp.json`.
- **The Claude Code plugin**, spec-harness's skills, guard hooks and server
  in one install, `/plugin marketplace add spec-family/spec-harness` and then
  `/plugin install spec-harness@spec-tools`. Its hooks run the spec-harness
  the project installed, and it takes the place of `init`'s entries in
  `.claude/settings.json` and `.mcp.json`, not their side
  ([spec-harness's README](https://github.com/spec-family/spec-harness#as-a-claude-code-plugin)).

## Spec Kit and OpenSpec

spec-graph reads the layouts both write with no configuration
([spec-graph's reference](https://github.com/spec-family/spec-graph/blob/main/docs/reference/sdd-layouts.md)):

- **Spec Kit**: each file of `specs/<NNN-feature>/` - `spec.md`, `plan.md`,
  `tasks.md` and the rest - is a document of its own, named by its path, and
  `.specify/memory/constitution.md` is read too.
- **OpenSpec**: `openspec/specs/<capability>/spec.md` and each file of
  `openspec/changes/<change>/` are documents of their own, and a change under
  `openspec/changes/archive/` is a record, which citing is normal.

Spec Kit writes `**Status**: Draft` under the title of every specification
and never changes the line, so spec-guard runs none of the directives in a
specification and takes none of its tests as a claim's evidence. Name the
specifications in `ignoreStatus`, in both tools' configurations, and their
status is not read; every other document's still is
([status-not-read-by-path](rules/document-status.md#status-not-read-by-path)):

```json
{ "ignoreStatus": ["specs/**/spec.md"] }
```

The [extension](https://github.com/spec-family/spec-kit-extension) writes
that, the claims configuration that holds each requirement marked
`Implemented` to a test, and the CI job, once the project's first feature has
a specification:

```bash
specify extension add spec-family --from https://github.com/spec-family/spec-kit-extension/archive/refs/tags/v0.2.0.zip
```

Then `/speckit.spec-family.ci` in the agent. OpenSpec writes no status line,
so its specifications need no `ignoreStatus`: a directive written in one runs
as it is written anywhere else.

## Names

Each tool is published under the `@spec-family` scope and installs a command
named without it:

| Package: the name to install, and to give `npx` | The command it installs |
| --- | --- |
| `@spec-family/spec-brief` | `spec-brief` |
| `@spec-family/spec-graph` | `spec-graph` |
| `@spec-family/spec-guard` | `spec-guard` |
| `@spec-family/spec-harness` | `spec-harness` |

Until 2026-10-26 the tools were published as `@descent-vtt/<name>`, up to
spec-brief 0.11.0, spec-graph 0.20.0, spec-guard 0.29.0 and spec-harness
0.21.0. Those packages are deprecated and still install, and no release
under `@spec-family` takes one for a sibling: spec-harness finds the other
tools under its own scope only, so a project that runs it moves every tool at
once. Where a project still names the old scope, spec-harness writes the new
name or says how to. A project moves by uninstalling each
`@descent-vtt/<name>`, installing `@spec-family/<name>`, and writing the new
name wherever it names the old one - a command for `npx`, a CI job, the paths
under `node_modules/` that `spec-harness init` wrote for the hooks and the
MCP server, the plugin `.spec-brief.json` loads. Each tool's CHANGELOG says
what its first release under the new name asks ([one-organization-and-scope](rules/tool-releases.md#one-organization-and-scope)).

The same names without the scope are not this project. On npm, `spec-harness`
is another publisher's package, and `spec-brief`, `spec-graph`, `spec-guard`
and `spec-core` belonged to nobody on 2026-10-07: whoever registers one
decides what it runs.

That matters because of what `npx` does with a name. Where the project has
the tool installed, it runs that install. Where it has not - a fresh clone, a
linked worktree before `npm ci`, a CI job without the install step - it
fetches the package of that name from the registry and runs it, and without a
terminal, as in CI or under an agent, it does not ask first. So these pages
give `npx` the package's full name, in one of two forms:

- **`npx --no-install @spec-family/spec-guard`** in a project that installed
  the tool: in CI, in a script, in what an agent is told to run. It runs the
  project's install, the version the lockfile pins, and where there is none
  it stops with an error that names this package, having fetched nothing.
  Run it from the directory whose `package.json` lists the tools: npm reads
  the install of the nearest `package.json`, or of the workspace root above
  it.
- **`npx @spec-family/spec-guard`**, without `--no-install`, where nothing is
  installed: it fetches this package, its latest release, and runs it.

<!-- bare-name: the two forms below are shown as what not to write -->
Never `npx spec-guard`, the command's name alone. And
`npx --no-install spec-guard` is not the fix: measured under npm 10.9.9,
11.20.0 and 12.2.0, `--no-install` stops a download and nothing else. npm
still runs a copy of the bare name's package that an earlier `npx` left in
its cache, and where nothing is installed it asks the registry about the bare
name and reports that package, with its version, as the one that is missing.

If one of the bare names was ever run through `npx` on a machine, in a tree
where the tool was not installed, empty npm's cache of fetched commands
there. It is the `_npx` directory below the path `npm config get cache`
prints; npm 11.20.0 and 12.2.0 list it with `npm cache npx ls` and remove an
entry with `npm cache npx rm <key>`, which npm 10.9.9 does not have. With the
entry gone, `--no-install` in front of the bare name stops again.

A repository can have npm refuse the fetch for every command it runs through
`npx`, the tools' and any other, with one line in an `.npmrc` committed
beside its `package.json`:

```ini
yes=false
```

Measured under npm 10.9.9, 11.20.0 and 12.2.0 with made-up names, and no
terminal attached:

- **What it does.** `npx <name>` and `npm exec <name>` run the project's
  install as before, and where there is none they stop, exit 1, with
  `npx canceled due to missing packages and no YES option` and the package
  they did not fetch, whether or not `CI` is set. `npm init <initializer>`,
  which is `npx create-<initializer>`, stops the same way, and so does
  `npx @spec-family/spec-guard` without `--no-install`, until the project
  has installed the tool.
- **Where.** In the directory of that `package.json`, in a plain
  subdirectory of it and in a workspace of it. Not in a directory below it
  that has a `package.json` of its own and is no workspace: npm reads the
  `.npmrc` beside the nearest one, and from there it fetches as if the line
  were not written.
- **What it leaves alone.** `npm install`, `npm ci`, `npm run` and
  `npm pack` do not read the key: in npm's own commands only `npm exec`,
  `npm init` and, where npm has it, `npm trust` do. A script is handed one
  more variable, `npm_config_yes`, empty. npm packs no `.npmrc` into a
  tarball.
- **What undoes it.** `--yes` on the command, and `npm_config_yes=true` in
  the environment, which outranks the file. `--no-install` on the command
  outranks the environment in turn, so the commands on these pages keep it.
- **What it does not do.** Like `--no-install`, it stops a download and
  nothing else: a package an earlier `npx` left in npm's cache of fetched
  commands still runs, exit 0. Empty that cache as above, and npm stops
  again.

A `package.json` script names the command alone - `"specs": "spec-guard"` -
because npm runs a script with the project's `node_modules/.bin` first on the
path and never fetches for it. The hooks and the MCP server that
`spec-harness init` writes go through neither: they run `node` with the path
of the installed file.

## CI

The jobs below are written for spec-harness 0.30.1 of 2026-12-27, spec-guard
0.39.0 and spec-graph 0.32.1, both of 2026-12-23, spec-brief 0.18.0 of
2026-12-22, and later ones; each tool's CHANGELOG says what an older release
does otherwise.

Each of the releases below can fail a run that passed under the one before
it. Read those newer than the release you upgrade from:

- **spec-harness 0.30.1**, a security fix. A ruling that no allowed signer had
  written or approved could count, in every version from 0.1.0 to 0.30.0, where
  the base branch has an allowed-signers file. Its
  [CHANGELOG](https://github.com/spec-family/spec-harness/blob/main/CHANGELOG.md)
  says how to check a round that is already merged, and has every case of what
  follows.
  - A ruling counts only where a signed commit holds its row and names it: a
    line of the message begins with `ruling <id>: allow`, as in the command
    that `rule` prints. Run `spec-harness rulings` on the branches in progress:
    a ruling that no longer counts is listed with the reason, and `audit` fails
    on a round that needed it. Read its row before you sign it again, since it
    may be one that nobody signed. For a genuine one, change a word of its note
    and commit the brief signed, with that line in the message.
  - The hook holds a write where git gives it no answer, and says why; before,
    the write went ahead. If you use Codex, Cursor, Gemini CLI or Devin, run
    `spec-harness init --write` again, which writes their hook's line anew;
    `doctor` names an old one. It fails a `PreToolUse` entry for Claude Code
    whose `timeout` is 45 to 49 seconds: give it 60, as `init` does.
  - `audit --base` measures a round by the configuration and the brief on the
    base, no longer by the round's own copy. It fails where a setting that
    measures the round differs, `harness-config-changed` and
    `brief-config-changed`, where the branch names another brief on the base,
    `brief-replaced`, and where the round changed a file that the brief on the
    base protects, `archive/protected-file`. If the base changed since, take it
    in. If the round did, merge that change first. A signed ruling allows a
    protected file and either configuration as well, that of spec-brief only
    where it is bound to the content, `rule --allow --bind`. Merge what
    `spec-harness init --write` writes before the first round.
  - `audit --if-round` no longer passes the branch that archived its brief
    unread: what the round changed, its rulings and its dependencies can fail
    it, as a live round's do.
  - `audit` exits `2` where it cannot write to the checkout. It does so too
    where a tag and the base branch have one name and are two commits, so name
    the base in full, as `refs/remotes/origin/main`, and where the branch may
    mean two briefs on the base, so name the brief with `--brief`.
- **spec-guard 0.39.0** finds code that 0.38.0 took for part of a comment or a
  string, so an absence, count or import rule can fail on it, and `cites` can
  report an id in a comment it had missed. Remove what a rule finds or, where
  it may stay, raise the `expected`, the `max` or the baseline entry that did
  not count it. Correct an id that `cites` reports.
  - A line comment ends where its language ends a line: at a lone CR in most
    languages, at U+2028 and U+2029 too in JavaScript and TypeScript, and at
    those and U+0085 in C#. Where the compilers of a language disagree, as
    those of C, C++ and SQL do, the text after a lone CR counts as code. If
    your compiler reads that text as comment, delete the character; do not
    turn it into a line end, which makes the text code. Most editors do not
    show U+0085, U+2028 and U+2029.
  - A JavaScript string that a backslash continues over a CRLF is read to its
    end, and the code after it is read as code.
  - An apostrophe in a C# directive, as in `#region it's`, no longer hides
    each `using` below it. Write the directive without the apostrophe: an
    import rule over the file fails under `--strict` while it is there.
  - A `min` or an `expected` fails where only a `#` comment in a script whose
    `#!` line runs `php` met it, or an empty match after a lone CR that ends
    the file. Lower the number, or name what the code has.
- **spec-guard 0.38.0**, under either grammar.
  - A `<!-- @...` comment left open over a rule fails the run,
    `invalid-directive`, whatever its kind: an `@assert` rule,
    `<!-- @todo` or `<!-- @spec-item`. So does a rule with no `-->` after
    it. The rules it took in were not read, often in a run that passed.
    Close the comment with `-->`, and a quote left open in it, before the
    line or the column the finding names, or at its end where it names none.
  - A comment that cannot be told from one that lost a rule fails with them.
    Take the empty `<!-- -->` out of a rule, and the stray character out of
    a rule whose value quotes an opening; in a `<!-- @todo`, name `@assert`
    without its `<!--`. Put a comment that shows the syntax in backticks or
    a code fence.
  - A rule after an escaped example with no `-->` of its own, such as
    `\<!-- @todo` in prose, or after `<!-- @todo-->`, is read again, and may
    fail. Fix the code, or the rule if its decision has changed.
  - A rule with a code span between its escaped `<!--` and its `@`, as
    `` \<!-- `x` @assert-absence ... --> ``, no longer runs, and no finding
    says so. Search your specs for one; if the rule is meant, write it
    without the backslash and the code span.
- **spec-brief 0.18.0.** `lint` fails on two ids where a branch named for one
  gives spec-harness the other: `rotate` beside `rotate.v2` or `rotate_v2`
  is now `id-prefix`, as `rotate` beside `rotate-x` was, and `archive`
  refuses either brief. Give one of the two another id, or set
  `"rules": { "id-prefix": "off" }` in `.spec-brief.json`. Numeric ids of 16
  digits or more are compared by every digit, so a dependency that named one
  by a near number finds none: write the id's own digits.
- **spec-graph 0.32.0**, where `.spec-graph.json` configures `registers`.
  `check --release` fails on each register it did not read,
  `unread-register`, and on each table line in a register that it counted no
  row on, `uncounted-register-row`. An ordinary `check`, as in the jobs
  below, warns of both, which fails a `--strict` run and counts toward
  `--max-warnings`.
  - Give a register back to the run: a pattern that reaches it, no `ignore`
    over it and no `@spec-ignore` on it. Correct a pattern in
    `registers.files` that matches no register.
  - Give each row a key of its own that is no placeholder such as `TBD`,
    leave an empty line under each table, and move a table that is no
    register's out of the register file.
  - A pattern led by `**`, such as `**/review.md`, now matches under
    `node_modules/`, `vendor/`, `build/`, `dist/` and the other directories
    the walk skips by default: keep a copy there out with
    `!**/<directory>/**` in `registers.files`, such as
    `!**/node_modules/**`. Under `--release`, a `registers.files` of
    negations alone is refused, exit `2`.
  - In a release run these two rules, `malformed-release-target` and
    `unmet-release-target` are errors whatever `strict`, `severities` or a
    baseline says. A release step that must pass over one says so itself,
    with `--rule <rule>=off`. `duplicate-key` keeps its configured severity
    there, and a row left out for its key fails the run as
    `uncounted-register-row`.
  - Pin a release workflow to 0.32.0 or later: an older release runs the
    older gate over the same command and says nothing of what it did not
    read.
- **spec-graph 0.31.0.** A `slug:` that only repeats the file's name no
  longer silences `slug-read-as-number`, which warns and so fails a
  `--strict` run.
- **spec-harness 0.30.0.**
  - A branch that two templates read as two listed briefs names neither, as
    `brief-1_y/brief-5` does with briefs 1 and 5 listed: `audit` exits `2`,
    with `--if-round` too, and `doctor` exits `1`. Rename the branch, name
    its brief with `--brief` or `SPEC_BRIEF`, or narrow the later template in
    `branches`.
  - Two listed briefs of one number, `012` and `12`, are refused whatever
    names them: renumber one.
  - `audit` and `premises` warn of an assertion spec-guard did not run,
    `assertion-not-run`, and of an `@assert` comment it recorded nothing for,
    `assertion-unrecorded`, and either fails `--strict`. Close the comment,
    or the one before it, with `-->`, or move it out of the code block; write
    an example without the `<!--`.
- **spec-harness 0.29.0.** It reads a run of spec-guard 0.36.0 or later as it
  is written, `schemaVersion` 2. An earlier spec-harness read only the run's
  `errors`, which spec-guard 0.36.0 moved to its `findings`, so `audit` and
  `premises` reported no assertion spec-guard could not read, and `--strict`
  passed a brief that held one. Now they report each one, and it fails
  `--strict`: fix each directive as the audit's hint says. A run document of
  a version or a shape spec-harness does not read stops the command with
  exit `2`, which names the version and says to upgrade spec-harness or pin
  spec-guard.

Every tool exits `0` when clean, `1` when it found something, and `2` when
its answer cannot be trusted - a configuration that did not load, an unknown
key, a directory that does not exist, an option or a variable set to
something that names nothing, a question it could not decide, an
output its reader closed before all of it was written, or an error the tool
did not expect, which it reports on stderr as `<tool>: unexpected error:`
with its stack ([three-exit-codes](rules/tool-runs.md#three-exit-codes) and [unexpected-error-exits-two](rules/tool-runs.md#unexpected-error-exits-two)). Treat `2`
as a failure of the pipeline, never as a pass.

Each tool writes its findings in the forge's own format:

| Command | GitHub | GitLab |
| --- | --- | --- |
| `spec-guard` | `--format github` | `--format gitlab` |
| `spec-graph check` | `--format github` | `--format gitlab` |
| `spec-brief lint`, `spec-brief matrix` | `--format github` | `--format gitlab` |
| `spec-harness premises`, `spec-harness audit` | `--format github` | `--format gitlab` |

`--format github` writes workflow commands, which GitHub turns into
annotations on the pull request from the job's log, with no upload step.
`--format gitlab` writes a Code Quality report. Each of the commands above
also writes SARIF 2.1.0, `--format sarif`, for GitHub's code scanning
([below](#github-actions)). Where `claims` is configured, `spec-guard
claims` is one more check, in the same formats.

`spec-harness premises` names the round's brief from the branch, as every
spec-harness command does. A CI checkout is usually on no branch, so on a
detached HEAD it reads the branch the forge's CI names:
`GITHUB_HEAD_REF`, `GITHUB_REF_NAME` on a branch push,
`CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` or `CI_COMMIT_BRANCH`
([ADR-0004](https://github.com/spec-family/spec-harness/blob/7c9ecb730ff12475fc6ef6198f321c2214567749/docs/adr/0004-the-active-brief-is-named-not-guessed.md)).
The jobs below rely on that, and on `premises` writing a forge's format.

`spec-harness audit` reports on the round as a whole: what spec-brief's
archive would refuse, the brief's goals and premises run through spec-guard,
the rulings that do not count, and the dependencies and install scripts the
round added. It measures them from the base, so its job fetches the base with
its history - `fetch-depth: 0` on GitHub, `GIT_DEPTH: 0` on GitLab. What
measures the round is not for the round to choose: `--base` names the branch
the change merges into, as the forge names it, and spec-harness reads the
configuration, the allowed signers and the brief there, not in the round's own
copy. `--require-measured` fails a run that could not measure the round, or
measured it by what the round can change. The branch name goes through an
environment variable, never into the command line, where a name could run as
a command. A job that runs on every branch also runs where no round is: on the
base, and on a branch that names no brief. `--if-round` passes that run, with
one line and exit `0`, where `audit` alone exits `2` for want of a brief. A
round's last pull request, whose branch archived the brief it names
([the tutorial, step 10](tutorial.md#10-archive-and-merge)), is audited in
part: the brief's assertions and open tasks are not looked at again, and what
the round changed, its rulings and its dependencies are. A branch that names
any other brief is audited as it is without the flag, and one that names a
brief spec-brief does not list, or archived before the branch, or more than
one brief it lists, still exits `2`
([spec-harness's reference](https://github.com/spec-family/spec-harness/blob/main/docs/reference/audit.md)).
[`doctor`](#doctor-an-optional-step) has what each forge's checkout
fetches.

### GitHub Actions

```yaml
name: specs
on:
  pull_request:
  push:
    branches: [main]

jobs:
  specs:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          fetch-depth: 0 # the base and its history, which audit measures from
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '26'
          cache: npm
      - run: npm ci
      - run: npx --no-install @spec-family/spec-guard --format github
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-graph check --format github
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-brief lint --format github
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-brief matrix --format github
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-harness premises --format github
      - if: ${{ !cancelled() }}
        env: # the branch the round merges into, as the forge names it, which the round cannot move
          BASE: origin/${{ github.base_ref || github.event.repository.default_branch }}
        run: npx --no-install @spec-family/spec-harness audit --if-round --require-measured --base "$BASE" --format github
```

- The job names its image, `ubuntu-24.04`, rather than `ubuntu-latest`,
  which GitHub moves from one Ubuntu to the next on a date of its own; the
  family's own jobs do the same ([runner-images-named](rules/tests-and-toolchain.md#runner-images-named)). Move the
  label when you choose to.
- The actions are pinned to commits, with the version beside each, because a
  tag can be moved and a commit cannot; Dependabot's `github-actions` updates
  keep pins like these current.
- A step stops the job when it fails; `if: ${{ !cancelled() }}` runs every
  check once whatever failed before it, and the job still fails if any did.
- The annotations need nothing but the job's log, so the job reads the
  repository and writes nothing.
- For code scanning instead, whose alerts stay on the lines from commit to
  commit, write SARIF and upload it with `upload-sarif@v4` (v3 is deprecated
  in December 2026); the job then needs `security-events: write` as well.
  Code scanning takes an upload in a public repository, and in a private one
  where GitHub Code Security is enabled, whose job also needs
  `actions: read`. For spec-graph, in place of its step above:

  ```yaml
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-graph check --format sarif > spec-graph.sarif
      - if: ${{ !cancelled() }}
        uses: github/codeql-action/upload-sarif@9b3254085494b55a0f7c4c2b3d2d52cc712ce370 # v4.39.1
        with:
          sarif_file: spec-graph.sarif
          category: spec-graph
  ```

- spec-graph also writes `--format markdown`, a table for the job summary:
  `npx --no-install @spec-family/spec-graph check --format markdown >> "$GITHUB_STEP_SUMMARY"`.
- Node 26 has been the Active LTS since 28 October 2026. The tools run on
  Node 22 and later.

### GitLab CI

```yaml
spec:
  image: node:26
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  variables:
    GIT_DEPTH: 0 # the base and its history, which audit measures from
  script:
    # The branch the merge request merges into, or the default branch on a
    # push, read as remotes/origin/<branch>: the round cannot move it.
    - base="${CI_MERGE_REQUEST_TARGET_BRANCH_NAME:-$CI_DEFAULT_BRANCH}"
    - git fetch origin "$base"
    - npm ci
    # The job stops at the first command that fails, so every tool runs once,
    # the worst exit code is kept, and the job ends with it.
    - worst=0
    - npx --no-install @spec-family/spec-guard --format gitlab > gl-spec-guard.json || worst=$(( $? > worst ? $? : worst ))
    - npx --no-install @spec-family/spec-graph check --format gitlab > gl-spec-graph.json || worst=$(( $? > worst ? $? : worst ))
    - npx --no-install @spec-family/spec-brief lint --format gitlab > gl-spec-brief-lint.json || worst=$(( $? > worst ? $? : worst ))
    - npx --no-install @spec-family/spec-brief matrix --format gitlab > gl-spec-brief-matrix.json || worst=$(( $? > worst ? $? : worst ))
    - npx --no-install @spec-family/spec-harness premises --format gitlab > gl-spec-harness-premises.json || worst=$(( $? > worst ? $? : worst ))
    - npx --no-install @spec-family/spec-harness audit --if-round --require-measured --base "remotes/origin/$base" --format gitlab > gl-spec-harness-audit.json || worst=$(( $? > worst ? $? : worst ))
    - exit $worst
  artifacts:
    when: always
    reports:
      codequality:
        - gl-spec-guard.json
        - gl-spec-graph.json
        - gl-spec-brief-lint.json
        - gl-spec-brief-matrix.json
        - gl-spec-harness-premises.json
        - gl-spec-harness-audit.json
```

- `node:26` is the Active LTS image, and the full one: spec-brief and
  spec-harness read git, which the `-slim` and `-alpine` images do not carry.
- The job ends with the worst code, so `allow_failure: exit_codes: [1]` lets
  findings through while you adopt a tool, and a run that cannot be trusted
  (`2`) still fails the pipeline. It names `1` alone and never `2`: a tool
  that crashes exits `2`, which must not pass as findings.
- GitLab combines several Code Quality reports into one. The merge request's
  Code Quality widget is in every tier, Free included, and compares the merge
  request's report with one from the **target branch's** latest pipeline: the
  job runs on the default branch for that, and a merge request into another
  branch needs a pipeline there too. Without a report on the target branch the
  widget shows nothing. Findings in the pipeline view are Premium, and on the
  lines of the diff Ultimate.
- Leave out the lines of a tool you have not installed.

### `doctor`, an optional step

`spec-harness doctor` can run beside `premises`, in the same job. There it
checks what the repository holds for the guard: that each sibling installed
is no older than spec-harness needs, that Claude Code's settings run the
guard once and on a line that guards, that `disableAllHooks` does not
switch it off, that the package the Claude Code plugin's hooks run is
installed, and that the branch names a brief a round can work under. It
exits `1` for any of them, and its log says which
([spec-harness's reference](https://github.com/spec-family/spec-harness/blob/main/docs/reference/doctor.md#doctor)).

- Run it without `--strict`. Where no `claude` is on the runner's `PATH`,
  the release of Claude Code cannot be told, and `--strict` fails for that
  wherever `init`'s hooks are in the settings.
- Fetch the base with its history. A round archives its brief on its own
  branch before the branch merges
  ([the tutorial, step 10](tutorial.md#10-archive-and-merge)), so its last
  pull request names a brief spec-brief has archived, under which the guard
  holds every write. That brief fails nothing there where git says the
  branch archived it: the archived file is in the head and not at the merge
  base of the base and the head. Where the base names no commit, or the
  history is shallow, `doctor` cannot tell, and fails.
- The base `.spec-harness.json` names is read as the remote's branch,
  `remotes/origin/main` for `main`, where the checkout has no branch of
  that name, as a CI checkout has none.
- On a runner, where `CI` is set as GitHub Actions and GitLab CI set it,
  spec-harness neither looks for the Claude Code plugin nor requires it, so
  a project the plugin guards passes there.

On GitHub Actions, `actions/checkout` fetches one commit by default, and
`fetch-depth: 0` fetches the history of every branch and tag; in a pull
request it checks out on no branch
([its README](https://github.com/actions/checkout#readme), read
2026-10-24), at the pull request's merge branch (GitHub's
[Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request),
`pull_request`). Neither page says a local branch of the base is made; the
checkout's log in a release job of spec-harness's (its run of 2026-10-19)
names the branches as fetched by `+refs/heads/*:refs/remotes/origin/*`, and
spec-harness 0.24.0 reads the base there, `base    remotes/origin/main` in
`doctor`'s report. The job above checks out that way for `audit`, and
`doctor` is one more step in it:

```yaml
      - if: ${{ !cancelled() }}
        run: npx --no-install @spec-family/spec-harness doctor
```

On Forgejo Actions each `FORGEJO_*` variable is also a `GITHUB_*` one
(Forgejo's [Actions reference](https://forgejo.org/docs/latest/user/actions/reference/),
read 2026-10-24), so `GITHUB_HEAD_REF` names a pull request's branch there
as well; the page does not say what a pull request's run checks out. On
GitLab, a project's *Limit the number of changes fetched during clone* left
empty or set to `0` fetches the whole history, and a job's `GIT_DEPTH`
overrides it (GitLab's
[pipeline settings](https://docs.gitlab.com/ci/pipelines/settings/#limit-the-number-of-changes-fetched-during-clone),
read 2026-10-24); fetch the base under its name there too.

## When agents write most of the code

The tools check that the work matches the documents. They cannot check that
the documents are right, and in a repository where agents write the code the
documents are files an agent can edit. Four settings close that gap.

### 1. Protect the rule files with the forge

The rule files are the ADRs, the tools' configuration files, the brief
directory, the allowed signers file (`.github/allowed_signers` by default,
whatever the forge), and the CI configuration that runs the checks
(`.github/workflows/`, `.gitlab-ci.yml`): a change can otherwise delete the job
that would have failed it. The requirement, on any forge: **nothing reaches the
base branch without a person merging or approving it, and a person reads every
change to a rule file before it does.**

- **GitHub.** Protect the base branch (a branch protection rule or a ruleset):
  require a pull request, require review from code owners, and require the
  `specs` job as a status check, and list a person for the rule files in
  `CODEOWNERS`. A required check that a pull request deletes never reports,
  so the pull request cannot merge. GitHub Free offers code owners and branch
  protection in public repositories; a private repository needs GitHub Pro,
  Team or Enterprise.
- **GitLab Premium and Ultimate.** Code Owners for the rule files, with
  *Require approval from code owners* on the protected base branch.
- **GitLab Free** has neither Code Owners approval nor required approval
  rules: approvals there are optional and do not stop a merge. Protect the
  base branch with *Allowed to push and merge* set to **No one** and *Allowed
  to merge* set to **Maintainers**, give each agent's account the **Developer**
  role, and turn on *Pipelines must succeed* (Settings > Merge requests >
  Merge checks). Every change then reaches the base branch through a merge a
  person makes; Free cannot name who must review which path, so the person
  merging is the reviewer of the rule files. *Pipelines must succeed* names no
  job, and a merge request that removes one from `.gitlab-ci.yml` still has a
  passing pipeline, which is why that file is a rule file here.

### 2. Check a change against the base branch's rules

Run spec-guard with the ADRs as the base branch has them, not as the change
carries them, so a change cannot loosen a rule and break it at once. Both
forges check out only the commit being built, so the job fetches the base
first. Unchanged rules pass as they do in the main job; a rule the change
removed or weakened fails here.

GitHub, a step after `npm ci` in the job above:

```yaml
      - name: Check the change against the base branch's ADRs
        if: ${{ !cancelled() && github.event_name == 'pull_request' }}
        run: |
          git fetch --no-tags --depth=1 origin "$GITHUB_BASE_REF"
          git worktree add --detach "$RUNNER_TEMP/base" FETCH_HEAD
          npx --no-install @spec-family/spec-guard "$RUNNER_TEMP/base/docs/adr/**/*.md"
```

The job's checkout keeps no credentials, and a public repository's fetch
needs none. In a private repository, check out with `fetch-depth: 0` instead
and add the worktree from `"origin/$GITHUB_BASE_REF"`.

GitLab, a job of its own in merge request pipelines:

```yaml
spec-base-rules:
  image: node:26
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  script:
    - npm ci
    - git fetch --depth 1 origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
    - base="$(mktemp -d)"
    - git worktree add --detach "$base" FETCH_HEAD
    - npx --no-install @spec-family/spec-guard "$base/docs/adr/**/*.md"
```

A merge request pipeline fetches only the pipeline's own ref, and a new
project clones 20 commits deep (`GIT_DEPTH`, or *Git shallow clone* in the
project's CI/CD settings), so the target branch is not there until the job
fetches it. `CI_MERGE_REQUEST_TARGET_BRANCH_NAME` names it: the rules the
change will merge under. `CI_MERGE_REQUEST_DIFF_BASE_SHA` is the commit the
merge request's diff starts from, whose rules may be older, and
`CI_MERGE_REQUEST_TARGET_BRANCH_SHA` is set only in merged results pipelines,
a Premium feature.

### 3. Give the agent and the person different identities

A ruling counts only where a commit signed by a key in the base branch's
allowed signers names it; keep the agent's account away from that key, or use
a FIDO2 key (`ed25519-sk`) whose signature needs a touch. On the forge, the
agent works from an account of its own that can push branches and open merge
requests but not merge them: on GitLab the Developer role, on GitHub an
account the branch protection above holds to pull requests.

### 4. Keep the two human gates

A person approves each brief before its round starts - its scope and what it
protects - and approves the archive when it ends. Everything between is the
agent's, and every step of it is checked.

### Merge settings that keep rulings

A ruling counts where a commit that carries the person's signature holds its
row and names it, with a line of the message that begins with
`ruling <id>: allow` ([ADR-0006](https://github.com/spec-family/spec-harness/blob/7c9ecb730ff12475fc6ef6198f321c2214567749/docs/adr/0006-a-ruling-is-a-signed-commit.md)).
A merge that rewrites the round's commits leaves that commit behind: the row
then belongs to one the forge made, unsigned or signed with the forge's own
key, which no allowed signers file lists. Rulings are verified on the branch
before the merge, so run `spec-harness audit` and `spec-brief archive` there,
as the [tutorial](tutorial.md) does. Only a merge that kept the commits leaves
the signed ones in the base branch's history, where a ruling of a live brief
still counts, and where the signatures of a closed round can be checked later.

| Forge | Keeps the signature | Drops it |
| --- | --- | --- |
| GitHub | *Create a merge commit* | *Squash and merge*: one new commit, signed with GitHub's own key; *Rebase and merge*: new commits, unsigned |
| GitLab | Merge method *Merge commit*; *Fast-forward merge* and *Merge commit with semi-linear history* while the branch needs no rebase | Squashing; a rebase on the server - the *Rebase* button, `/rebase`, *Enable automatic rebase prior to merge* - which removes signatures |

- **GitHub:** in the repository's settings, allow merge commits and turn off
  squash merging and rebase merging. Leave *Require linear history* off in
  the branch protection: it refuses merge commits.
- **GitLab:** Settings > Merge requests: merge method *Merge commit*,
  *Squash commits when merging* set to **Do not allow**, and *Enable automatic
  rebase prior to merge* off.

A rebase on a workstation writes the commits anew too: a ruling counts again
once the person signs the new commit that holds its row and names it. For a
squash, begin a line of the message with `ruling <id>: allow` yourself: the
message git writes for `git merge --squash` indents that line, and an indented
one names nothing.

## What the tools do not do

- Decide whether the code is correct. That is the tests' job; the tools check
  that the code keeps the promises the documents make.
- Decide whether a brief asks for the right thing. That is the person's.
- Catch two rounds that touch different files and still conflict in meaning.
- Stop an agent that writes files through a shell. The hooks are guardrails;
  the audit and the archive, run on commits, are the gates.

The [overview](overview.md#what-the-tools-do-not-do) has the whole list,
what a ruling does not prove and which agent the guard works under among it,
and how the tools differ from their neighbours.
