/**
 * What may stay of the numbers that `numbered-ids.ts` finds, and why.
 *
 * An entry holds a file as a whole, or the ids it has, or the links by which it
 * names an ADR at a full commit. Ids are compared for equality, with ` ×n`
 * where a file has one more than once: one more fails, and so does one fewer.
 * A file may stand under several reasons; then the counts of an id are added.
 * A failure of `numbered-ids.test.ts` prints the finished line to paste.
 *
 * The reasons say "of a made-up project", since a sample may well be called
 * ADR-0005. A number that cites a decision of this family fits none of them.
 *
 * An id stands as it is read in the source. So `tADR-7`, `bADR` and `u00g1`
 * are what an escape leaves in front of a word: a tab, a word boundary, and a
 * character's code that is wrong on purpose.
 *
 * Data only: the types come out when Node loads the file, and it imports no
 * value.
 */

import type { Entry } from './numbered-ids.js';

/** The last commit whose rules stand in the numbered ADRs. A link to one of spec-core's ADRs, or to the table of where they went, shows it there. */
export const BASE = 'ad26cd8d38673a1e048352ea93a474b0866b6d7a';

export const LIST: readonly Entry[] = [
  {
    why: 'The numbered documents, their index and the table of where each section went. The pull request that deletes them deletes this entry.',
    until: 'docs/adr/',
    whole: [
      'docs/adr/0001-one-core-copied-by-hash.md',
      'docs/adr/0002-pure-and-total.md',
      'docs/adr/0003-glob-dialects.md',
      'docs/adr/0004-markdown-structure.md',
      'docs/adr/0005-the-family-contract.md',
      'docs/adr/0006-five-tools-not-eleven.md',
      'docs/adr/0007-verification.md',
      'docs/adr/0008-toolchain.md',
      'docs/adr/0009-versions-before-1-0.md',
      'docs/adr/0010-the-family-mutation-gate.md',
      'docs/adr/README.md',
      'docs/reconciliation.md',
    ],
  },
  {
    why: 'This list, and the numbers that its test makes up.',
    whole: [
      'tests/leave-alone.ts',
      'tests/numbered-ids.test.ts',
    ],
  },
  {
    why: "What names the folder docs/adr/ while it is there: a comment, an ignore, a test's special case. It goes with the folder.",
    until: 'docs/adr/',
    ids: {
      '.github/workflows/ci.yml': 'adr, ADRs ×2',
      '.spec-graph.json': 'adr',
      'docs/todo.md': 'ADRs',
      'tests/action-pins.test.ts': 'adr',
      'tests/names.test.ts': 'adr/0005-the-family-contract',
      'tests/organization.test.ts': 'adr, adr/0001-one-core-copied-by-hash, adr/0005-the-family-contract ×2',
      'tests/rule-names.test.ts': 'adr',
    },
  },
  {
    why: 'Frozen copies of what a tool did before the shared core. They stay as they were, so that a test can compare with them.',
    whole: [
      'tests/markdown/reference/spec-brief/frontmatter.ts',
      'tests/markdown/reference/spec-graph/markdown.ts',
      'tests/markdown/reference/spec-graph/types.ts',
      'tests/markdown/reference/spec-graph/yaml.ts',
      'tests/markdown/reference/spec-guard/parser.ts',
      'tests/markdown/reference/spec-guard/types.ts',
      'tests/pattern/reference/spec-graph-glob.ts',
      'tests/pattern/reference/spec-guard-glob.ts',
      'tests/reference/graph-0.29.0-stem.ts',
    ],
  },
  {
    why: 'File names as real repositories have them, the data of a test. Every line of the file is one.',
    whole: [
      'tests/records/corpus.ts',
    ],
  },
  {
    why: 'History: the changelog says what was decided on its day. A number stands there as the text of a link to that ADR.',
    linked: {
      'CHANGELOG.md': ['spec-core'],
    },
  },
  {
    why: "An ADR of another tool, by a link to it. It stands until that tool's own decisions have names.",
    linked: {
      'docs/adopting.md': ['spec-brief', 'spec-harness'],
      'docs/concepts.md': ['spec-brief', 'spec-graph', 'spec-guard', 'spec-harness'],
      'docs/overview.md': ['spec-harness'],
    },
  },
  {
    why: "An ADR of another tool, named in a comment or a todo. It stands until that tool's own decisions have names.",
    ids: {
      'docs/todo.md': 'ADR-0010, ADR-0004, adr/0003-mutation-testing',
      'scripts/mutation-unmeasured.mjs': 'ADR-0003',
      'src/jsonrpc/mcp.ts': 'ADR-0012',
      'src/markdown/registers.ts': 'ADR-0009',
      'src/pattern/regex.ts': 'ADR-0017 ×2',
      'tests/pattern/regex.test.ts': 'ADR-0017',
    },
  },
  {
    why: "The word ADR for the kind of document, with no number: the tools read other people's.",
    ids: {
      'CHANGELOG.md': 'ADR ×3, ADRs',
      'docs/adopting.md': 'ADRs ×4, adr ×2',
      'docs/concepts.md': 'ADR ×3',
      'docs/overview.md': 'ADR ×17, ADRs ×4, adrs, adr ×2',
      'docs/records/2026-09-26-five-tools-not-eleven.md': 'ADRs',
      'docs/records/2026-12-13-one-grammar-for-record-names.md': 'ADR ×2, adr',
      'docs/rules/document-status.md': 'ADR, ADRs',
      'docs/rules/markdown-reading.md': 'ADR',
    },
  },
  {
    why: 'A sample of a made-up project, or the name of something of another project, in guides, rules, records and todos.',
    ids: {
      'CHANGELOG.md': 'adr-0001-use-postgres ×2, adr-0007 ×2',
      'docs/adopting.md': '012',
      'docs/concepts.md': '012-rotate-tokens, 012, ADR-0007 ×3, 0012, ADR-0011',
      'docs/overview.md': 'adr-schema, 06-sensors',
      'docs/records/2026-12-13-one-grammar-for-record-names.md': 'ADR-2026, adr-0001-use-postgres ×3, ADR-0001, ADR-0007, adr-0003-root, adr-001-use-x, 012, adr-N, 0002-y, 0001-x, 0008, adr-0007 ×2',
      'docs/rules/document-status.md': 'ADR-0005, 0005-example, ADR-2 ×2, adr-tools ×2, adr-template, 0000-template, ADR-0007',
      'docs/rules/glob-dialects.md': 'adr ×3',
      'docs/rules/tool-output.md': 'adr/0003-billing',
      'docs/todo.md': '0003-template-engine ×2, ADR-3, ADR-9, adr-tools, adr-new',
      'docs/tutorial.md': 'ADRs ×3, adr/0001-dependencies-point-inward ×6, adr/0002-money-is-decimal ×5, ADR-0001 ×9, ADR-0002 ×6, 0001-dependencies-point-inward, ADR ×2, 001_compute-interest-in-decimal ×16, 001 ×27, 002 ×13, 002_record-every-transfer ×7, 001-compute-interest ×3, 001-1 ×14, adr, 002-record-every-transfer',
      'scripts/tutorial.mjs': '002 ×7, BRIEF_002 ×2, ADRs ×2, adr/0001-dependencies-point-inward ×4, 001_compute-interest-in-decimal ×3, 001 ×6, 002_record-every-transfer ×4, 001-1, ADR-0001, adr/0002-money-is-decimal, ADR-0002',
    },
  },
  {
    why: 'A sample of a made-up project, in the code that reads numbered names and in its tests.',
    ids: {
      'src/markdown/registers.ts': 'adr',
      'src/records/names.ts': '0014-x',
      'src/records/stem.ts': 'adr ×2, ADR ×6, adrs ×2, ADR-0007 ×4, 0007 ×2, 0007-sharding, adr/0007, adr-0007, adr-0001-x',
      'src/records/vector.ts': 'adr ×15, adr/0007-sharding, 0007 ×4, 0014-a, 0014, adr-0001-use-postgres ×4, 0001 ×4, adr-0007 ×4, ADR-0007-x, ADR ×3, adr-001-use-x ×2, 001, 0002-y ×3, 0002 ×2, 0001-x ×3, 0008 ×5, ADR-0007 ×5, adr/1234567-x ×2, adr/0001x ×2, 012-rotate-tokens ×2, 012, 012-rotate',
      'tests/markdown/annotations.test.ts': 'ADR-0001',
      'tests/markdown/corpus.ts': 'ADR-0007',
      'tests/markdown/differential-brief.test.ts': '012, ADR, adr/0001',
      'tests/markdown/differential-graph.test.ts': 'ADR-0007 ×2',
      'tests/markdown/links.test.ts': '0007-thing ×3',
      'tests/markdown/registers.test.ts': 'ADR',
      'tests/numbered-ids.ts': 'ADR-0005 ×2, ADR ×6, ADRs, adr/0005-names, ADR-0007 ×2, adr, adr-tools',
      'tests/organization.test.ts': 'ADR-0099',
      'tests/path.test.ts': 'adr/0001 ×10, adr/./0001, adr ×2, 0001, 002_x ×2, ADR ×2',
      'tests/pattern/glob.test.ts': 'adr ×13, adr/0001 ×2',
      'tests/pattern/regex.test.ts': 'adr ×10, adr/0001 ×8, ADR ×8, 0007 ×2, adr-000 ×2, ADR-0007, adr_0007, adr/0001-hand-written, bADR',
      'tests/records/names.test.ts': '0014-a, adr-0007',
      'tests/records/scan.test.ts': 'adr',
      'tests/records/stem.test.ts': '0014-a ×5, 0014, 0007 ×13, ADR-0007-x ×3, ADR ×17, adr_7, adr ×15, 0007x, ADR-0007 ×9, ADR-7 ×4, adr/0007 ×3, adrs ×2, Adr, adr-0001-use-postgres ×10, adr-0003-root ×2, adr-0007 ×6, 0002-y ×3, ADR.7, ADR_7, tADR-7, ADR-123456, ADR-1234567, ADR-0007x, ADR--7, adr-0007-x ×2, 0999',
      'tests/records/vector.test.ts': 'adr ×2, adr-0001-use-postgres ×2, adr-001-use-x, adr-0007, ADR-0007, 0002-y, 0001-x, 0008, adr/0007-sharding',
      'tests/report.test.ts': '001-a ×3, 001 ×6, 002, 003-c, 007-x ×5, adr/1, adr/2, ADR-1 ×4',
      'tests/text.test.ts': 'ADR, ADR-0003',
    },
  },
  {
    why: 'Digits that name no document: a scalar with a leading zero, part of a date, a character by its code, an offset, a digit of another script.',
    ids: {
      'scripts/tutorial.mjs': '0000 ×2',
      'src/markdown/frontmatter.ts': '035',
      'src/records/vector.ts': '01-x',
      'tests/markdown/commits.test.ts': '0123456789abcdef0123456789ABCDEF01234567 ×3',
      'tests/markdown/differential-brief.test.ts': '035',
      'tests/markdown/differential-graph.test.ts': 'aZ09',
      'tests/markdown/frontmatter.test.ts': '035 ×6, 〇',
      'tests/markdown/github-anchors.ts': '٣, ٣-arabic-digit, x0000041, x00000041, x000000041 ×2, 00000065, 000000065 ×2',
      'tests/mutation-gate.test.ts': '01, 04',
      'tests/numbered-ids.ts': '01 ×2',
      'tests/pattern/regex.test.ts': '007 ×2, 00071, 000 ×2, u00, u00g1 ×2, 07',
      'tests/records/names.test.ts': '01 ×7, 00-01, 00 ×3, 0999-01-01, 01-01 ×2, 0123456789, 0999, 02, 04',
      'tests/records/stem.test.ts': '01-x ×2, 01 ×3, 0999-01-01-x, 01-01-x, 0999-01-01, 01-01',
    },
  },
];
