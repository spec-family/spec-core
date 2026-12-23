# Reading Markdown

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## commonmark-decides-code

**CommonMark decides what is code or a comment.**

**Status:** active  
**Check:** `tests/markdown/scan.test.ts`, "fenced code" to "comments";
`tests/markdown/syntax.test.ts`; unchecked: that a program that renders
CommonMark reads a document in the same way

**Follow CommonMark wherever it decides what is code or a comment; stay a
scanner everywhere else.** One pass, offsets throughout, no AST; nothing is
rendered but a heading's own line, for its anchor.

Exact:

- Fenced code: ``` or ~~~, three or more; an opener up to three columns past
  the text of the list item it is in, or past the margin outside a list
  (list-nested fences are common); a backtick info string may not contain a
  backtick; a closer is the same character, at least as long, with nothing
  after it but whitespace; an unclosed fence runs to the end. A fence line
  deeper than that is indented code or a paragraph's text, so a lone one in an
  item's example no longer hides the rest of the document.

- Indented code four columns past the text of the list item it is in, or past
  the margin outside a list, after a blank line, never interrupting a
  paragraph. An item's text starts past its marker and the one to four spaces
  after it; a line left of that after a blank line is outside the item.

- `<script>`, `<pre>`, `<style>`, `<textarea>` blocks, whose content is not
  Markdown. Each names its element, lowercased as CommonMark matches it in any
  case, in `Block.tag`; a code block's is `null`.

- Code spans and HTML comments resolved **left to right in one pass**:
  whichever opens first wins. A run of backticks opens a span only if a run of
  the same length closes it before the paragraph ends; an escaped backtick
  opens nothing. `<!-->` and `<!--->` are complete comments. An unclosed
  `<!--` at the start of a line runs to the end of the document (an HTML
  block); one in the middle of a line is text.

- **Inline comments.** One that opens in the middle of a line runs to the next
  `-->`, wherever that stands: past a blank line, a list item or a heading,
  and in code too. CommonMark ends it with its paragraph. No document in the
  family's repositories differs.

## simple-outside-code

**The rest is read simply, and never inside code or a comment.**

**Status:** active  
**Check:** `tests/markdown/links.test.ts`, "where links are read";
`tests/markdown/headings.test.ts`; `tests/markdown/lists.test.ts`;
`tests/markdown/tables.test.ts`; `tests/markdown/properties.test.ts`, "what is
structure"

Every tool in the family reads Markdown for the same reason: to find the
structure a person wrote - headings, list items, links, directives - and to
ignore everything that only looks like structure because it sits in a code
sample or a comment.

Deliberately simple: headings (ATX and setext), list items and their extent,
links in six forms, pipe tables, front matter in the flat YAML subset
documents use. That is enough for what the tools ask of a document, and none
of them is ever read from inside code or a comment, as
[commonmark-decides-code](#commonmark-decides-code) says what those are.

## unclosed-front-matter

**Front matter never closed is read as Markdown, and the scan says so.**

**Status:** active  
**Check:** `tests/markdown/scan.test.ts`, "front matter"

Front matter opened on the first line and never closed opens nothing: the
whole document is read as Markdown, its first line a thematic break where that
is `---`, and text where it is `+++`. The scan says that it was written, in
`unclosedFrontMatter`, with its kind and its line, so that a tool can tell
such a document from one with no front matter and say what went wrong.

## keys-of-any-script

**A front matter key is a word of any script.**

**Status:** active  
**Check:** `tests/markdown/frontmatter.test.ts`, "the block"

A front matter key is a word of any script, as a YAML plain key may be: a
letter or `_` first, then letters, marks, digits and `_.-`.

A digit or a mark first, a space inside it and any other punctuation make no
key, nor does a full-width colon `：`: front matter is YAML, which reads no
full-width colon as one. `readFrontMatter` names such a line among its
`problems`.

## one-key-written-back

**One key is written back, every other line as it was.**

**Status:** active  
**Check:** `tests/markdown/frontmatter.test.ts`, "rendering", "editing"; not
so in `renderScalar` for `y`, `Y`, `n` and `N`, which YAML 1.1 reads as
booleans and which it writes plain

Front matter is written back one key at a time, every other line left as it
was, and `renderScalar` writes a value plain only where a YAML plain scalar
reads back as the same string: a letter first, then letters, marks, digits,
spaces and `._/+-`, no space at the end, and none of the words YAML 1.2 or 1.1
reads as a boolean or a null. Anything else is double-quoted. A letter of any
script counts, so a status of `封存` or `已接受` is written as it is typed.

## images-inside-link-text

**A link's text is read again for images, and for nothing else.**

**Status:** active  
**Check:** `tests/markdown/links.test.ts`, "reads no link but an image inside
a link's text, and none past its `]`", "reads a wiki link, its target before
any pipe"

A link's text is read again for images, which CommonMark renders there: a
badge wrapped in a link, `[![build](badge.svg)](actions)`, has two
destinations, and a tool that rewrites or checks relative paths needs both.
Nothing else is read there. An image whose destination runs past the text's
`]` is not in the text, and an image's own text is alt text, with nothing in
it to follow.

- **Embeds.** `![[x]]` is reported as an image in the wiki form, but not in
  the text of a link. A tool that drops images must keep wiki embeds if it
  reads them as references.

## links-hold-no-links

**A link holds no link, at any depth.**

**Status:** active  
**Check:** `tests/markdown/links.test.ts`, "a link inside a link"

**Links may not contain links**, at any depth, as CommonMark has it: in
`[a [b](inner.md) c](outer.md)` the inner pair is the link, and the brackets
around it and `(outer.md)` are text. The link inside may be of any bracket
form: with `[ref]` defined, `[a [ref] c](x.md)` is text around a shortcut, and
in `[foo [bar](/u)][ref]` the second label, left behind, is read as a shortcut
of its own. An image is not made text by a link in its alt text, though the
brackets around the image are, and a link may hold an image. What a link or an
image has read past its `]` - a destination, a title, a second label - holds
no link, so `[![b][badge]][ci]` stays a link by reference around an image by
reference. A wiki link is not CommonMark's and makes nothing text. The pairs
of a paragraph are read innermost first, as CommonMark reads them at their
`]`, before the paragraph is read for links, so this costs one more pass over
the pairs and no search.

## definitions-open-paragraphs

**A definition cannot interrupt a paragraph.**

**Status:** active  
**Check:** `tests/markdown/links.test.ts`, "a definition and the paragraph
above it", "reference links and definitions", "edges of the link reader"

**A definition cannot interrupt a paragraph**, as CommonMark has it: it opens
a paragraph or follows a definition that did, and `[r]: r.md` on the line
under a paragraph's text, a lazy continuation line included, is that text. A
paragraph ends here where the scan sees one end: at a blank line, a heading, a
thematic break, code, front matter, the last line of an HTML block a comment
opens, a line deeper in a block quote than the one above it, and in a list
item whose marker has nothing after it, or a heading or a thematic break. A
definition's label is CommonMark's link label, with no unescaped bracket and
at most 999 characters, and so is the second bracket of a reference link:
`[r][a[b]c]` is the shortcut `[r]` followed by text. The text after a run of
definitions is a paragraph of its own, and its brackets pair with none before
it. Still simple: a definition is read on one line and at most three columns
from the margin, in a list item too, so a label, a destination or a title that
runs onto the next line defines nothing, a definition under a title written on
a line of its own is that paragraph's text, and so is one indented four
columns under another, where CommonMark takes the indentation off; one on a
list item's marker line is not read, as nothing there is but the item; a line
`===` or `---` under a definition makes a heading of it; `[^1]: text` is a
footnote, as GitHub reads it; and a second bracket of nothing but spaces,
`[r][ ]`, is read as `[r][]`, where commonmark.js looks up an empty label and
finds nothing.

## three-masks

**Three masks, one a question, every offset kept.**

**Status:** active  
**Check:** `tests/markdown/scan.test.ts`, "masks";
`tests/markdown/properties.test.ts`, "masks"

**Three masks, one for each question a tool asks**, all preserving every
offset and line terminator:

| Mask | Blanked | Asked by |
| --- | --- | --- |
| `structure` | front matter, code, raw-text HTML, comments | "is this a heading, an item, a link?" |
| `prose` | front matter, comments | "does this section say anything?" |
| `directives` | front matter, code, raw-text HTML | "what does `<!-- @assert ... -->` say?" |

## made-when-first-read

**Links, items and the `directives` mask are made when first read.**

**Status:** active  
**Check:** `tests/markdown/scan.test.ts`, "what is made only when it is read":
links and list items are made once; unchecked: the same of the `directives`
mask, and that none is made before it is read

**What a caller does not read is not made.** Links, list items and the
`directives` mask are made the first time each is read, and kept; the
`structure` and `prose` masks, headings and tables are made with the scan,
since headings are read from both masks and every tool reads headings.

## claims-open-an-item

**A claim is an item that opens with a label in a code span.**

**Status:** active  
**Check:** `tests/markdown/claims.test.ts`; not so in `findClaims` for a label
on the line under a bare marker, nor for an item on its parent's marker line

**Claims, read here.** A consumer of the family marks each item of its
specifications with how far it holds, `` - `Implemented`: `` or
`` `Specified` ``, `` `Target` ``, `` `Hypothesis` ``, and asked that a claim
be held to its evidence, and a checklist or a ledger to the claims it cites.
spec-guard does the first and spec-graph the second, so which item is a claim,
and of which label, is read here, once (`findClaims`):

- **A claim is a list item whose text opens with a code span holding a label
  of the vocabulary the caller names**, after a task checkbox where there is
  one, exact in case. Prose, emphasis, or a span the vocabulary lacks makes
  none: a code span at the head of an item is as often code.

- **An item's own text is the item less what is nested under it**, so a nested
  item is a claim of its own, and its labels are none of its parent's.
  `labels` lists every label the own text writes as a code span, each once,
  the opening one first; more than one is a claim that says two things, which
  is the caller's to report.

- **The item keeps its whole range**, so what is written under it, a directive
  with the rest, lies inside it, and the innermost claim around an offset is
  the one it belongs to.

- **One pass**, over the items and the code spans in document order with the
  open items on a stack: claims nested six hundred deep are read in time
  linear in the document (`tests/markdown/linear.test.ts`), and 300 documents
  made at random agree with a reading that compares every item and span with
  every other.

## commit-references-marked

**A commit is cited by `commit` and a subject or a hash.**

**Status:** active  
**Check:** `tests/markdown/commits.test.ts`

**Commit references, read here.** A register row that is done names the commit
that did it, and a ticked checklist item may name one as its evidence.
spec-graph holds both to the history, and a commit that an orientation
document names, so which words name a commit is read here, once
(`findCommitReferences`):

- **Marked, never guessed.** The word `commit`, in any case, then spaces or
  tabs on its line, then a subject between quotes, straight or curly, closed
  on that line and not blank, or a hash of 7 to 40 hexadecimal digits that is
  a whole word or the whole of a code span:
  `commit "Refuse a refund over its capture"`, `commit 1a2b3c4`. `commits`,
  `recommit`, "commit to" and a hash that runs on into a word name nothing.
  The quotes are double ones, and a word is a run of ASCII letters, digits and
  `_`: `post-commit "a"` names a commit, and `pre_commit "a"` does not.

- **The word is read where structure is**, in the structure mask, so one in
  code, a comment or front matter names nothing; what follows it is read in
  the text, so a subject keeps the code spans and markup it holds.

- **A reference read is stepped past**, so a subject that says "commit" is one
  reference.

- **Linear.** Each closing quote is looked for forward from where it was last
  found, so quotes that open and never close are read in time linear in the
  document (`tests/markdown/linear.test.ts`).

- Whether the commit exists is the caller's to ask of git. Nothing here reads
  it ([pure-functions-only](shared-core.md#pure-functions-only)).

## annotations-bind-below

**An annotation is about the item it is in, or the one below it.**

**Status:** active  
**Check:** `tests/markdown/annotations.test.ts`; not so in spec-graph for an
`id` with spaces at its ends, which it takes off

- **`bindToItems`**: an annotation written in a comment is about the item it
  is written on or, alone on its line, about the item directly below it, with
  nothing but blank lines or other comments between. Indented under an item,
  it is about the innermost item it is indented under, unless the one directly
  below is nested in that one. Indented under none and above no item, it is
  about the last item written above it, where a line of text in its place
  would still be in that item, so never right after a blank line. Code and
  raw-text HTML are no blank line. One pass, the open items on a stack.

- **`findItemIds`**: the name each item's `@spec-item` gives it - a closed
  comment that opens with the directive, attributes quoted with either mark or
  bare, the last `id` written, a flag read as `true` - and where two are about
  one item, the last is its own.

## register-rows-by-key

**A register row is named by its key cell.**

**Status:** active  
**Check:** `tests/markdown/registers.test.ts`; not so in spec-graph, which has
a reader of its own: it reads past an anchor that a key cell opens with, and
reads a table that has a relation column and no status

- **`findRegisterRows`**: each table with a column whose header names a key
  (`ID`, `Key`, `Ref`, `#`, `ADR`, ...) and one whose header names a status
  (`Status`, `State`, `Stage`, ...), the first of each, in either order; each
  row named by its key cell read flat, a key of no letter or digit or a
  placeholder naming none, at the status its cell says, or none for an empty
  cell or a placeholder. Flat is without the marks `*`, `_`, `~` and `` ` ``,
  and with the text of an inline or wiki link in place of the link.

## anchors-as-rendered

**A heading's `githubAnchor` is the anchor GitHub gives it.**

**Status:** active  
**Check:** `tests/markdown/headings.test.ts`, "slugs and anchors", "GitHub
anchors"; `tests/markdown/inline.test.ts`; not so in the scan for a heading of
two or more lines over `===` or `---`, of which it reads the last line alone

**GitHub's anchor, beside the slug.** A heading's `slug` and `anchor` are
spec-graph's, and its item ids are made of them, so they stay as they are.

Each heading has **`githubAnchor`**, the anchor GitHub gives it, and
`githubSlug` gives GitHub's slug of a text:

- **The text as rendered.** GitHub slugs the text its renderer shows, so
  `renderedText` reads the one line of a heading as GitHub's cmark-gfm does
  for what reaches a slug: code spans, backslash escapes, character
  references, raw HTML tags, autolinks, inline links (their text) and images
  (nothing), and emphasis of `*` and `_` by CommonMark's delimiter rules,
  version 0.29, where a symbol beside a run is not punctuation. This is the
  one place the scanner renders, and only a line; it stays linear
  (`tests/markdown/linear.test.ts`).

- **The slug.** Each character lowered on its own, so no final sigma is made;
  every character dropped but letters (`Alphabetic`), marks, decimal digits,
  connector punctuation such as `_`, hyphens and spaces; each space a hyphen.
  A tab and a no-break space are dropped, where `slugify` hyphenates them.

- **Repeats** are counted among the GitHub slugs as `anchor` counts slugs:
  `-1`, `-2`, skipping a suffixed form a heading already took.

- **Undecided is `null`.** A named character reference outside the ISO 8859-1
  names and a few others is a character or literal text by HTML's table of
  2,231 names, and a full reference link, `[text][label]`, is a link or
  literal text by a definition elsewhere; a heading that holds one has no
  `githubAnchor`, and takes no place in the count.

- **Measured, not inferred.** Every anchor and text in
  `tests/markdown/github-anchors.ts` is what GitHub's Markdown API gave, but
  for the `null`s above and one difference: GitHub links a bare URL by itself,
  `https://x.y/_a_`, and keeps its underscores, which this reads as emphasis.
  GitHub also accepts a numeric character reference of up to eight digits,
  where CommonMark allows seven, and so does this.
