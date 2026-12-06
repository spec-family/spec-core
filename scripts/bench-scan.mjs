// Measures a change to the Markdown scanner against another build of it:
// first the differential, every scan of the corpus compared whole, then the
// time to scan the corpus, the two builds taken in turn.
//
//   node scripts/bench-scan.mjs --old <dist> --new <dist> --corpus <dir>[,<dir>...] [--runs 7]
//
// Run by measure-scan.yml, never on a laptop (the workspace's CI-first
// rule, 2026-11-11). Each `dist` is a build of src/ (`npm run build`).

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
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

/** Every Markdown file under `dir`, in a fixed order. */
function markdownUnder(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(?:md|markdown)$/i.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

const files = corpus.flatMap(markdownUnder);
const texts = files.map((file) => readFileSync(file, 'utf8'));
const bytes = texts.reduce((sum, text) => sum + Buffer.byteLength(text), 0);

const load = async (dir) => (await import(pathToFileURL(resolve(dir, 'markdown/index.js')).href)).scanMarkdown;
const scanOld = await load(oldDir);
const scanNew = await load(newDir);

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

let changed = 0;
for (let i = 0; i < texts.length; i += 1) {
  if (JSON.stringify(whole(scanOld, texts[i])) === JSON.stringify(whole(scanNew, texts[i]))) continue;
  changed += 1;
  if (changed <= 10) console.log(`  differs: ${files[i]}`);
}
console.log(`differential: ${files.length} files compared, ${changed} changed`);

const timeAll = (scan) => {
  const started = performance.now();
  for (const text of texts) whole(scan, text);
  return performance.now() - started;
};
timeAll(scanOld);
timeAll(scanNew);
const times = { old: [], new: [] };
for (let r = 0; r < runs; r += 1) {
  // Each round takes the two in turn, the other one first every other round.
  const order = r % 2 === 0 ? ['old', 'new'] : ['new', 'old'];
  for (const arm of order) times[arm].push(Math.round(timeAll(arm === 'old' ? scanOld : scanNew)));
}
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const o = median(times.old);
const n = median(times.new);
const change = ((n - o) / o) * 100;
console.log(`bench: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB of Markdown, ${runs} runs per build`);
console.log(`  scan: old ${o} ms, new ${n} ms, ${change >= 0 ? '+' : ''}${change.toFixed(1)}% (runs old ${times.old.join(' ')}; new ${times.new.join(' ')})`);
if (changed > 0) process.exit(1);
