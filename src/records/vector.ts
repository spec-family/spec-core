/**
 * The conformance vector: the cases every tool that copies `records` runs
 * its own reading over, and must agree on with this module, apart from the
 * exceptions listed here with their reasons. A disagreement that is not
 * listed fails that tool's suite.
 *
 * It is copied with the module and only tests import it; `index.ts` does not
 * export it (docs/records/2026-12-13-one-grammar-for-record-names.md).
 */

/** A file, how its stem reads, and the record it names without and with its stem declared as its `id`. */
export type VectorStem = {
  readonly path: string;
  readonly reading: 'dated' | 'numbered' | 'slug' | 'other';
  /** For a numbered stem, its prefix as written (null for a bare number) and its digits. */
  readonly number: { readonly prefix: string | null; readonly digits: string } | null;
  /** `recordNameOfFile(path, null)`. */
  readonly named: string | null;
  /** `recordNameOfFile(path, stem)`, the stem declared where `declaredBy` says. */
  readonly declared: string | null;
  readonly declaredBy: 'front matter' | 'directive';
};

/** A heading's text, and whether the whole of it is a slug. */
export type VectorHeading = { readonly text: string; readonly slug: boolean };

/** One span `scanNameCitations` finds under `[[{slug}]]`. */
export type VectorSpan =
  | { readonly kind: 'citation'; readonly written: string; readonly name: string }
  | { readonly kind: 'malformed'; readonly written: string; readonly why: string };

/** A comment's text and every span in it, in order. */
export type VectorComment = { readonly text: string; readonly found: readonly VectorSpan[] };

/**
 * A branch, and the brief ids it may name under `brief/{id}`: after the
 * template's prefix, the run of letters, digits and hyphens up to the first
 * `_`, `/`, `.` or the end, and each start of that run that ends before a
 * hyphen or at the run's end and opens with a letter or a digit. spec-harness
 * takes the longest that names a brief, and refuses two.
 */
export type VectorBranch = { readonly branch: string; readonly candidates: readonly string[] };

/** A case where one tool's reading may differ from this module's, and why. */
export type VectorException = {
  readonly tool: 'spec-brief' | 'spec-graph' | 'spec-guard' | 'spec-harness';
  readonly subject: string;
  readonly reason: string;
};

export type RecordVector = {
  readonly stem: readonly VectorStem[];
  readonly heading: readonly VectorHeading[];
  readonly comment: readonly VectorComment[];
  readonly branch: readonly VectorBranch[];
  readonly exception: readonly VectorException[];
};

export const RECORD_VECTOR: RecordVector = {
  stem: [
    { path: 'docs/records/2026-12-13-one-grammar-for-record-names.md', reading: 'dated', number: null, named: '2026-12-13-one-grammar-for-record-names', declared: '2026-12-13-one-grammar-for-record-names', declaredBy: 'front matter' },
    { path: 'docs/records/2026-11-11-vendor-the-checks.md', reading: 'dated', number: null, named: '2026-11-11-vendor-the-checks', declared: '2026-11-11-vendor-the-checks', declaredBy: 'front matter' },
    { path: 'docs/records/2024-02-29-leap-day.md', reading: 'dated', number: null, named: '2024-02-29-leap-day', declared: '2024-02-29-leap-day', declaredBy: 'front matter' },
    { path: 'docs/records/2026-02-29-no-leap-day.md', reading: 'dated', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/2026-13-01-x.md', reading: 'dated', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/2026-11-11T1030-x.md', reading: 'dated', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/2026-11-11.md', reading: 'dated', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/2026-11-11_notes.md', reading: 'dated', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/adr/2026-11-11-node-22-floor.md', reading: 'dated', number: null, named: '2026-11-11-node-22-floor', declared: '2026-11-11-node-22-floor', declaredBy: 'front matter' },
    { path: 'docs/records/20200925-use-markdown.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/adr/0007-sharding.md', reading: 'numbered', number: { prefix: null, digits: '0007' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/0014-a.md', reading: 'numbered', number: { prefix: null, digits: '0014' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/adr/adr-0001-use-postgres.md', reading: 'numbered', number: { prefix: 'adr', digits: '0001' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/adr/adr-0007.md', reading: 'numbered', number: { prefix: 'adr', digits: '0007' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/adr-0007.md', reading: 'numbered', number: { prefix: 'adr', digits: '0007' }, named: null, declared: 'adr-0007', declaredBy: 'front matter' },
    { path: 'docs/records/ADR-0007-x.md', reading: 'numbered', number: { prefix: 'ADR', digits: '0007' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/oauth2-login.md', reading: 'numbered', number: { prefix: 'oauth', digits: '2' }, named: null, declared: 'oauth2-login', declaredBy: 'front matter' },
    { path: 'docs/records/node-22-floor.md', reading: 'numbered', number: { prefix: 'node', digits: '22' }, named: null, declared: 'node-22-floor', declaredBy: 'front matter' },
    { path: 'docs/records/sha256-pins.md', reading: 'numbered', number: { prefix: 'sha', digits: '256' }, named: null, declared: 'sha256-pins', declaredBy: 'front matter' },
    { path: 'docs/records/wasmtime-50.md', reading: 'numbered', number: { prefix: 'wasmtime', digits: '50' }, named: null, declared: 'wasmtime-50', declaredBy: 'front matter' },
    { path: 'docs/records/rfc-2119-notes.md', reading: 'numbered', number: { prefix: 'rfc', digits: '2119' }, named: null, declared: 'rfc-2119-notes', declaredBy: 'front matter' },
    { path: 'docs/rfcs/rfc-2119-notes.md', reading: 'numbered', number: { prefix: 'rfc', digits: '2119' }, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/http2-push.md', reading: 'numbered', number: { prefix: 'http', digits: '2' }, named: null, declared: 'http2-push', declaredBy: 'directive' },
    { path: 'docs/decisions/use-postgres.md', reading: 'slug', number: null, named: 'use-postgres', declared: 'use-postgres', declaredBy: 'front matter' },
    { path: 'docs/records/phase-1-x.md', reading: 'slug', number: null, named: 'phase-1-x', declared: 'phase-1-x', declaredBy: 'front matter' },
    { path: 'docs/records/sprint-12-review.md', reading: 'slug', number: null, named: 'sprint-12-review', declared: 'sprint-12-review', declaredBy: 'front matter' },
    { path: 'docs/records/v1-notes.md', reading: 'slug', number: null, named: 'v1-notes', declared: 'v1-notes', declaredBy: 'front matter' },
    { path: 'docs/records/x-y.md', reading: 'slug', number: null, named: 'x-y', declared: 'x-y', declaredBy: 'front matter' },
    { path: 'docs/README.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/Use_Postgres.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/Use-Postgres.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/con.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
    { path: 'docs/records/use-postgres.draft.md', reading: 'other', number: null, named: null, declared: null, declaredBy: 'front matter' },
  ],
  heading: [
    { text: 'oauth2-login', slug: true },
    { text: 'node-22-floor', slug: true },
    { text: 'phase-1', slug: true },
    { text: 'use-postgres', slug: true },
    { text: 'Node 22 is the floor', slug: false },
    { text: 'ADR-0007: Use Postgres', slug: false },
    { text: 'Use-Postgres', slug: false },
    { text: 'postgres', slug: false },
    { text: '2026-12-13-one-grammar-for-record-names', slug: false },
  ],
  comment: [
    { text: '// see [[use-postgres]]', found: [{ kind: 'citation', written: '[[use-postgres]]', name: 'use-postgres' }] },
    { text: '// [[2026-12-13-one-grammar-for-record-names]] says why', found: [{ kind: 'citation', written: '[[2026-12-13-one-grammar-for-record-names]]', name: '2026-12-13-one-grammar-for-record-names' }] },
    { text: '// [[x-y]] and [[y-z]]', found: [{ kind: 'citation', written: '[[x-y]]', name: 'x-y' }, { kind: 'citation', written: '[[y-z]]', name: 'y-z' }] },
    { text: '// [[[x-y]]]', found: [{ kind: 'citation', written: '[[x-y]]', name: 'x-y' }] },
    { text: '// [[X-Y]]', found: [{ kind: 'malformed', written: '[[X-Y]]', why: 'upper case' }] },
    { text: '// [[x_y-z]]', found: [{ kind: 'malformed', written: '[[x_y-z]]', why: 'an underscore' }] },
    { text: '// [[x--y]]', found: [{ kind: 'malformed', written: '[[x--y]]', why: 'two hyphens together' }] },
    { text: '// [[-x-y]]', found: [{ kind: 'malformed', written: '[[-x-y]]', why: 'a hyphen at its start' }] },
    { text: '// [[2026-02-30-x]]', found: [{ kind: 'malformed', written: '[[2026-02-30-x]]', why: 'a date that is no day of the calendar' }] },
    { text: '// [[\uFF58-y]]', found: [{ kind: 'malformed', written: '[[\uFF58-y]]', why: 'a character other than a-z, 0-9 and -' }] },
    { text: '// [[\u0445-y]]', found: [{ kind: 'malformed', written: '[[\u0445-y]]', why: 'a character other than a-z, 0-9 and -' }] },
    { text: '// [[x-y|label]]', found: [{ kind: 'malformed', written: '[[x-y|label]]', why: 'a label after |' }] },
    { text: '// [[ x-y ]]', found: [{ kind: 'malformed', written: '[[ x-y ]]', why: 'spaces around the name' }] },
    { text: '// [[a-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb]]', found: [{ kind: 'malformed', written: '[[a-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb]]', why: 'more than 100 characters' }] },
    { text: '// [[a-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb]]', found: [{ kind: 'citation', written: '[[a-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb]]', name: 'a-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' }] },
    { text: '[[package]]', found: [] },
    { text: '[[tool.poetry]]', found: [] },
    { text: '--[[ deprecated: use foo ]]', found: [] },
    { text: 'const grid = [[1, 2], [3, 4]];', found: [] },
    { text: '[[deprecated("use x")]] int f();', found: [] },
    { text: '[[gnu::always_inline]] inline void g();', found: [] },
    { text: 'if [[ -n "$x" ]]; then', found: [] },
    { text: 'see [[Some Page]]', found: [] },
    { text: '// [[x-y\n// ]]', found: [] },
  ],
  branch: [
    { branch: 'brief/012-rotate-tokens', candidates: ['012', '012-rotate', '012-rotate-tokens'] },
    { branch: 'brief/rotate-tokens', candidates: ['rotate', 'rotate-tokens'] },
    { branch: 'brief/rotate-tokens_fix', candidates: ['rotate', 'rotate-tokens'] },
    { branch: 'brief/rotate-tokens/part-2', candidates: ['rotate', 'rotate-tokens'] },
    { branch: 'brief/BR-7.x', candidates: ['BR', 'BR-7'] },
    { branch: 'brief/2026-12-13-rotate-tokens', candidates: ['2026', '2026-12', '2026-12-13', '2026-12-13-rotate', '2026-12-13-rotate-tokens'] },
    { branch: 'brief/-x', candidates: [] },
    { branch: 'main', candidates: [] },
  ],
  exception: [
    {
      tool: 'spec-graph',
      subject: 'docs/adr/use-postgres.md titled # ADR-0007: Use Postgres',
      reason: 'graph keeps the number a heading gives an undated slug stem with no escape, as it read before names, and warns when the number is foreign to the directory; a {slug} family names the same document use-postgres',
    },
    {
      tool: 'spec-graph',
      subject: 'a slug in prose whose leading token reads as a number of a family that exists',
      reason: 'BARE_REF reads it as that number; the positions property lists it, and it fails closed only under --strict',
    },
    {
      tool: 'spec-guard',
      subject: 'a file a {slug} glob reaches whose stem reads as numbered',
      reason: 'guard refuses it unless the escape names it, where core reads the number',
    },
    {
      tool: 'spec-guard',
      subject: 'docs/records/http2-push.md',
      reason: 'guard reads the escape from front matter only, so a directive-declared id is refused, which fails closed',
    },
    { tool: 'spec-guard', subject: 'sprint-12', reason: 'a {n} family reads the digits after any literal prefix, where core reads a part' },
    { tool: 'spec-guard', subject: 'phase-1', reason: 'a {n} family reads the digits after any literal prefix, where core reads a part' },
    { tool: 'spec-guard', subject: 'week-3', reason: 'a {n} family reads the digits after any literal prefix, where core reads a part' },
    { tool: 'spec-guard', subject: 'v2', reason: 'a {n} family reads the digits after any literal prefix, where core reads a part' },
    { tool: 'spec-guard', subject: 'decision-record-7', reason: 'a {n} family reads the digits after a prefix of two words, where core reads a slug' },
    { tool: 'spec-guard', subject: 'abcdefghijklmnopq-1', reason: 'a {n} family reads a prefix of any length, where core reads no number after a prefix longer than 16 characters' },
    { tool: 'spec-guard', subject: '1234567-x', reason: 'a {n} family reads seven digits or more, where core reads no number' },
    { tool: 'spec-guard', subject: '0001x', reason: 'a {n} family reads digits a letter follows, where core reads no number' },
    {
      tool: 'spec-brief',
      subject: 'idFromName',
      reason: 'brief cuts a file name at its separator to find the id, so it reads a prefix of what core reads as one slug',
    },
  ],
};
