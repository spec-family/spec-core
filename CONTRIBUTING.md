# Contributing

```bash
npm ci
npm run lint            # tsc --noEmit
npm test                # vitest
npm run build
npx --no-install @spec-family/spec-graph check   # every link and anchor resolves
npx --no-install @spec-family/spec-guard cites   # every name a comment cites is there
npm run test:mutation   # stryker, every mutant in one process, by hand
```

Node 22 or later. Vitest reads `src/` directly; there is no build step for the
tests.

Decisions here have names, not numbers. A new sample that is numbered like a
document needs an entry in `tests/leave-alone.ts`: without one
`tests/numbered-ids.test.ts` fails, and prints the line to paste.

npm 10, 11 and 12 install the same tree from the lockfile and run the same
suite. `npm ci` leaves the lockfile as it is under each of them; npm 10's
`npm install` writes it back without the `libc` fields npm 11 and 12 keep, so
a change to the lockfile is made with npm 11 or later.

CI runs the family's mutation gate on every pull request
(`.github/workflows/mutation.yml`, [changed-lines-gated](docs/rules/mutation-gate.md#changed-lines-gated)): the mutants of the lines it
changes, from its merge base, dealt to shards by Stryker's own estimate.
It fails on a mutant of those lines that survives or has no coverage
unless a precise comment over its line records it as equivalent, on a
Timeout of Stryker's clock (one of its hit counter is a loop caught), and
on a mutant that ended in an error. The score is reported and never a
gate: `stryker.config.mjs` has no `break`. Every mutant runs weekly, and
on demand, against `mutation-baseline.json`
(`.github/workflows/mutation-full.yml`); a mutant undetected and not in the
record fails that run, whose report writes the next record,
`baseline.next.json`.

An equivalent mutant is recorded over its line, one comment a mutant:

```ts
// mutation-equivalent next-line LogicalOperator `a && b` -> `a || b`: why no test can tell them apart.
```

The plan refutes a comment that names no mutant Stryker makes there, and the
report one whose mutant is killed. A mutant that can have no verdict at all
keeps `// Stryker disable next-line <Mutator>: <why>`, one mutator a
comment.

Stryker mutates nothing that stands under a TypeScript `as`, so nothing a
mutator reads is written under one: `lines[at - 1]!` and not
`lines[at - 1] as string`, a cast on a name, a type on the declaration or
`satisfies`. `npm test` fails a cast over anything else and names it, and the
weekly full run fails for one too ([nothing-measured-under-as](docs/rules/mutation-gate.md#nothing-measured-under-as)).

## Layout

| Path | What |
| --- | --- |
| `src/<module>/` | One module per directory; `index.ts` only re-exports. |
| `modules.json` | Which modules each module may import. |
| `tests/` | Unit, oracle, enumeration and differential tests; `boundaries.test.ts` holds the rules above. |
| `scripts/vendor.mjs` | Copies modules into a tool, and checks a tool's copy against its record and against spec-core now (`tests/vendor.test.ts`). |
| `scripts/mutation/`, `.github/workflows/mutation.yml` | The family's mutation gate: the plan, the shards' plugins, the report and the baseline ([one-copy-of-the-scripts](docs/rules/mutation-gate.md#one-copy-of-the-scripts)). The tools vendor the scripts and call the workflow at the commit they came from; this repository calls both from its own tree (`ci.yml`, `mutation-full.yml`). |
| `mutation-baseline.json` | The undetected mutants the weekly full run knows, by kind: unexplained, a Timeout of the clock, or a worker's crash. |
| `scripts/mutation-unmeasured.mjs` | Counts the places a mutator applies that stand under a TypeScript `as`, in the tree or in the full run's merged report, and fails a count above the one it records as left. |
| `scripts/bench-scan.mjs`, `.github/workflows/measure-scan.yml` | A change to the Markdown scanner or the glob matcher, measured on its branch: every scan of a corpus, and every match of a fixed set of globs against every path in it, compared with another build's, and the time each build takes over each, dispatched by hand with `ref` set to the branch and read from the log. |
| `docs/rules/` | The rules in force by name, one document a topic, the family's contract among them. `tests/rule-names.test.ts` holds the names. |
| `docs/records/` | The decisions whose reasons still matter, by date. |
| `docs/todo.md` | The work that is open, one entry under each name. |
| `docs/` | The family's shared documentation: adopting the tools, their concepts, a tutorial. |

## Adding a module

Add the directory, its entry in `modules.json` and in `package.json`'s
`exports`, and a row in the README. The boundaries test fails until all four
agree.

## Updating a tool's copy

After a change here merges, in this repository:

```bash
node scripts/vendor.mjs --into ../<tool> --modules <modules>
```

Then, in the tool, run its full verification and open a PR whose changelog
entry names this repository's commit and any behaviour change `CHANGELOG.md` here
records.
