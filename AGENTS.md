# AGENTS.md

Working agreements for this repository. The rules in `docs/rules/` carry the
reasoning and are in force, and the numbered documents are not; those on [runs](docs/rules/tool-runs.md), [output](docs/rules/tool-output.md), [status](docs/rules/document-status.md) and [releases](docs/rules/tool-releases.md) are the contract every spec-* tool keeps.

## Invariants

Breaking one is a decision that needs a record in `docs/records/`.

- **Pure.** No module imports anything outside `src/`, `node:` included, and
  none reads the disk, the clock, the environment or the platform
  ([nothing-imported-from-outside](docs/rules/shared-core.md#nothing-imported-from-outside) and [pure-functions-only](docs/rules/shared-core.md#pure-functions-only)).
- **Modules cross only where `modules.json` says.** `pattern` may use `path`,
  `markdown` may use `text`. `tests/boundaries.test.ts` holds this, and
  `scripts/vendor.mjs` copies a module with exactly its declared dependencies
  ([module-dependencies-declared](docs/rules/shared-core.md#module-dependencies-declared)).
- **Nothing takes longer than its input.** No `RegExp` is built at run time;
  patterns run on automata; a search without a natural bound has a budget and
  answers `undecided` at it.
- **Refuse rather than guess.** Malformed input is an error with a reason.
- **Zero runtime dependencies**, `private: true`, native ESM, TypeScript 7,
  Node >= 22, the strictest compiler options any tool uses
  ([strictest-compiler-options](docs/rules/tests-and-toolchain.md#strictest-compiler-options) and [oldest-runtime-typed](docs/rules/tests-and-toolchain.md#oldest-runtime-typed)).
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
never down to let a change pass ([thresholds-are-measurements](docs/rules/tests-and-toolchain.md#thresholds-are-measurements)).

Mutation testing is the family's gate
([its rules](docs/rules/mutation-gate.md)), which spec-core
runs on itself from its own tree. On a pull request the `mutation` job in
`ci.yml` runs the mutants of the lines it changes, and fails on one that
survives or has no coverage, unless a precise comment records it as
equivalent; on a Timeout of Stryker's clock, where one of its hit counter
is a loop caught; and on a mutant that ended in an error. A stop on time
alone is no verdict yet: each shard reruns its Timeouts of the clock alone,
with every limit four times wider (`MUTATION_LIMIT_FACTOR`, which
`vitest.mutation.config.ts` multiplies its bounds by), and the rerun's
result is the mutant's ([stops-on-time-are-rerun](docs/rules/mutation-gate.md#stops-on-time-are-rerun)). Every mutant runs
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
[nothing-measured-under-as](docs/rules/mutation-gate.md#nothing-measured-under-as)).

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
them ([equivalent-written-out-first](docs/rules/mutation-gate.md#equivalent-written-out-first); [equivalent-has-its-comment](docs/rules/mutation-gate.md#equivalent-has-its-comment)).

Vitest is on 5 here since 2026-11-08, when Stryker 10.1's runner read its
test names and the sweep of the change read as main's;
[the amendment of that day](https://github.com/spec-family/spec-core/blob/ad26cd8d38673a1e048352ea93a474b0866b6d7a/docs/adr/0008-toolchain.md#amended-2026-11-08-vitest-5-here-first) has the measurement, and the steps
the four tools followed, each with a full sweep of its own branch.

Run a tool through `npm run <script>` or `npx --no-install <tool>`, never a
bare `npx <name>`: before `npm ci` that fetches whatever the registry has
under the name. `.npmrc` has npm stop there instead, and `tests/npm.test.ts`
holds both. One of the family's own tools takes its package's full name
([full-package-names](docs/rules/tool-releases.md#full-package-names)).

Every job names the image it runs on, never a `-latest` label, which GitHub
moves: coverage and the mutation runs stay on `ubuntu-24.04`, where their
numbers were measured. `tests/runner-images.test.ts` fails a label that
names no image and a gate that leaves its own, and
[runner-images-named](docs/rules/tests-and-toolchain.md#runner-images-named) and [image-moves-on-purpose](docs/rules/tests-and-toolchain.md#image-moves-on-purpose) have the labels and the steps that
move an image, here and in the four tools.

## Changing a module

A change here reaches every tool that copies the module. So:

- Check behaviour against something outside the code: the oracle, brute
  force, the scanner it replaced. A new heuristic has a test for the input it
  must not match.
- A behaviour change a tool's user can see is written in `CHANGELOG.md` and
  in the rule that covers it, so each tool's release can say it.
- After merging, run `node scripts/vendor.mjs --into <tool> --modules …` for
  each tool that copies the module, and open that tool's PR.

## Design rules

- False positives cost more than misses; `undecided` is reported, never
  resolved by a guess.
- Comments explain why, never what. No exclamation marks, no hedging.
