/**
 * Templates and the citation scanner: every refusal with its witness, the
 * three answers an inner text gets, and with fuzz the round trip, soundness,
 * completeness and any template the constructor accepts.
 */

import { describe, expect, it } from 'vitest';

import { makeNameTemplate, parseRecordName, scanNameCitations, whyNotARecordName, type NameScan, type NameTemplate } from '../../src/records/index.js';
import { pick, random, type Rand } from '../markdown/corpus.js';

function template(text: string): NameTemplate {
  const made = makeNameTemplate(text);
  if (!('template' in made)) throw new Error(`refused ${text}: ${made.error}`);
  return made.template;
}

const WIKI = template('[[{slug}]]');
const scan = (text: string): NameScan[] => scanNameCitations(text, WIKI);
/** Each span as `kind written` and the name or the reason. */
const brief = (spans: readonly NameScan[]): string[] => spans.map((s) => (s.kind === 'citation' ? `citation ${s.written} ${s.record.name}` : `malformed ${s.written} ${s.why}`));

describe('makeNameTemplate', () => {
  it.each([
    ['[[{slug}]]', '[[', ']]'],
    ['see:{slug};', 'see:', ';'],
    ['@{slug};', '@', ';'],
    ['ab:{slug}:cd', 'ab:', ':cd'],
    ['\u{1d431}:{slug}.', '\u{1d431}:', '.'],
  ])('accepts %j', (text, prefix, suffix) => {
    expect(makeNameTemplate(text)).toEqual({ template: { prefix, suffix } });
  });

  it.each([
    ['', 'a template holds {slug} once and no other brace'],
    ['[[slug]]', 'a template holds {slug} once and no other brace'],
    ['[[{slug}{slug}]]', 'a template holds {slug} once and no other brace'],
    ['{[[{slug}]]', 'a template holds {slug} once and no other brace'],
    ['[[{slug}]]}', 'a template holds {slug} once and no other brace'],
    ['[[{slug}]]\ud800', 'a template holds half of a surrogate pair'],
    ['\udc00[[{slug}]]', 'a template holds half of a surrogate pair'],
    ['[\ud800[{slug}]]', 'a template holds half of a surrogate pair'],
    ['[[{slug}\udc00]]', 'a template holds half of a surrogate pair'],
    ['{slug}]]', 'a template has text before {slug}'],
    ['see:{slug}', 'a template has text after {slug}'],
    ['[[ {slug}]]', 'a template holds no whitespace and no |'],
    ['[[{slug} ]]', 'a template holds no whitespace and no |'],
    ['[\t[{slug}]]', 'a template holds no whitespace and no |'],
    ['[|{slug}]]', 'a template holds no whitespace and no |'],
    ['[[{slug}|]', 'a template holds no whitespace and no |'],
    ['-{slug}]', 'the text before {slug} ends in a character a name holds'],
    ['decision-{slug}]', 'the text before {slug} ends in a character a name holds'],
    ['[_{slug}]', 'the text before {slug} ends in a character a name holds'],
    ['[7{slug}]', 'the text before {slug} ends in a character a name holds'],
    ['[\u00e9{slug}]', 'the text before {slug} ends in a character a name holds'],
    ['[{slug}a]', 'the text after {slug} opens with a character a name holds'],
    ['[{slug}-]', 'the text after {slug} opens with a character a name holds'],
    ['[{slug}\u{1d431}]', 'the text after {slug} opens with a character a name holds'],
  ])('refuses %j', (text, error) => {
    expect(makeNameTemplate(text)).toEqual({ error });
  });
});

describe('scanNameCitations', () => {
  it.each([
    ['see [[use-postgres]].', ['citation [[use-postgres]] use-postgres']],
    ['x[[a-b]]', ['citation [[a-b]] a-b']],
    ['[[x-y]][[y-z]]', ['citation [[x-y]] x-y', 'citation [[y-z]] y-z']],
    ['[[[x-y]]]', ['citation [[x-y]] x-y']],
    ['[[[[x-y]]', ['citation [[x-y]] x-y']],
    ['[[2026-12-13-x]]', ['citation [[2026-12-13-x]] 2026-12-13-x']],
    ['[[X-Y]]', ['malformed [[X-Y]] upper case']],
    ['[[x_y-z]]', ['malformed [[x_y-z]] an underscore']],
    ['[[x--y]]', ['malformed [[x--y]] two hyphens together']],
    ['[[-x-y]]', ['malformed [[-x-y]] a hyphen at its start']],
    ['[[x-y-]]', ['malformed [[x-y-]] a hyphen at its end']],
    ['[[2026-02-30-x]]', ['malformed [[2026-02-30-x]] a date that is no day of the calendar']],
    ['[[\uff58-y]]', ['malformed [[\uff58-y]] a character other than a-z, 0-9 and -']],
    ['[[x-y|label]]', ['malformed [[x-y|label]] a label after |']],
    ['[[x-y|a label, with [brackets]]', ['malformed [[x-y|a label, with [brackets]] a label after |']],
    ['[[X-y|label]]', ['malformed [[X-y|label]] upper case']],
    ['[[ x-y]]', ['malformed [[ x-y]] spaces around the name']],
    ['[[x-y ]]', ['malformed [[x-y ]] spaces around the name']],
    ['[[\tx-y\t]]', ['malformed [[\tx-y\t]] spaces around the name']],
    ['[[ x-y | label ]]', ['malformed [[ x-y | label ]] a label after |']],
    ['[[package]]', []],
    ['[[tool.poetry]]', []],
    ['--[[ deprecated: use foo ]]', []],
    ['[[1, 2], [3, 4]]', []],
    ['[[deprecated("use x")]]', []],
    ['[[gnu::always_inline]]', []],
    ['[[ -n "$x" ]]', []],
    ['[[Some Page]]', []],
    ['[[x y-z]]', []],
    ['[[x-y z]]', []],
    ['[[]]', []],
    ['[[ ]]', []],
    ['[[|x-y]]', []],
    ['[[x-y', []],
    ['[[x-y\n]]', []],
    ['[[x-y\r]]', []],
    ['x-y]]', []],
    ['[[x-y]', []],
    ['[[x-y]\n[[y-z]]', ['citation [[y-z]] y-z']],
    ['[[a-b\n[[x-y]]', ['citation [[x-y]] x-y']],
  ])('%j', (text, expected) => {
    expect(brief(scan(text))).toEqual(expected);
  });

  it('gives each span its offsets over the delimiters', () => {
    expect(scan('ab [[x-y]] [[X-y]]')).toEqual([
      { kind: 'citation', start: 3, end: 10, written: '[[x-y]]', record: { kind: 'slug', name: 'x-y' } },
      { kind: 'malformed', start: 11, end: 18, written: '[[X-y]]', why: 'upper case' },
    ]);
  });

  it('reads a prefix that opens with a name character only where none is before it', () => {
    const see = template('see:{slug};');
    expect(brief(scanNameCitations('see:x-y; asee:x-y; 7see:x-y; \u{1d431}see:x-y; -see:x-y; (see:y-z;', see))).toEqual([
      'citation see:x-y; x-y',
      'citation see:y-z; y-z',
    ]);
    expect(brief(scanNameCitations('\ud800see:x-y;', see))).toEqual(['citation see:x-y; x-y']);
  });

  it('reads a one-character prefix at the very start', () => {
    expect(brief(scanNameCitations('@x-y;', template('@{slug};')))).toEqual(['citation @x-y; x-y']);
    expect(brief(scanNameCitations('@x-y; @y-z;', template('@{slug};')))).toEqual(['citation @x-y; x-y', 'citation @y-z; y-z']);
  });

  it('reads a suffix of more than one character', () => {
    expect(brief(scanNameCitations('<x-y:> <y-z:>', template('<{slug}:>')))).toEqual(['citation <x-y:> x-y', 'citation <y-z:> y-z']);
    expect(brief(scanNameCitations('<x-y: <y-z:>', template('<{slug}:>')))).toEqual(['citation <y-z:> y-z']);
  });
});

/* ------------------------------------------------------------------------ */
/* Properties                                                                */
/* ------------------------------------------------------------------------ */

const TEMPLATES = ['[[{slug}]]', 'see:{slug};', '@{slug};', '<{slug}:>', '((({slug})))', 'adr:{slug}.'];
const NOISE = ['', ' ', 'x', 'a-b', '[', ']', '[[', ']]', '|', '\n', ':', '(', ')', ';', '@', '<', '>', 'see', '.', '-', '\t', 'X'];

function noise(rand: Rand, count: number): string {
  let out = '';
  for (let i = 0; i < count; i += 1) out += pick(rand, NOISE);
  return out;
}

function nameOf(rand: Rand): string {
  const words = ['a', 'x1', 'use', 'postgres', 'b2c', '9', 'zz'];
  // After a date the first word opens with a letter.
  const tail: string[] = [pick(rand, ['a', 'x1', 'use'])];
  for (let i = 0, n = Math.floor(rand() * 3); i < n; i += 1) tail.push(pick(rand, words));
  const head = rand() < 0.3 ? pick(rand, ['2026-12-13', '2024-02-29']) : pick(rand, ['a', 'use', 'x9']);
  return `${head}-${tail.join('-')}`;
}

function malformedOf(rand: Rand): string {
  return pick(rand, ['X-y', 'x_y-z', 'x--y', '-x-y', 'x-y-', '2026-02-30-x', '\uff58-y', 'x-y|l', ' x-y', 'x-y\t', `a-${'b'.repeat(99)}`, '1-a', '2026-12-13']);
}

describe('round trip, soundness and completeness', () => {
  it('finds each name and each malformed attempt put between delimiters in noise, exactly once, and nothing else', () => {
    const rand = random(4);
    for (let i = 0; i < 4_000; i += 1) {
      const t = template(pick(rand, TEMPLATES));
      const placed: { inner: string; at: number; kind: 'citation' | 'malformed' }[] = [];
      // Noise that holds no part of either delimiter keeps each placed span whole.
      const safe = (count: number): string => {
        let out = '';
        for (let k = 0; k < count; k += 1) out += pick(rand, [' ', 'x', 'a-b', ',', '\n', 'Q']);
        return out;
      };
      let text = safe(Math.floor(rand() * 4));
      for (let k = 0, n = 1 + Math.floor(rand() * 4); k < n; k += 1) {
        const valid = rand() < 0.6;
        const inner = valid ? nameOf(rand) : malformedOf(rand);
        // A space before each, so that a prefix opening with a name character starts a word.
        text += ' ';
        placed.push({ inner, at: text.length, kind: valid ? 'citation' : 'malformed' });
        text += `${t.prefix}${inner}${t.suffix}${safe(1 + Math.floor(rand() * 3))}`;
      }
      const found = scanNameCitations(text, t);
      expect(
        found.map((s) => [s.kind, s.start]),
        JSON.stringify(text),
      ).toEqual(placed.map((p) => [p.kind, p.at]));
      for (const [k, span] of found.entries()) {
        expect(span.written).toBe(text.slice(span.start, span.end));
        expect(span.written).toBe(`${t.prefix}${placed[k]!.inner}${t.suffix}`);
        if (span.kind === 'citation') expect(span.record).toEqual(parseRecordName(placed[k]!.inner));
      }
    }
  });

  it('on arbitrary text, a citation is a whole name between whole delimiters on one line, a malformed span is an attempted name that is none, and no two overlap', () => {
    const rand = random(5);
    for (let i = 0; i < 4_000; i += 1) {
      const t = template(pick(rand, TEMPLATES));
      const text = noise(rand, Math.floor(rand() * 40));
      let last = 0;
      for (const span of scanNameCitations(text, t)) {
        expect(span.start).toBeGreaterThanOrEqual(last);
        last = span.end;
        expect(span.written).toBe(text.slice(span.start, span.end));
        expect(span.written.startsWith(t.prefix) && span.written.endsWith(t.suffix)).toBe(true);
        const inner = span.written.slice(t.prefix.length, span.written.length - t.suffix.length);
        expect(/[\n\r]/.test(inner)).toBe(false);
        expect(inner.includes(t.suffix)).toBe(false);
        if (span.kind === 'citation') {
          expect(parseRecordName(inner)).toEqual(span.record);
        } else {
          const core = inner.split('|')[0]!.replace(/^[ \t]+|[ \t]+$/g, '');
          expect(/^[\p{L}\p{N}_-]+$/u.test(core) && core.includes('-')).toBe(true);
          expect(parseRecordName(inner)).toBeNull();
          const reason = whyNotARecordName(core);
          if (reason === null) expect(['a label after |', 'spaces around the name']).toContain(span.why);
          else expect(span.why).toBe(reason);
        }
      }
    }
  });
});

/**
 * The scanner as the comment over `scanNameCitations` states it, a prefix
 * occurrence at a time and with no cache: the reference the scanner is held to
 * below. Quadratic, and only for short texts.
 */
function reference(text: string, t: { prefix: string; suffix: string }): string[] {
  const nameCharacter = /^[\p{L}\p{N}_-]$/u;
  const out: string[] = [];
  let resume = 0;
  for (let start = 0; start + t.prefix.length <= text.length; start += 1) {
    if (start < resume || !text.startsWith(t.prefix, start)) continue;
    const first = Array.from(t.prefix)[0]!;
    const before = Array.from(text.slice(Math.max(0, start - 2), start)).at(-1) ?? '';
    if (nameCharacter.test(first) && nameCharacter.test(before)) continue;
    const open = start + t.prefix.length;
    const close = text.indexOf(t.suffix, open);
    if (close === -1 || /[\n\r]/.test(text.slice(open, close))) continue;
    const inner = text.slice(open, close);
    const bar = inner.indexOf('|');
    const core = (bar === -1 ? inner : inner.slice(0, bar)).replace(/^[ \t]+|[ \t]+$/g, '');
    if (!/^[\p{L}\p{N}_-]+$/u.test(core) || !core.includes('-')) continue;
    const end = close + t.suffix.length;
    const why = whyNotARecordName(core) ?? (bar !== -1 ? 'a label after |' : inner !== core ? 'spaces around the name' : null);
    out.push(`${why === null ? 'citation' : 'malformed'} ${start} ${end} ${why ?? core}`);
    resume = end;
  }
  return out;
}

const spans = (found: readonly NameScan[]): string[] => found.map((s) => `${s.kind} ${s.start} ${s.end} ${s.kind === 'citation' ? s.record.name : s.why}`);

describe('any template the constructor accepts', () => {
  // The guarantee the constructor gives, and so what is held here: a delimiter
  // never runs into a name, and a prefix that opens with a name character
  // never runs on from one. On a template it accepts, the scanner answers as
  // the reference does, on text made of its own delimiters right beside
  // names, attempts and name characters. It does not promise that prose
  // without brackets is never a citation: `"{slug}"` is accepted, and cites
  // `a "read-only" flag`.
  const PARTS = ['[', ']', '[[', ']]', '(', ')', '"', ':', ';', '@', '<', '>', '.', 'a', '-', '_', '7', '\u00e9', 'see', '\u{1d431}'];
  const NEAR = ['x', '-', 'a-b', 'X', ' ', '\t', '|', '\u00e9', '7', '_', '\n', 'x-y', 'use-postgres', '2026-12-13-x', 'X-Y', ' x-y ', 'x-y|l'];

  it('scans as the reference does, under every template it accepts, text built from the template', () => {
    const rand = random(70);
    let templates = 0;
    let found = 0;
    for (let i = 0; i < 3_000; i += 1) {
      const before = ''.concat(...Array.from({ length: 1 + Math.floor(rand() * 3) }, () => pick(rand, PARTS)));
      const after = ''.concat(...Array.from({ length: 1 + Math.floor(rand() * 3) }, () => pick(rand, PARTS)));
      const made = makeNameTemplate(`${before}{slug}${after}`);
      if (!('template' in made)) continue;
      templates += 1;
      const t = made.template;
      for (let k = 0; k < 8; k += 1) {
        let text = '';
        for (let m = 0, n = Math.floor(rand() * 12); m < n; m += 1) {
          text += rand() < 0.3 ? `${t.prefix}${pick(rand, NEAR)}${t.suffix}` : pick(rand, [t.prefix, t.suffix, ...NEAR]);
        }
        const expected = reference(text, t);
        expect(spans(scanNameCitations(text, t)), `${JSON.stringify(t)} ${JSON.stringify(text)}`).toEqual(expected);
        found += expected.length;
      }
    }
    // Worth something only where it reaches many templates and many spans.
    expect(templates).toBeGreaterThan(500);
    expect(found).toBeGreaterThan(2_000);
  });

  it('accepts a template only where each rule holds, on generated templates', () => {
    const rand = random(77);
    const parts = ['[', ']', '[[', ']]', 'a', '-', '_', ' ', '|', '{', '}', ':', 'see', '\u00e9', '\ud800', '7', '.'];
    let accepted = 0;
    for (let i = 0; i < 5_000; i += 1) {
      const before = ''.concat(...Array.from({ length: Math.floor(rand() * 3) }, () => pick(rand, parts)));
      const after = ''.concat(...Array.from({ length: Math.floor(rand() * 3) }, () => pick(rand, parts)));
      const text = `${before}{slug}${after}`;
      const name = /^[\p{L}\p{N}_-]$/u;
      const holds =
        !/[{}]/.test(before + after) &&
        !/[\ud800-\udfff]/.test(text) &&
        before !== '' &&
        after !== '' &&
        !/[\s|]/.test(before + after) &&
        !name.test(Array.from(before).at(-1)!) &&
        !name.test(Array.from(after)[0]!);
      const made = makeNameTemplate(text);
      expect('template' in made, JSON.stringify(text)).toBe(holds);
      if ('template' in made) accepted += 1;
    }
    expect(accepted).toBeGreaterThan(100);
  });

  /** A template the constructor refused, made by hand past the brand, as a witness of what the rule it breaks prevents. */
  const handMade = (prefix: string, suffix: string): NameTemplate => ({ prefix, suffix }) as NameTemplate;

  it('has a witness for each rule a refused template breaks', () => {
    // One {slug} and no other brace: a template with two splits reads one text two ways.
    const text = '[[a-b:{slug}]] [[{slug}:c-d]]';
    expect(spans(scanNameCitations(text, handMade('[[', ':{slug}]]')))).toEqual(['citation 0 14 a-b']);
    expect(spans(scanNameCitations(text, handMade('[[{slug}:', ']]')))).toEqual(['citation 15 29 c-d']);
    // A prefix ending in a name character runs into the words it encloses.
    expect(spans(scanNameCitations('the decision-making-process] is ours', handMade('decision-', ']')))).toEqual(['citation 4 28 making-process']);
    // A suffix opening with one runs into the name: `[` x-y `z]` is written, and nothing is found.
    expect(spans(scanNameCitations('[x-yz]', handMade('[', 'z]')))).toEqual([]);
    expect(reference('[x-yz]', handMade('[', 'z]'))).toEqual(['citation 0 6 x-y']);
    // Whitespace in a delimiter reads as padding: `[` x-y ` ]` is written, and nothing is found.
    expect(spans(scanNameCitations('[x-y ]', handMade('[', ' ]')))).toEqual([]);
    expect(reference('[x-y ]', handMade('[', ' ]'))).toEqual(['citation 0 6 x-y']);
    // A | in a delimiter takes a label's bar: an attempt with a label reads as a citation.
    expect(spans(scanNameCitations('[x-y|label|', handMade('[', '|')))).toEqual(['citation 0 5 x-y']);
    // Half a surrogate pair, and no other rule broken: a prefix that ends in the first half of a pair opens a name in its
    // second, and the scan leaves the reference.
    expect(reference('[\ud835\udc31-y]', handMade('[\ud835', ']'))).toEqual([]);
    expect(spans(scanNameCitations('[\ud835\udc31-y]', handMade('[\ud835', ']')))).not.toEqual([]);
    // An empty suffix is found right after the prefix: the scan finds nothing.
    expect(scanNameCitations('[[x-y|z]]', handMade('[[', ''))).toEqual([]);
    expect(scanNameCitations('[[x-y|z]]', { ...WIKI, suffix: '' })).toEqual([]);
  });

  it('and an empty prefix, found at every offset, finds nothing and ends', () => {
    expect(scanNameCitations('x-y]]', handMade('', ']]'))).toEqual([]);
    expect(scanNameCitations('[[x-y]]', { ...WIKI, prefix: '' })).toEqual([]);
  });

  it('makes a template no one can change after it was checked', () => {
    expect(Object.isFrozen(WIKI)).toBe(true);
    expect(() => {
      (WIKI as { prefix: string }).prefix = '';
    }).toThrow(TypeError);
  });
});

describe('fuzz', () => {
  it('never throws, and keeps its offsets in bounds, on UTF-16 with lone surrogates, NUL, CR, LF and U+2028', () => {
    const rand = random(13);
    const units = ['[', ']', '|', ' ', 'x', '-', 'X', '\u0000', '\r', '\n', '\u2028', '\ud800', '\udc00', '\u{1d431}', '\uff58', '2', '_'];
    for (let i = 0; i < 4_000; i += 1) {
      let text = '';
      for (let k = 0, n = Math.floor(rand() * 60); k < n; k += 1) text += pick(rand, units);
      for (const t of TEMPLATES) {
        for (const span of scanNameCitations(text, template(t))) {
          expect(span.start).toBeGreaterThanOrEqual(0);
          expect(span.end).toBeLessThanOrEqual(text.length);
          expect(span.start).toBeLessThan(span.end);
        }
      }
    }
  });
});
