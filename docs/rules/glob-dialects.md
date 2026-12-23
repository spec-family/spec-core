# Glob dialects

What holds today, one rule under each name.

The ADRs in `docs/adr/` are still in force: where this document differs from
them, they win.

## dialect-is-named

**The glob dialect is a required option.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "the path dialect", "the ripgrep
dialect" and "the gitignore dialect", for the table; unchecked: that `dialect`
is required, which only the type `GlobOptions` says

The tools read the same syntax against different things, and these differences
are the point:

- spec-brief, spec-graph and the scopes of spec-harness match a pattern
  against the whole path; spec-harness reads the names of manifests as `glob=`
  is read.

- spec-guard's `glob=` follows ripgrep's `-g`: a pattern with no `/` is
  matched against the file name at any depth.

- spec-guard's `exclude=` follows `.gitignore`: `tests` excludes every `tests`
  directory and everything in it.

**The dialect is a named, required option; the syntax and the engine are
one.**

| Dialect | Matched against | A pattern with no `/` | Everything beneath a match |
| --- | --- | --- | --- |
| `path` | the whole path, anchored | a literal names a file, a directory or either, as the caller says | only for a literal read as a directory, or `dir/` |
| `ripgrep` | the whole path, or the last segment when the pattern has no `/` | matches the file name at any depth | only for `dir/` |
| `gitignore` | the path or any directory above it | matches any segment at any depth | yes, always |

A leading `./` does not count as a `/`. In `gitignore` a trailing `/` does not
count either, and a leading one anchors the pattern at the root. In `path` a
literal is read as either a file or a directory unless the caller says which,
so it matches what lies beneath it too.

## globstar-is-a-segment

**A double star is a globstar only as a whole segment.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "reads a globstar as whole
directories, and a trailing one as at least one segment", "refuses ** inside a
name with the two patterns the writer may have meant, built from theirs" and
"advises patterns that compile, beside a brace too"

- `**` is a globstar only as a whole segment. In the middle or at the start it
  is zero or more whole directories; at the end it is **at least one**
  segment, so `docs/**` is the directory's contents and not the directory.
  This is `.gitignore`'s reading, and it keeps a witness, a path that two
  patterns share ([one-engine-exact-answers](#one-engine-exact-answers)), from
  being the directory itself: `docs/adr/**` against itself yields
  `docs/adr/x`, never `docs/adr`.

- `**` inside a name (`docs/**.md`, `a**b`) is an error. `.gitignore`, bash
  and minimatch read it as `*`, and a writer may mean any depth. Reading it as
  `*` would quietly leave out the nested files such a writer means, so the
  pattern is refused with the two ways to say what was meant, written from the
  pattern as given: `docs/**.md` is told `docs/**/*.md` for any depth or
  `docs/*.md` for one level, `src/a**` `src/a*/**` or `src/a*`, `a**b`
  `a*/**/*b` or `a*b`. Only the runs of stars change; braces, classes and
  escapes are kept as written, and a run beside a brace keeps a star on that
  side too, so the advice compiles unless something else in the pattern is
  wrong.

## characters-and-case

**A character is a code point, and the caller always states the case.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "never lets a wildcard or a class
cross a separator", "counts characters as code points, so ? matches one
whatever its encoding" and "takes case from the caller, the same on every
host"; the table that "the syntax every dialect shares" opens with, for a
leading dot; unchecked: that `caseSensitive` is required, which only the type
`GlobOptions` says

- `*`, `?` and classes never match `/`; `*` matches a leading dot.

- Characters are code points.

- **Case is required**, `caseSensitive: true | false`, with no default. The
  family's rule for paths is case-sensitive everywhere: git's paths are, and a
  result must not depend on the host.

## malformed-pattern-refused

**A malformed or too large pattern is an error in every dialect.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "the syntax every dialect shares";
not so in `src/pattern/glob.ts`, which reads `*((a)|b)` as characters and
refuses the class in `[!(|]x`

- Malformed is an error in every dialect: an unclosed `[` or `{`, a range that
  runs backwards, such as `[b-a]`, an extended glob, a `..`, and, outside a
  class, a `\` before an ASCII letter or digit, before a `/` or at the end (a
  Windows separator typed by mistake, unless the caller asks for `backslash:
  'separator'`). A lone `}` is a literal: it cannot mean anything else. An
  extended glob is a group holding a `|` after `*`, `?`, `+`, `@` or `!`,
  which is what one is written for; without a `|`, `C++(notes).md` and
  `*(2017).md` are names with parentheses in them, as ripgrep and `.gitignore`
  read them.

- The empty pattern is an error: it names nothing, and a list holding one is
  more likely a mistake in a configuration file than a wish to match nothing.

- A pattern too large to compile is refused as a malformed one is: braces that
  expand to more than 256 patterns, or an automaton past 65,536 states.
  `parseGlob`, which says why it cannot compile a pattern, and `compileGlob`,
  which throws a `GlobError` naming the pattern, both give an automaton too
  large as they give every other reason. A caller can give a function as
  `literal`, which is asked whether a literal is a file or a directory; what
  it throws is passed on: it is the caller's failure, not the pattern's.

## last-match-wins

**`!` belongs to a list, and the last match wins.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "a list" and "keeps a leading `!` in
front, as a list reads it"; "the syntax every dialect shares", for a `!` in a
pattern

- `!` is a list concern, not a pattern's: `parseGlobList` reads entries in
  order and the last match wins, as in `.gitignore`. But a `!` entry takes out
  all that it matches, and git does not: after `build/`, `!build/x` takes
  `build/x` out, and after `*.log`, `!keep/` takes `keep/a.log` out; git
  leaves both ignored. A path that no entry matches is not in the list.

## one-engine-exact-answers

**One automaton answers matching and the set questions, never by a guess.**

**Status:** active  
**Check:** `tests/pattern/oracle.test.ts`, "matching agrees with the oracle"
and "witnesses agree with enumeration"; `tests/pattern/glob.test.ts`, "a
witness" and "cost"

**One engine**: a Thompson automaton over code points, simulated with a set of
live states. Matching costs at most the automaton's size times the path's
length. The same automata answer the set questions by a breadth-first search
over their product, with the automata to avoid tracked as sets of live states:

- `globWitness(include, exclude)` - a shortest valid path every `include`
  matches and no `exclude` does, spelled with readable characters where it can
  be, or `none` as a proof that there is no such path, or `undecided` when the
  search has met its budget.

- `globCovers(outer, inner)` - whether `inner` lies inside the union of
  `outer`: a witness search for `inner` avoiding `outer`.

A witness is a valid path from the repository root: no empty, `.` or `..`
segment, no NUL. So a pattern rooted at the filesystem's root has no witness,
and every `outer` covers it. Characters are tried at the boundaries of every
set in play, which meets every combination of answers those sets can give, so
`none` is exact. The set questions are defined for case-sensitive globs only,
which is every scope.

## dot-segments-dropped

**`.` is dropped, and `..` is an error.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "the syntax every dialect shares",
among them "refuses a rooted `./` as it refuses a rooted `.`: the root, not
everything under it"; `tests/pattern/differential.test.ts`, for a `..` after a
segment

- A `.` segment names nothing and is dropped; a pattern left naming no path,
  or holding a `..`, is an error (`rebaseGlob` alone reads a leading one). A
  trailing slash is read after that, so it cannot make a pattern that names no
  path name the contents of `.`.

## contents-exclude-the-directory

**A directory's contents do not include the directory itself.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "reads a globstar as whole
directories, and a trailing one as at least one segment", "leaves the
directory out of its contents where the pattern is rooted too", "the path
dialect", "the ripgrep dialect" and "the gitignore dialect";
`tests/pattern/oracle.test.ts`, for `dir/**` in `gitignore`

- In `path` and `ripgrep` a directory's contents do not include the directory:
  `dir/`, `dir/**`, and in `path` a literal read as a directory, all match
  what is beneath it, never `dir` itself. There a trailing slash always means
  contents, glob syntax or not; in `gitignore` it is dropped, so `dir/` is
  `dir` and everything in it, while `dir/**` leaves `dir` itself out.

## braces-expand-first

**Braces expand before slashes, dots and literals are read.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "a leading slash on a brace
alternative"; "refuses a brace alternative that names no path, as that text
alone is, and names it", "keeps an alternative that names a path, whatever
dots and slashes it holds" and "reads the slashes after a leading `./` with
it, as POSIX reads `.//docs`: relative, never rooted"; "reads blanks, a `!`
and an extended glob in the pattern as typed, not in what its braces give";
the table that "the syntax every dialect shares" opens with, for a class and a
`\`

- Braces expand before anything else is decided, but for blanks around the
  pattern, a `!` at its start, an extended glob, and each class and `\`, which
  are read in the pattern as typed: `{!a,b}` is `!a` or `b`, and `{a, b}` is
  `a` or ` b`, with the blank. So `src/{a.ts,lib}` is two literals, each read
  as a file, a directory or either, as a literal without braces would be. A
  trailing slash is read after the braces, too. An alternative ending in `/`
  is read as that alternative written alone, so `{src/,lib}` is `src/**` or
  `lib` in the `path` and `ripgrep` dialects, the contents of `src` matched
  against the whole path, as `src/` and `{src,lib}/` are.

  In `gitignore` a trailing slash is dropped wherever it stands and the
  directory is excluded with everything in it, as git excludes a directory a
  slash names: `{build/,dist}` is `build` or `dist`. An alternative that names
  no path - only `.` and empty segments, or nothing - is refused in every
  dialect, as that text written alone is, before its slash is read, and the
  refusal names it as the braces gave it: `the braces expand to "./", which
  names no path`, and for `{,a}`, as the empty pattern is refused, `the braces
  expand to an empty pattern`.

  What stands beside the dots and slashes still counts: `src/{./,a}` is `src/`
  or `src/a`, `a{,.ts}` is `a` or `a.ts`, and a leading `./` on a longer
  alternative is dropped, as on a whole pattern, so `{./a,b}` reads as `{a,b}` -
  in `ripgrep`, `a` at any depth, as `./a` is. Braces expand before a leading
  slash is read, too. An alternative that starts with `/` reads as that text
  written alone, in each dialect's terms: in `path` and `ripgrep` it is rooted
  at the filesystem's root, and in `gitignore` it is anchored at the
  repository root, as git reads a leading slash. So `{/docs,x}` is `/docs` or
  `x`.

  A `/` before the braces roots every alternative, `/{docs,x}` being `/docs`
  or `/x`; and a `/` after a segment starts no text the braces give:
  `a/{/b,c}` is `a//b` or `a/c`, and `a//b` is `a/b`, its empty segment naming
  nothing.

  A leading `./` goes with the slashes after it, as POSIX reads `.//docs` as
  `./docs`, so `.//docs` is `docs` in every dialect, relative as `./docs` is,
  and `{.//docs,x}` is `docs` or `x`.

  A slash that the braces give right after the pattern's `./` goes with it
  too, since braces expand first: `./{/docs,x}` is `.//docs` or `./x` and
  roots neither. A `/` before the `./` still roots the pattern, `/.//docs`
  being `/docs`, as a run of slashes alone still names the root. A `./`
  followed by nothing but slashes and `./` is refused as `./` is, `the pattern
  names the root itself, not a path under it`.

## rebase-by-alternative

**Below the root, a `path` pattern is rebased one alternative at a time.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "a pattern typed below the root"

**A pattern typed below the root is rebased onto it by `rebaseGlob`, braces
first.** A tool run in a subdirectory that matches whole paths from the root
reads what was typed from where it was typed, and joining the directory to the
pattern as strings would not read the braces: `{/docs,x}` typed in `sub` would
be `sub/docs` or `sub/x`. `rebaseGlob` reads the pattern as the `path` dialect
does and rebases each alternative the braces give as that text written alone
would be. One with a leading `/` is rooted at the filesystem's root, which no
directory moves, and is kept; any other gets the directory in front, a leading
`..` climbing out of it. So `{/docs,x}` typed in `sub` is `{/docs,sub/x}`,
`{../a,b}` typed in `sub/deep` is `{sub/a,sub/deep/b}`, and `{/,x}` is
`{/,sub/x}`, refused as it is at the root. When every alternative is rebased
alike the braces stay as written, `{a,b}` being `sub/{a,b}`, and a `!` before
the pattern stays before it, as a list reads one. What cannot be rebased
faithfully is refused with a reason rather than written: a `..` that climbs
above the root, in the words a pattern climbing out is refused in; a directory
whose name a pattern would read as syntax - a `*`, `?`, `[`, `{` or `\` in it,
or a `!` or a space it starts with; and alternatives that must be written out
and hold a `,` or a `}`, which would read as braces. The other two dialects
are not rebased: a `ripgrep` or `gitignore` pattern without a slash matches at
any depth, and git anchors a leading slash at the directory that holds the
`.gitignore`, readings of their own that no tool run in a subdirectory asks
for.

## alternatives-as-read

**`globAlternatives` gives each alternative as the parser reads it.**

**Status:** active  
**Check:** `tests/pattern/glob.test.ts`, "a pattern's alternatives, as each is
read"

**`globAlternatives` gives a pattern's alternatives as they are read.** A tool
that needs them asks here, since one that expands the braces itself falls
behind the parser.

`globAlternatives` expands the braces as `parseGlob` does and gives, for each
alternative, whether it is rooted - by the pattern's own leading `/`, or by
its own with no `./` of the pattern's before it - and its text without the
`./` and the slashes it starts with, each `}` or `,` no group took written as
a class of that one character so that the text reads the same inside braces
again, except that it is no literal there: in `path`, `c}` can match `c}/a`,
and `c[}]` cannot; and whether the pattern itself is rooted. It refuses only
what stops it reading an alternative, in `parseGlob`'s words, and gives one
`parseGlob` refuses as read. What a tool does with a rooted alternative, and
what a trailing `/` means to it, stay the tool's.

## apart-before-any-search

**Globs that their patterns prove apart are never searched.**

**Status:** active  
**Check:** `tests/pattern/apart.test.ts`

**Two globs that the patterns alone prove apart answer `none` before any
search.** The search tracks subsets of states, which two scopes as different
as `src/**` and `docs/*.md` need not pay for. `globsApart` reads the parsed
alternatives, not the pattern's text. `globsApart(x, y)` holds when, for every
pair of their alternatives, one of two facts rules out a shared path:

- **The directories.** Every match of an alternative lies under its base, and
  two bases neither of which is the other or under it hold no path in common.
  An alternative that matches at any depth has the base `''`, which holds
  every path, so this fact never sets it apart.

- **The last name.** Every match ends in a name that starts with the literal
  characters before the last segment's first piece of syntax and ends with
  those after its last, an escaped character being a literal one. Two names
  that cannot start or cannot end as both say are different names. An
  alternative whose path may go on below its last segment fixes no name: a
  final `**` or `/`, every `gitignore` pattern, and a `path` literal read as a
  directory or as either.

It is a proof, read in time linear in each pair of alternatives, and `false`
says nothing. A glob that ignores case is never apart, since a literal does
not fix its letters. `globWitness` asks it for every two globs of `include`
and answers `none` when any two are apart. The answers are the search's except
where the search met its budget: a pair that is `undecided` there may answer
`none` here, which is the answer an unbounded search would give.
`tests/pattern/apart.test.ts` holds the proof against the search itself, over
every pair of its patterns in each dialect and reading.

## regex-without-regexp

**`compileRegex` reads JavaScript's dialect without `u`, but not all of it.**

**Status:** active  
**Check:** `tests/pattern/regex.test.ts`, "matching", "rejection", "agrees
with RegExp", "the one divergence" and "termination"

`compileRegex` reads JavaScript's dialect without `u`, held to `RegExp` by a
differential test. It matches anywhere in the subject, ignores case unless
told otherwise, and only says whether it matched, in time linear in the
subject. What an automaton cannot run, or `RegExp` reads as something the
writer did not mean, is refused with its place in the pattern. Among what is
refused: a backreference, lookaround and every other group that starts with
`(?`, except `(?:…)` and `(?<name>…)`, `\p{…}`, an octal escape, an escape
without a meaning such as `\A` or `\x4`, and a pattern of more than 4,096
states. One kind of answer differs: where case is ignored, a range is asked
for a character and its upper and lower case alone, so a range that holds the
micro sign (U+00B5) does not match the Greek mu (U+03BC), and in `RegExp` it
does.
