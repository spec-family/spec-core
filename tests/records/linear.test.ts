/**
 * The scan is as long as its input, on floods built to make a naive one
 * quadratic: each is scanned once at 1 MiB and sixteen times over at 64 KiB,
 * the same work if the work is linear, and the larger is held to twice the
 * smaller and a fixed allowance, as tests/markdown/linear.test.ts holds the
 * Markdown scanner.
 *
 * Timed only where nothing is instrumented: under coverage a timed test of
 * spec-graph's flaked (spec-graph#202), and a ratio is a claim about the code
 * as it ships.
 */

import { describe, expect, it } from 'vitest';

import { makeNameTemplate, numberOfTitle, readStem, scanNameCitations, slugReadAsNumber, whyNotARecordName, type NameScan, type NameTemplate } from '../../src/records/index.js';
import { fastestInTurn, instrumented } from '../timing.js';

function template(text: string): NameTemplate {
  const made = makeNameTemplate(text);
  if (!('template' in made)) throw new Error(made.error);
  return made.template;
}

const WIKI = template('[[{slug}]]');
const SEE = template('see:{slug};');
const SMALL = 64 * 1024;

/** `unit` repeated to `length` characters, then `tail`. */
const flood = (unit: string, length: number, tail = ''): string => unit.repeat(Math.ceil(length / unit.length)).slice(0, length) + tail;

function expectSameWork<R>(small: string, large: string, work: (input: string) => R): R {
  work(small);
  let answer: R | undefined;
  const [sixteenSmall, oneLarge] = fastestInTurn(
    3,
    () => {
      for (let i = 0; i < 16; i += 1) work(small);
    },
    () => {
      answer = work(large);
    },
  ) as [number, number];
  expect(oneLarge).toBeLessThan(2 * sixteenSmall + 100);
  return answer!;
}

const scanWith =
  (t: NameTemplate) =>
  (text: string): NameScan[] =>
    scanNameCitations(text, t);

describe.skipIf(instrumented())('linear time on floods of 1 MiB', () => {
  it.each([
    ['[[a-a-a-... with no suffix', '[[', 'a-', '', WIKI, 0],
    ['[[a-a-a-... with a suffix at the end', '[[', 'a-', 'a]]', WIKI, 1],
    ['[[ with no suffix', '', '[[', '', WIKI, 0],
    ['[[ before one suffix at the end', '', '[[', 'x-y]]', WIKI, 1],
    ['[[x-y| before one suffix at the end', '', '[[x-y|', ']]', WIKI, 1],
    ['[[x- before one suffix at the end', '', '[[x-', ']]', WIKI, 1],
    ['[[  before one suffix at the end', '', '[[ ', ']]', WIKI, 0],
    [']] with no prefix', '', ']]', '', WIKI, 0],
    ['asee: run on, before one suffix at the end', '', 'asee:', ';', SEE, 0],
    ['see:x-y; cited over and over', '', 'see:x-y; ', '', SEE, -1],
  ])('%s', (_, head, unit, tail, t, spans) => {
    const make = (length: number): string => head + flood(unit, length, tail);
    const found = expectSameWork(make(SMALL), make(16 * SMALL), scanWith(t));
    if (spans >= 0) expect(found).toHaveLength(spans);
    else expect(found.length).toBeGreaterThan(100_000);
  });

  it('reads a stem and a name in time linear in their length', () => {
    expectSameWork(flood('a-', SMALL), flood('a-', 16 * SMALL), whyNotARecordName);
    expectSameWork(flood('a ', SMALL), flood('a ', 16 * SMALL), readStem);
    expectSameWork(flood('a.', SMALL), flood('a.', 16 * SMALL), readStem);
    expectSameWork(`a${flood(' ', SMALL)}7`, `a${flood(' ', 16 * SMALL)}7`, readStem);
  });

  it('reads a title and a whole-slug name in time linear in their length', () => {
    expectSameWork(`${flood(' ', SMALL)}a`, `${flood(' ', 16 * SMALL)}a`, numberOfTitle);
    expectSameWork(`a${flood(' ', SMALL)}7`, `a${flood(' ', 16 * SMALL)}7`, numberOfTitle);
    expectSameWork(flood('a-', SMALL), flood('a-', 16 * SMALL), numberOfTitle);
    const named = (stem: string): unknown => slugReadAsNumber(`docs/records/${stem}.md`, `OAuth2 ${stem}`, stem);
    expectSameWork(`x-${flood('a-', SMALL)}a`, `x-${flood('a-', 16 * SMALL)}a`, named);
    expectSameWork(`oauth2-${flood('a-', SMALL)}a`, `oauth2-${flood('a-', 16 * SMALL)}a`, named);
  });
});
