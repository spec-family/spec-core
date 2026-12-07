// Measures a change to the Markdown scanner or to the glob matcher against
// another build: first the differentials, every scan of the corpus compared
// whole and every match of a fixed set of globs against every path compared,
// then the time each build takes over each, the two builds taken in turn.
//
//   node scripts/bench-scan.mjs --old <dist> --new <dist> --corpus <dir>[,<dir>...] [--runs 7]
//
// Run by measure-scan.yml, never on a laptop (the workspace's CI-first
// rule, 2026-11-11). Each `dist` is a build of src/ (`npm run build`).

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);
const oldDir = args.get('--old');
const newDir = args.get('--new');
const corpus = (args.get('--corpus') ?? '').split(',').filter((dir) => dir !== '');
const runs = Number(args.get('--runs') ?? '7');
if (oldDir === undefined || newDir === undefined || corpus.length === 0 || !(runs >= 1)) {
  console.error('usage: node scripts/bench-scan.mjs --old <dist> --new <dist> --corpus <dir>[,<dir>...] [--runs 7]');
  process.exit(2);
}

/** Every file under `dir`, as a canonical POSIX path from here, in a fixed order. */
function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative('.', join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}

const paths = corpus.flatMap(filesUnder);
const files = paths.filter((path) => /\.(?:md|markdown)$/i.test(path));
const texts = files.map((file) => readFileSync(file, 'utf8'));
const bytes = texts.reduce((sum, text) => sum + Buffer.byteLength(text), 0);

const load = async (dir, module) => import(pathToFileURL(resolve(dir, module, 'index.js')).href);
const scanOld = (await load(oldDir, 'markdown')).scanMarkdown;
const scanNew = (await load(newDir, 'markdown')).scanMarkdown;
const compileOld = (await load(oldDir, 'pattern')).compileGlob;
const compileNew = (await load(newDir, 'pattern')).compileGlob;

/** A scan with every part it makes when first asked for made, as the linear tests time it. */
function whole(scan, text) {
  const s = scan(text);
  return {
    lines: s.lines,
    frontMatter: s.frontMatter,
    unclosedFrontMatter: s.unclosedFrontMatter,
    bodyStart: s.bodyStart,
    blocks: s.blocks,
    codeSpans: s.codeSpans,
    comments: s.comments,
    masks: { ...s.masks },
    headings: s.headings,
    listItems: s.listItems,
    links: s.links,
    tables: s.tables,
  };
}

// The globs: the shapes the tools' configurations and tests use, in each
// dialect, matched case-sensitively and not.
const GLOBS = [
  ['**/*.md', 'path', true],
  ['docs/**/*.md', 'path', true],
  ['src/**/*.ts', 'path', true],
  ['**/*.test.ts', 'path', true],
  ['{src,tests}/**/*.{ts,mts,js}', 'path', true],
  ['**/node_modules/**', 'path', true],
  ['**/[A-Z]*.md', 'path', true],
  ['**/readme.md', 'path', false],
  ['**/*.entity.ts', 'path', false],
  ['**/?.md', 'path', true],
  ['**/??.md', 'path', true],
  ['node_modules/', 'gitignore', true],
  ['*.log', 'gitignore', true],
  ['/dist', 'gitignore', true],
  ['*.{ts,js}', 'ripgrep', true],
  ['*.MD', 'ripgrep', false],
];

// Paths that take the matcher off the Basic Multilingual Plane: a pair is one
// code point, and a lone surrogate, high or low, is a point of its own.
const pair = String.fromCharCode(0xd83d, 0xde00);
const high = String.fromCharCode(0xd83d);
const low = String.fromCharCode(0xde00);
const UNUSUAL = [
  `docs/${pair}.md`,
  `docs/${pair}${pair}.md`,
  `docs/${high}.md`,
  `docs/${low}.md`,
  `docs/${high}x.md`,
  `docs/${low}${high}.md`,
  `docs/x${high}`,
  `src/${pair}/${high}${low}.test.ts`,
  `src/${high}/a.ts`,
  `README${pair}.MD`,
  `node_modules/${low}/x.md`,
];
const subjects = [...paths, ...UNUSUAL];

const compiledOld = GLOBS.map(([source, dialect, caseSensitive]) => compileOld(source, { dialect, caseSensitive }));
const compiledNew = GLOBS.map(([source, dialect, caseSensitive]) => compileNew(source, { dialect, caseSensitive }));

let changed = 0;
for (let i = 0; i < texts.length; i += 1) {
  if (JSON.stringify(whole(scanOld, texts[i])) === JSON.stringify(whole(scanNew, texts[i]))) continue;
  changed += 1;
  if (changed <= 10) console.log(`  differs: ${files[i]}`);
}
console.log(`differential: ${files.length} files compared, ${changed} changed`);

let differ = 0;
let matched = 0;
for (let g = 0; g < GLOBS.length; g += 1) {
  for (const subject of subjects) {
    const was = compiledOld[g].match(subject);
    if (was) matched += 1;
    if (was === compiledNew[g].match(subject)) continue;
    differ += 1;
    if (differ <= 10) console.log(`  differs: ${GLOBS[g][0]} on ${JSON.stringify(subject)}`);
  }
}
console.log(`pattern differential: ${GLOBS.length} globs on ${subjects.length} paths (${UNUSUAL.length} off the plane), ${matched} matches, ${differ} changed`);

const timeScan = (scan) => {
  const started = performance.now();
  for (const text of texts) whole(scan, text);
  return performance.now() - started;
};
const timeMatch = (globs) => {
  const started = performance.now();
  for (const glob of globs) for (const subject of subjects) glob.match(subject);
  return performance.now() - started;
};

/** The medians of each build's time over `runs` rounds, the two taken in turn. */
function measure(time, oldArm, newArm) {
  time(oldArm);
  time(newArm);
  const times = { old: [], new: [] };
  for (let r = 0; r < runs; r += 1) {
    // Each round takes the two in turn, the other one first every other round.
    const order = r % 2 === 0 ? ['old', 'new'] : ['new', 'old'];
    for (const arm of order) times[arm].push(Math.round(time(arm === 'old' ? oldArm : newArm)));
  }
  const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  const o = median(times.old);
  const n = median(times.new);
  const change = ((n - o) / o) * 100;
  return `old ${o} ms, new ${n} ms, ${change >= 0 ? '+' : ''}${change.toFixed(1)}% (runs old ${times.old.join(' ')}; new ${times.new.join(' ')})`;
}

console.log(`bench: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB of Markdown, ${runs} runs per build`);
console.log(`  scan: ${measure(timeScan, scanOld, scanNew)}`);
console.log(`bench: ${GLOBS.length} globs on ${subjects.length} paths, ${runs} runs per build`);
console.log(`  match: ${measure(timeMatch, compiledOld, compiledNew)}`);
if (changed > 0 || differ > 0) process.exit(1);
