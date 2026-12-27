# Names, documents and releases

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## full-package-names

**A command names the package it runs.**

**Status:** active  
**Check:** `names.test.ts` in spec-core and in each tool; for `npx` alone,
`test/metadata.test.mjs` in action, `tests/files.test.mjs` in
spec-kit-extension, and `scripts/check.mjs` for the pages of the website;
unchecked: that a script names the command alone, that a hook or a server
entry runs `node`, action's `action.yml`, the example, and the organization's
page; not so in spec-guard, whose documents start its server and its
pre-commit hook with `npx`

- **A command names the package it runs.** Each tool is published as
  `@spec-family/<name>` and installs a command called `<name>`. Without the
  scope those names are not the family's: on npm `spec-harness` is another
  publisher's package, and whoever registers one of the others decides what it
  runs. `npx <name>` runs the project's install where there is one, and
  elsewhere - a fresh clone, a linked worktree before `npm ci`, a CI job
  without the install step - fetches the package of the bare name and runs it,
  unasked when no terminal is attached. So wherever the family writes a
  command for `npx` or `npm exec` - a README, a guide, a skill, a hook, a
  workflow, a message a tool prints - it writes the package's full name:
  `npx --no-install @spec-family/<name>` where a project has installed the
  tool, which runs that install or stops with an error that names this
  package, and `npx @spec-family/<name>` where nothing is installed, which
  fetches this package.

  `--no-install` in front of the bare name is not written either. It stops a
  download and nothing else. Where an earlier `npx <name>` left the bare
  name's package in npm's cache, `npx --no-install <name>` runs it, exit 0;
  where nothing is installed it asks the registry about the bare name and
  reports that package and its version as the one missing, which is the wrong
  thing to install. The full name with `--no-install` does neither: it asks
  only about the scoped package, and stops. It reads the install of the
  nearest `package.json`, or of the workspace root above it, so it is run from
  the directory that lists the tools; from a nested package that is no
  workspace it stops where the bare name would have found the root's install.

  A `package.json` script names the command alone: npm runs a script with the
  project's `node_modules/.bin` first on the path and fetches nothing for it.
  A hook or a server entry in a project runs `node` with the path of the
  installed file. spec-core and each tool hold their own files to this in
  `names.test.ts`, which reads every document, workflow, script and source
  file for a bare name behind `npx`, `npm exec` or another package manager's
  equivalent; the few lines that show the bare form as what not to write say
  so with a `bare-name:` comment above them.

## one-organization-and-scope

**The family is `spec-family`, its packages under `@spec-family`.**

**Status:** active  
**Check:** spec-core's `organization.test.ts`, "the files of this repository";
`names.test.ts` in spec-brief, `organization.test.ts` in spec-graph,
`repository.test.ts` in spec-guard, and `source.test.ts` and
`mcp-registry.test.ts` in spec-harness; unchecked: the name in spec-core's own
`package.json`, and the other repositories of the family

- **The family lives in the spec-family organization, and its packages are
  `@spec-family/<name>`.**

  The four tools are published as `@spec-family/spec-brief`,
  `@spec-family/spec-graph`, `@spec-family/spec-guard` and
  `@spec-family/spec-harness`, and each installs the command of its bare name.
  spec-core is published nowhere; its `package.json` calls it
  `@spec-family/spec-core`, so a subpath is `@spec-family/spec-core/pattern`.

  Since the packages got their new names on 2026-10-26, a sibling, an install
  hint, a hook's line or a plugin is found under `@spec-family` or not at all.
  spec-harness still names `@descent-vtt` paths, only to find what a project
  holds from before that day, and to replace it or say how.

## history-keeps-old-names

**History keeps the old names; links do not.**

**Status:** active  
**Check:** spec-core's `organization.test.ts`, "reading a file for the old
home named as present", and, for the documents and the source of a tool,
`names.test.ts` in spec-brief, `organization.test.ts` in spec-graph,
`repository.test.ts` in spec-guard and `source.test.ts` in spec-harness;
unchecked: a link in a tool's CHANGELOG, that nobody rewrites an old entry,
and the other repositories of the family

The family's repositories are `spec-family/<name>`; until 2026-10-26 they were
under the GitHub organization DescentVTT.

The `@descent-vtt` packages, the family's until 2026-10-26, are deprecated,
each with a message that names its new package, and none is unpublished.

History keeps the old names as written: a CHANGELOG entry that records a
change made under them, and a record that says what was so when it was
written, such as a package named `@descent-vtt/spec-guard` before 2026-10-26.
A link, and a reference to a pull request, is a pointer and names
`spec-family`: GitHub's *Transferring a repository* (docs.github.com, *What's
transferred with a repository?*, read 2026-10-26) redirects every link to a
repository's previous location to its new one, and deletes those redirects for
good when a repository or a fork is made at the previous location.

## readme-is-the-front-page

**A README is the front page; the reference is in `docs/reference/`.**

**Status:** active  
**Check:** that the package holds `docs/reference/`: `source.test.ts` in
spec-brief and spec-harness, `docs.test.ts` in spec-graph, `package.test.ts`
in spec-guard; unchecked: the rest, for which a reviewer reads a change to a
README or to the reference

- **A tool's README is its front page, and its reference is in
  `docs/reference/`.**

  A tool's README says what the tool is, shows a quickstart with what a
  release printed, lists its checks at a glance with a minimal configuration
  and a CI job, and links to the rest. The rest, the tool's full reference, is
  in its repository's `docs/reference/*.md`:

  - **published in the package**: `files` in the tool's `package.json` names
    `docs/reference/`, so the reference installed beside a release is that
    release's, and an agent reads it from `node_modules/` with no network;

  - **linked relatively**, from the README and from one reference document to
    another, so a link resolves in the repository at any tag and in the
    installed package, where a link to `main` would describe another release;

  - **changed with what it describes**, in the same pull request, and released
    with it.

## guides-stay-in-core

**Guides across tools stay in core; a tool links to them.**

**Status:** active  
**Check:** unchecked: a reviewer reads a new guide's place

The guides that span the tools - the overview, the tutorial, the adopting
guide and the concepts - and the rules of the family stay in spec-core's
`docs/`: a tool's reference links to them and does not restate them. The
Markdown in each repository is where the guides, the rules and each reference
are written. The family's [website](https://spec-family.github.io) has pages
of its own, and links to these documents. Where a rule says what a tool's
documentation lists or names, it means the tool's reference documents.

## version-says-what-changes

**Before 1.0 a minor can turn a run red, a patch only for a security fix.**

**Status:** active  
**Check:** unchecked: the release review holds each entry of the CHANGELOG to
the two lists

The four published tools are at 0.x, and each gates CI: a release that turns a
passing run red, or changes what a script reads, breaks a pipeline that did
not ask for it. Semantic versioning says of 0.x only that anything may change
at any time. npm installs `^0.16.0` by default, which it reads as
`>=0.16.0 <0.17.0`: a repository that installs a tool that way takes the
newest patch of that minor at each update, and at each install without a
lockfile. So a patch comes in unread, unless the repository asks for an exact
version.

**The version says what an upgrade can do to a run.** Until a tool reaches
1.0, its versions mean:

- **0.MINOR** (0.16.x to 0.17.0): anything that can turn a passing run red or
  change what a script reads - a finding or rule on by default that was not, a
  fix that reports more, a changed exit code, input refused that was accepted,
  a pattern whose meaning changes, a removed or renamed flag, configuration
  key or JSON field, a `schemaVersion` bump - and new features.

- **0.x.PATCH**: fixes that report less (a false positive gone), crashes,
  performance, documentation. Never a new failure. Where the two lists meet,
  the minor wins: a crash fixed so that the run now ends with another failing
  exit code is a minor. **A security fix is the one exception to both lists**:
  it goes out as a patch of the latest minor, even where a run that passed
  then fails. Its entry stands under *Security* and ends with an `Upgrading:`
  line that says what can now fail.

So `^0.17.0`, npm's default for an install, takes only releases that cannot
turn a run red, but for a security fix, and a minor is the one upgrade a user
reads before taking.

After 1.0 the same rule moves up one place: what can turn a run red is a
major, a feature a minor, and a patch reports less or crashes less, but for a
security fix.

- Before 1.0 most releases are minors: most rounds of work change a finding
  somewhere, and each such round ends in a minor.

- A repository that takes `^0.17.0` reads of the patches only what stands
  under *Security*; before it takes a minor it reads what stands under
  *Breaking*, *Changed* and *Security*, whose `Upgrading:` lines say what to
  do.

## deprecated-before-removed

**A removal is announced a minor release before it is made.**

**Status:** active  
**Check:** unchecked: the release review

- **Deprecation.** A flag or a configuration key is deprecated with a warning
  for at least one minor release before it is removed, unless keeping it is a
  security problem. A JSON field cannot warn: the CHANGELOG says at least one
  minor release ahead, with the same exception, that it goes, and from then on
  the field that replaces it, if there is one, stands beside it. A field that
  keeps its name and gets another type or meaning is announced in the same
  way; nothing can stand beside it, so the document's `schemaVersion` tells a
  script which one it reads.

## one-release-a-round

**One release a tool a round, and another for what cannot wait.**

**Status:** active  
**Check:** unchecked: the release review

- **Batching.** One release per tool per round of work, the changes that are
  planned together, carrying everything the round changed in that tool, not
  one per merged fix. A further release in the round is for what cannot wait:
  a security fix, a fix for a fault that a repository outside the family has
  met, or a change without which another tool's release, or a repository
  outside the family, cannot go on. Its pull request says which.

## changelog-states-the-policy

**A CHANGELOG opens with the policy, and says how to upgrade.**

**Status:** active  
**Check:** unchecked: the release review; not so in the openings: those of
spec-brief, spec-graph and spec-harness promise a warning before a JSON field
goes, and that of spec-guard that each entry under *Changed* says what to do;
those of spec-brief, spec-graph and spec-guard say that no patch can turn a
run red

- **The CHANGELOG says so.** Each tool's CHANGELOG opens with the policy on
  versions ([version-says-what-changes](#version-says-what-changes)) in two or
  three sentences and a link to where spec-core keeps it, and promises nothing
  its history does not keep. An entry opens with a bold sentence that says
  what changes for a user; what a user needs for the upgrade follows, and the
  rest is in the document it links to. An entry under *Breaking*, *Changed* or
  *Security* that asks something of a user ends with an `Upgrading:` line
  saying what to do.

## what-stable-takes

**1.0 needs a stable output, an outside user and a support window.**

**Status:** active  
**Check:** unchecked: the maintainer decides 1.0

**What 1.0 takes.** A tool reaches 1.0 on its own, when all three hold:

1. Its JSON fields and its exit codes stay unchanged for two consecutive minor
   releases: no field a script reads is removed, renamed or given another
   meaning, no `schemaVersion` moves, and no exit code comes to mean something
   else.

2. The tool is in use in a repository of a user other than the tools' author,
   in any organization (the maintainer's decision of 2026-11-08). A repository
   of the tools' author does not count, whichever organization it is in.

3. It states a support window: from 1.0, the last minor of the previous major
   gets security and crash fixes for six months after a new major.

## new-rules-warn-first

**A new rule warns before it fails a run.**

**Status:** active  
**Check:** unchecked: the release review; not so in spec-brief 0.17.0, whose
`id-prefix` was an error from its first release

A new rule ships first as a warning, which does not change the exit code
unless the run asks for that, as with `--strict`, or behind an option that
turns it on, and becomes a finding that fails a run by default only in a later
minor, whose CHANGELOG says so under *Breaking* or *Changed* with its
`Upgrading:` line. A fix that has an existing rule report more is no new rule,
and neither is a security fix: both come with no warning before them, and
[version-says-what-changes](#version-says-what-changes) says in which release.

## harness-lower-bounds

**spec-harness keeps lower bounds alone in `peerDependencies`.**

**Status:** active  
**Check:** in spec-harness: `source.test.ts`, which holds each bound to
`MINIMUM_VERSIONS`; `answers.test.ts` and `cli.test.ts` for a version that it
does not know; `context.test.ts` for `context`, `audit.test.ts` for `audit`,
and `premises-cli.test.ts` for `premises`

**spec-harness keeps lower bounds alone in `peerDependencies`.** The harness
talks to its siblings through their command lines and versioned JSON, and
reads a document only at a version it knows; a changed or removed field bumps
that version ([format-versions](tool-output.md#format-versions)). At any other
version `guard`, `audit`, `premises` and `context` stop with exit `2`, and say
which tool to upgrade or to pin; only where the document is spec-guard's does
`context` go on, without the rules, and says so. An upper bound such as
`<0.3.0` would make npm refuse every minor release of a sibling, and most
releases are minors ([version-says-what-changes](#version-says-what-changes)),
until a release of the harness widened it; and what it guards against, a
document that the harness cannot read, the harness sees when it runs.
