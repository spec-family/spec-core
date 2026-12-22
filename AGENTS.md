# AGENTS.md

Working agreements for this repository. The ADRs in `docs/adr/` carry the
reasoning; ADR-0005 is the contract every spec-* tool keeps.

## Invariants

Breaking one is a decision that needs an ADR.

- **Pure.** No module imports anything outside `src/`, `node:` included, and
  none reads the disk, the clock, the environment or the platform
  ([ADR-0002](docs/adr/0002-pure-and-total.md)).
- **Modules cross only where `modules.json` says.** `pattern` may use `path`,
  `markdown` may use `text`. `tests/boundaries.test.ts` holds this, and
  `scripts/vendor.mjs` copies a module with exactly its declared dependencies
  ([ADR-0001](docs/adr/0001-one-core-copied-by-hash.md)).
- **Nothing takes longer than its input.** No `RegExp` is built at run time;
  patterns run on automata; a search without a natural bound has a budget and
  answers `undecided` at it.
- **Refuse rather than guess.** Malformed input is an error with a reason.
- **Zero runtime dependencies**, `private: true`, native ESM, TypeScript 7,
  Node >= 22, the strictest compiler options any tool uses
  ([ADR-0008](docs/adr/0008-toolchain.md)).
- **LF, no control characters**, in every file (held by a test). Write escapes
  for anything invisible. Files are copied into other repositories and
  compared by hash.

## Verification

All of these pass before anything is called done.

```bash
npm run lint            # tsc --noEmit
npm test                # vitest: unit, oracle, enumeration, differential
npm run build
npx --no-install @spec-family/spec-graph check   # every link and anchor resolves
npx --no-install @spec-family/spec-guard cites   # every name a comment cites is there
```

The coverage floors sit below the last measurement and move up with it,
never down to let a change pass ([ADR-0007](docs/adr/0007-verification.md)).

Mutation testing is the family's gate
([ADR-0010](docs/adr/0010-the-family-mutation-gate.md)), which spec-core
runs on itself from its own tree. On a pull request the `mutation` job in
`ci.yml` runs the mutants of the lines it changes, and fails on one that
survives or has no coverage, unless a precise comment records it as
equivalent; on a Timeout of Stryker's clock, where one of its hit counter
is a loop caught; and on a mutant that ended in an error. A stop on time
alone is no verdict yet: each shard reruns its Timeouts of the clock alone,
with every limit four times wider (`MUTATION_LIMIT_FACTOR`, which
`vitest.mutation.config.ts` multiplies its bounds by), and the rerun's
result is the mutant's (ADR-0010, 2026-12-12). Every mutant runs
weekly and by hand against `mutation-baseline.json` (`mutation-full.yml`);
a mutant undetected and not in it fails that run, whose report writes the
next record. The score is reported and never a gate: there is no `break`.
`npm run test:mutation` runs every mutant in one process, by hand. The
gate's scripts are `scripts/mutation/`, which the tools vendor and call at
the commit they came from: a change there reaches them by a re-vendor.

A mutant's test files run the quickest first (`vitest.mutation.config.ts`).
A mutant that survives still runs every test that covers it, and one that
runs out its clock waits 40 seconds more than one and a half times what
those tests take, so time added to a test is paid by each of those in every
run. The mutation suite bounds a test at 30 seconds, under that clock, so
that a promise a mutant leaves unsettled fails its test, a kill; the bound
stays over the slowest test of the dry run, where every file is
instrumented at once.

Stryker makes no mutant of what stands under a TypeScript `as`, and no report
says so. Nothing a mutator reads stands under one: write `x!` for a lookup
that cannot miss, put the cast on a name, or say the type on the declaration
or with `satisfies`. `tests/mutation-unmeasured.test.ts` fails a cast over
anything else, and the weekly full run's `unmeasured` job does too
(`scripts/mutation-unmeasured.mjs`;
[ADR-0007](docs/adr/0007-verification.md), 2026-10-12).

An equivalent mutant is not left for the clock to call a timeout on one
runner and a survivor on another. Write its line so that no mutant of it is
equivalent; where every way of writing it makes one, record it over the
line, one comment a mutant:
``// mutation-equivalent next-line <Mutator> `<original>` -> `<replacement>`: <why>``.
The mutant still runs, and a kill or a Timeout of it refutes the comment. A
mutant that cannot have a verdict takes
`// Stryker disable next-line <Mutator>: <why>`, one mutator, which leaves
out every mutant of it on its line, killed ones too, so write that line to
make no other. `tests/mutation-unmeasured.test.ts` holds each disable to
that form and to a mutant under it, lists what they leave out, and counts
them ([ADR-0007](docs/adr/0007-verification.md), 2026-11-08; ADR-0010).

Vitest is on 5 here since 2026-11-08, when Stryker 10.1's runner read its
test names and the sweep of the change read as main's;
[ADR-0008](docs/adr/0008-toolchain.md) has the measurement, and the steps
the four tools followed, each with a full sweep of its own branch.

Run a tool through `npm run <script>` or `npx --no-install <tool>`, never a
bare `npx <name>`: before `npm ci` that fetches whatever the registry has
under the name. `.npmrc` has npm stop there instead, and `tests/npm.test.ts`
holds both. One of the family's own tools takes its package's full name
([ADR-0005](docs/adr/0005-the-family-contract.md#names), Names).

Every job names the image it runs on, never a `-latest` label, which GitHub
moves: coverage and the mutation runs stay on `ubuntu-24.04`, where their
numbers were measured. `tests/runner-images.test.ts` fails a label that
names no image and a gate that leaves its own, and
[ADR-0008](docs/adr/0008-toolchain.md) has the labels and the steps that
move an image, here and in the four tools.

## Changing a module

A change here reaches every tool that copies the module. So:

- Check behaviour against something outside the code: the oracle, brute
  force, the scanner it replaced. A new heuristic has a test for the input it
  must not match.
- A behaviour change a tool's user can see is written in `CHANGELOG.md` and
  named in the ADR that covers it, so each tool's release can say it.
- After merging, run `node scripts/vendor.mjs --into <tool> --modules …` for
  each tool that copies the module, and open that tool's PR.

## Design rules

- False positives cost more than misses; `undecided` is reported, never
  resolved by a guess.
- Comments explain why, never what. No exclamation marks, no hedging.
