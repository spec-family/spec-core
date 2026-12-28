/**
 * Every numbered id in a text, and what of it is not on a list.
 *
 * Decisions here have names. A number that still cites one, `ADR-0005` in a
 * comment, a title or a workflow, names a file that is gone or will be. So
 * nothing asks how a citation looks: every way to write such a number counts,
 * wherever it stands, and what may stay is written down beforehand, as a shape
 * below or as an entry of the list in `leave-alone.ts`.
 *
 * A numbered id is one of three things, in a text whose characters have been
 * folded and whose shapes have been taken out:
 *
 * 1. a run of two digits or more that starts with 0, inside a word too;
 * 2. the word ADR or ADRs, alone or as the first or the last part of a
 *    camel-case name, with the number after it where there is one;
 * 3. a digit of another script.
 *
 * Node loads this file and the list as they are, by taking the types out. So
 * neither imports a value from the other, only types, and both keep to syntax
 * that can be taken out. The comparison is given the list and the base commit.
 */

/** What may stay, and why. An id stands as `numberedIds` writes it, with ` ×n` where the file has it more than once. */
export interface Entry {
  readonly why: string;
  /** The entry ends when no tracked file starts with this any more. */
  readonly until?: string;
  /** Files whose every number may stay. */
  readonly whole?: readonly string[];
  /** Files that name an ADR as the text of a link to it at a full commit, and the repositories they may link to. */
  readonly linked?: Readonly<Record<string, readonly [string, ...string[]]>>;
  /** Files, and exactly the ids each has. */
  readonly ids?: Readonly<Record<string, string>>;
}

export interface Hit {
  /** 1-based. */
  readonly line: number;
  /** The whole word around the number, folded. */
  readonly id: string;
}

/** An id a file has more often than the list says, or less often. */
export interface Miscount {
  readonly file: string;
  readonly id: string;
  /** Where the file has it; 0 for the file's own name. */
  readonly lines: readonly number[];
  readonly listed: number;
}

export interface Leftovers {
  readonly miscounts: readonly Miscount[];
  /** What the list says of files and folders that is not so. */
  readonly stale: readonly string[];
}

/** A character by its code. A line's end becomes a blank, so that no line is added. */
function character(code: number): string {
  const known = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
  const char = known ? String.fromCodePoint(code) : ' ';
  return char === '\n' || char === '\r' ? ' ' : char;
}

const INVISIBLE = /\p{Cf}/gu;

/**
 * One way to write what can be written in several: full-width and other
 * compatibility forms, invisible characters, percent escapes and character
 * references by number. No line is added or lost. Invisible characters go
 * twice: one may stand inside an escape, and an escape may stand for one.
 */
export function fold(text: string): string {
  return text
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(/&#[xX]([0-9a-fA-F]{1,6});/g, (_, hex: string) => character(Number.parseInt(hex, 16)))
    .replace(/&#(\d{1,7});/g, (_, digits: string) => character(Number(digits)))
    .replace(/%([2-7][0-9a-fA-F])/g, (_, hex: string) => character(Number.parseInt(hex, 16)))
    .normalize('NFKC')
    .replace(INVISIBLE, '');
}

/**
 * The address of a Markdown file of the family at a full commit, with its
 * anchor. What it shows cannot change or go away. It ends where the pattern
 * does: what follows is read like any text. The groups are the repository, the
 * commit, the path and the anchor.
 */
export const PINNED =
  'https://github\\.com/spec-family/(spec-(?:core|brief|graph|guard|harness))/blob/([0-9a-f]{40})/((?:[A-Za-z0-9._-]+/)*[A-Za-z0-9._-]+\\.md)(?![A-Za-z0-9_-])(?:#([a-z0-9-]+)(?![A-Za-z0-9_-]))?';

/** Forms with digits that never are the number of a document. Each spares something in the tree, or it is not here. */
export const SHAPES: ReadonlyMap<string, RegExp> = new Map([
  ['a pinned address', new RegExp(PINNED, 'g')],
  ['a character escape', /\\u\{[0-9a-fA-F]{1,6}\}|\\u[0-9a-fA-F]{4}|\\U[0-9a-fA-F]{8}|\\x[0-9a-fA-F]{2}|(?<![\p{L}\p{N}])U\+[0-9A-F]{4,6}(?![0-9A-Za-z])/gu],
  ['a hexadecimal number', /(?<![\p{L}\p{N}_])0x[0-9a-fA-F_]+(?![\p{L}\p{N}])/gu],
  ['the hash of a package', /(?<![\p{L}\p{N}])sha(?:256|384|512)-[A-Za-z0-9+/]{40,}={0,2}/gu],
  // With a letter and a digit: seven digits alone are a number.
  ['a commit or a hash', /(?<![\p{L}\p{N}_-])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,64}(?![\p{L}\p{N}_-])/gu],
  ['a date', /(?<![\p{L}\p{N}_])[12]\d{3}-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01])(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?)?)?(?!\d)/gu],
  ['a time or a duration', /(?<![\p{L}\p{N}_.-])(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?!\d)|(?<![\p{L}\p{N}_])\d+[hm][0-5]\d[ms](?![\p{L}\p{N}])/gu],
  ['a fraction or thousands', /(?<![\p{L}\p{N}_.,])(?:0|[1-9]\d*)(?:\.\d+)+(?![\p{L}\p{N}])|(?<![\p{L}\p{N}_.,-])[1-9]\d{0,2}(?:[,_]\d{3})+(?!\d)/gu],
]);

/** Stands where a shape was: no letter, no digit, and nothing that joins two words. */
const TAKEN = '\u0001';

/** The word alone in any case, then as the first and as the last part of a camel-case name. */
const WORD = /(?<!\p{L})[aA][dD][rR][sS]?(?!\p{L})|(?<!\p{L})[aA]drs?(?=\p{Lu})|(?<=\p{Ll})A(?:dr|DR)s?(?![\p{Lu}\p{Ll}])/gu;
/** From the word to a number of any size, on the same line or after the mark of the next comment line. */
const NUMBER_AFTER = /^(?:[ \t]*\n[ \t]*(?:\/\/|[*#>|])?[ \t]*|[ \t]+|[-_.:#/§]{1,2}\n?)[*`"'(#]{0,2}\d+/;
/** What may stand between the word and a number that counts by itself, for the two to be one id. */
const BETWEEN = /^[\s\-_.#:*[(`"'|>/]{0,12}$/;

/** The numbered ids of a text, in order. */
export function numberedIds(text: string, shapes: Iterable<RegExp> = SHAPES.values()): Hit[] {
  let read = fold(text);
  for (const shape of shapes) read = read.replace(shape, (all) => TAKEN + all.slice(1).replace(/[^\n]/g, ' '));

  const marks: { at: number; end: number; word: boolean }[] = [];
  for (const { 0: run, index } of read.matchAll(/\p{N}+/gu)) {
    if (/^0\d/.test(run) || /[^0-9]/.test(run)) marks.push({ at: index, end: index + run.length, word: false });
  }
  for (const { 0: word, index } of read.matchAll(WORD)) {
    const end = index + word.length;
    marks.push({ at: index, end: end + (NUMBER_AFTER.exec(read.slice(end, end + 40))?.[0].length ?? 0), word: true });
  }
  marks.sort((a, b) => a.at - b.at);

  // `ADR-0005`, `adr/0005-names` and an `ADR` whose number stands on the next line are one id each.
  const spans: { at: number; end: number; word: boolean }[] = [];
  for (const mark of marks) {
    const last = spans.at(-1);
    if (last !== undefined && (mark.at <= last.end || (last.word && !mark.word && BETWEEN.test(read.slice(last.end, mark.at))))) {
      last.end = Math.max(last.end, mark.end);
      last.word &&= mark.word;
    } else spans.push({ ...mark });
  }

  let line = 1;
  let counted = 0;
  return spans.map(({ at, end }) => {
    for (; counted < at; counted += 1) if (read[counted] === '\n') line += 1;
    const before = /[\p{L}\p{N}_]*$/u.exec(read.slice(Math.max(0, at - 200), at))?.[0] ?? '';
    const after = /^(?:-?[\p{L}\p{N}_])*/u.exec(read.slice(end, end + 200))?.[0] ?? '';
    return { line, id: (before + read.slice(at, end) + after).replace(/\s+(?:\/\/|[*#>])?\s*/g, ' ') };
  });
}

const DAY = '\\d{4}-\\d\\d-\\d\\d';
/** `[ADR-0007](address)`: the text is one number, and after it at most ", amended" and dates. */
const LINK = new RegExp(`(?<!!)\\[ADR-(\\d{4})((?:,\\s+amended\\s+${DAY}(?:(?:,|\\s+and)\\s+${DAY})*)?)\\]\\((${PINNED})\\)`, 'g');

/** The text without the number of each link that shows the ADR it names at a full commit, and the repositories those lead to. One of spec-core has to be at `base`. */
function withoutLinks(text: string, repositories: readonly string[], base: string): { readonly text: string; readonly reached: ReadonlySet<string> } {
  const reached = new Set<string>();
  const left = text.replace(LINK, (all, number: string, amended: string, address: string, repository: string, commit: string, path: string) => {
    if (!repositories.includes(repository) || !new RegExp(`^docs/adr/${number}-[^/]+$`).test(path) || (repository === 'spec-core' && commit !== base)) return all;
    reached.add(repository);
    return `[${amended}](${address})`;
  });
  return { text: left, reached };
}

/** `ADR-0007 ×2, adr-tools` as a map. Not an object: `constructor` can be an id. */
function counts(ids: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const item of ids.split(', ')) {
    const [, id = item, times = '1'] = /^(.+) ×(\d+)$/u.exec(item) ?? [];
    out.set(id, (out.get(id) ?? 0) + Number(times));
  }
  return out;
}

/** The files the list names in two places of which one is not read. Ids under several reasons are added, and stand beside links, so both of those are fine. */
function twice(list: readonly Entry[]): string[] {
  const whole = list.flatMap((entry) => entry.whole ?? []);
  const linked = list.flatMap((entry) => Object.keys(entry.linked ?? {}));
  const ids = list.flatMap((entry) => Object.keys(entry.ids ?? {}));
  const again = (files: readonly string[]): string[] => files.filter((file, index) => files.indexOf(file) !== index);
  return [
    ...[...new Set([...again(whole), ...whole.filter((file) => linked.includes(file) || ids.includes(file))])].map((file) => `${file} is on the list as a whole, and a second time. A whole file has no other place there.`),
    ...[...new Set(again(linked))].map((file) => `${file} is on the list for its links twice. One entry names all its repositories.`),
  ];
}

/** The files compared with the list: every id has to be an entry's, and every entry has to have its ids, as often as it says. */
export function leftovers(files: ReadonlyMap<string, string>, list: readonly Entry[], base: string): Leftovers {
  const whole = new Set(list.flatMap((entry) => entry.whole ?? []));
  const linked = new Map(list.flatMap((entry) => Object.entries(entry.linked ?? {})));
  const listed = new Map<string, Map<string, number>>();
  for (const [file, ids] of list.flatMap((entry) => Object.entries(entry.ids ?? {}))) {
    const sum = listed.get(file) ?? new Map<string, number>();
    for (const [id, times] of counts(ids)) sum.set(id, (sum.get(id) ?? 0) + times);
    listed.set(file, sum);
  }

  const stale = twice(list);
  for (const { until, why } of list) {
    if (until !== undefined && ![...files.keys()].some((file) => file.startsWith(until))) stale.push(`${until} is gone, and this entry was to go with it: ${why}`);
  }
  for (const file of [...whole, ...linked.keys(), ...listed.keys()]) if (!files.has(file)) stale.push(`${file} is on the list, and is not in the repository.`);

  const miscounts: Miscount[] = [];
  for (const [file, content] of files) {
    const repositories = linked.get(file) ?? [];
    const { text, reached } = withoutLinks(content, repositories, base);
    for (const repository of repositories) if (!reached.has(repository)) stale.push(`${file} is on the list for links to an ADR of ${repository}, and has none.`);
    const found = [...numberedIds(file).map(({ id }) => ({ line: 0, id })), ...numberedIds(text)];
    if (whole.has(file)) {
      if (found.length === 0) stale.push(`${file} is on the list as a whole, and has no number.`);
      continue;
    }
    const lines = new Map([...(listed.get(file)?.keys() ?? [])].map((id): [string, number[]] => [id, []]));
    for (const { line, id } of found) lines.set(id, [...(lines.get(id) ?? []), line]);
    for (const [id, at] of lines) {
      const allowed = listed.get(file)?.get(id) ?? 0;
      if (at.length !== allowed) miscounts.push({ file, id, lines: at, listed: allowed });
    }
  }
  return { miscounts, stale };
}

const times = (id: string, count: number): string => (count === 1 ? id : `${id} ×${count}`);

/** The lines a file needs on the list so that these miscounts are none: the whole line, under each reason the file has. A new number may also need a reason of its own. */
function finished(file: string, wrong: readonly Miscount[], list: readonly Entry[]): string[] {
  const reasons = list.filter((entry) => Object.hasOwn(entry.ids ?? {}, file));
  const lines = (reasons.length === 0 ? [undefined] : reasons).map((entry) => {
    const own = entry?.ids?.[file];
    const ids = own === undefined ? new Map<string, number>() : counts(own);
    const before = [...ids].join();
    for (const { id, lines: at, listed } of wrong) {
      const here = ids.get(id) ?? 0;
      if (at.length > listed || here > 0) ids.set(id, Math.max(0, here + at.length - listed));
    }
    if ([...ids].join() === before) return '';
    const line = [...ids].filter(([, count]) => count > 0).map(([id, count]) => times(id, count)).join(', ');
    return `${reasons.length > 1 ? `    // ${entry?.why}\n` : ''}    ${line === '' ? `delete the line of '${file}'` : `'${file}': ${line.includes("'") ? JSON.stringify(line) : `'${line}'`},`}`;
  });
  const more = reasons.length > 0 && wrong.some(({ lines: at, listed }) => at.length > listed);
  return [...lines.filter((line) => line !== ''), ...(more ? ['    or under another reason, a line of its own with the new number'] : [])];
}

/** What to do about it, for a reader who has never seen the list. Empty when nothing is wrong. */
export function message({ miscounts, stale }: Leftovers, list: readonly Entry[], base: string): string {
  const more = miscounts.filter(({ lines, listed }) => lines.length > listed);
  const fewer = miscounts.filter(({ lines, listed }) => lines.length < listed);
  const out: string[] = [];
  if (more.length > 0) {
    const named = more.map(({ file, lines, id, listed }) => {
      const at = lines.filter((line) => line > 0).join();
      return [`  ${file}${at === '' ? '' : `:${at}`}${lines.includes(0) ? ' (its name)' : ''}`, `${times(id, lines.length)}${listed === 0 ? '' : `, ${listed} on the list`}`] as const;
    });
    const width = Math.min(60, Math.max(...named.map(([where]) => where.length)));
    out.push(
      'Decisions here have names, not numbers. These numbers have to go, or be on the list:',
      ...named.map(([where, what]) => `${where.padEnd(width)}    ${what}`),
      "- It cites a decision: write the rule's name. [[rule-name]] in a comment,",
      '  [rule-name](docs/rules/topic.md#rule-name) in Markdown. docs/rules/ has them.',
      '- It cites text that no rule took over: link to the old document at commit',
      `  ${base}, in words and without its number.`,
      '- It may stay if it is a sample of a made-up project, if it names something of',
      '  another project, or if its digits name no document. Then it goes on the list,',
      '  tests/leave-alone.ts, under that reason.',
    );
  }
  if (fewer.length > 0) {
    out.push(
      'The list, tests/leave-alone.ts, has numbers that are gone:',
      ...fewer.map(({ file, id, lines, listed }) => `  ${file} has ${lines.length === 0 ? `no ${id}` : times(id, lines.length)}, the list ${times(id, listed)}.`),
    );
  }
  if (miscounts.length > 0) {
    const files = [...new Set([...more, ...fewer].map(({ file }) => file))];
    out.push('The finished line of each file on the list:', ...files.flatMap((file) => finished(file, miscounts.filter((one) => one.file === file), list)));
  }
  if (stale.length > 0) out.push('The list, tests/leave-alone.ts, does not fit the repository:', ...stale.map((line) => `  ${line}`));
  return out.join('\n');
}

/**
 * Every file git tracks, by name. `listing` is what `git ls-files -s -z`
 * prints. A file that cannot be read as text is an error and never left out.
 */
export function tracked(listing: string, read: (file: string) => Uint8Array): Map<string, string> {
  const files = new Map<string, string>();
  for (const line of listing.split('\0').filter((item) => item !== '')) {
    const [, mode = '', file = ''] = /^(\d+) [0-9a-f]+ \d\t([^]+)$/.exec(line) ?? [];
    if (mode !== '100644' && mode !== '100755') throw new Error(`${file || line} is not a plain file: git has it with mode ${mode || 'unknown'}.`);
    let bytes: Uint8Array;
    try {
      bytes = read(file);
    } catch (cause) {
      throw new Error(`${file} is tracked by git, and cannot be read from the checkout.`, { cause });
    }
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch (cause) {
      throw new Error(`${file} is not UTF-8.`, { cause });
    }
    if (text.includes('\0')) throw new Error(`${file} holds a NUL, so it is no text.`);
    files.set(file, text);
  }
  if (files.size === 0) throw new Error('git lists no file here.');
  return files;
}
