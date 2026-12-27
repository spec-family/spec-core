# Where the numbered decisions went

A title names a section of the old document, since most of them were divided.
A row is one section and one place its text went to. The old documents are in
`docs/adr/`. A row names a section as it stood at commit `548d8df`; the
paragraphs dated after that changed a sentence above them. Each went, with
that sentence, to one of the rules that its section has rows for.

- `Verbatim` is `yes` where the rule has every sentence of that section that
  went to it, word for word. Where it is `no`, the reason counts the sentences
  that differ. A sentence that went to a record or a todo is never `yes`.
- `obsolete` is what stayed behind of a section, and the reason says why.
- A section whose heading has no text of its own has no row.

| Old ID | Title | Destination | Verbatim | Reason |
| --- | --- | --- | --- | --- |
| ADR-0005 | Context | obsolete | no | how it was before the decision; said by another text that stays |
| ADR-0005 | Runs | [three-exit-codes](rules/tool-runs.md#three-exit-codes) | yes | |
| ADR-0005 | Runs | [unexpected-error-exits-two](rules/tool-runs.md#unexpected-error-exits-two) | no | of 7 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0005 | Runs | [foreseen-error-in-one-line](rules/tool-runs.md#foreseen-error-in-one-line) | no | of 17 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0005 | Runs | [empty-input-refused](rules/tool-runs.md#empty-input-refused) | no | of 11 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0005 | Runs | [colour-variables](rules/tool-runs.md#colour-variables) | no | of 12 sentences: 3 reworded |
| ADR-0005 | Runs | [unmatched-pattern-refused](rules/tool-runs.md#unmatched-pattern-refused) | no | of 6 sentences: 3 reworded |
| ADR-0005 | Runs | [no-option-taken-falsely](rules/tool-runs.md#no-option-taken-falsely) | no | of 5 sentences: 2 reworded |
| ADR-0005 | Runs | [hook-line-holds-no-write](rules/tool-runs.md#hook-line-holds-no-write) | no | of 5 sentences: 5 reworded |
| ADR-0005 | Runs | [marks-asked-one-way](rules/tool-runs.md#marks-asked-one-way) | no | of 9 sentences: 1 reworded, 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0005 | Runs | [mistyped-family-refused](rules/tool-runs.md#mistyped-family-refused) | no | of 5 sentences: 3 reworded |
| ADR-0005 | Runs | [opposites-refused-together](rules/tool-runs.md#opposites-refused-together) | no | of 4 sentences: 3 reworded |
| ADR-0005 | Runs | [one-value-per-option](rules/tool-runs.md#one-value-per-option) | no | of 9 sentences: 6 reworded, 1 without the label of an amendment |
| ADR-0005 | Runs | [wrong-line-before-help](rules/tool-runs.md#wrong-line-before-help) | no | of 4 sentences: 2 reworded |
| ADR-0005 | Runs | [nothing-measured-is-said](rules/tool-runs.md#nothing-measured-is-said) | yes | |
| ADR-0005 | Runs | [large-file-named-not-read](rules/tool-runs.md#large-file-named-not-read) | no | of 4 sentences: 1 without the label of an amendment |
| ADR-0005 | Runs | [no-prompts-no-network](rules/tool-runs.md#no-prompts-no-network) | yes | |
| ADR-0005 | Runs | obsolete | no | the measurement behind a decision; a step that is done; how a fault was found; how it was before the decision; replaced by a later text; said by another text that stays; a pointer to another passage; an alternative that was not taken |
| ADR-0005 | Git and the working tree | [git-is-read-only](rules/tool-runs.md#git-is-read-only) | yes | |
| ADR-0001 | Context | [2026-09-26-core-copied-not-depended-on](records/2026-09-26-core-copied-not-depended-on.md) | no | of 2 sentences: 1 reworded |
| ADR-0001 | Context | obsolete | no | how it was before the decision; how a fault was found |
| ADR-0001 | Decision | [2026-09-26-core-copied-not-depended-on](records/2026-09-26-core-copied-not-depended-on.md) | no | of 2 sentences: 1 reworded |
| ADR-0001 | Decision | [module-dependencies-declared](rules/shared-core.md#module-dependencies-declared) | yes | |
| ADR-0001 | Decision | [nothing-imported-from-outside](rules/shared-core.md#nothing-imported-from-outside) | no | of 3 sentences: 1 reworded |
| ADR-0001 | Decision | [copied-and-verified-by-hash](rules/shared-core.md#copied-and-verified-by-hash) | no | of 4 sentences: 1 reworded |
| ADR-0001 | Decision | [core-stays-private](rules/shared-core.md#core-stays-private) | no | of 4 sentences: 2 reworded |
| ADR-0001 | Decision | [copies-are-measured-here](rules/shared-core.md#copies-are-measured-here) | no | of 2 sentences: 1 reworded |
| ADR-0001 | Decision | [reports-built-not-written](rules/shared-core.md#reports-built-not-written) | no | of 7 sentences: 6 reworded, 1 with a link in place of a number |
| ADR-0001 | Decision | [one-way-to-count-lines](rules/shared-core.md#one-way-to-count-lines) | no | of 1 sentence: 1 reworded |
| ADR-0001 | Decision | [copies-checked-weekly](rules/shared-core.md#copies-checked-weekly) | no | of 5 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0001 | Decision | obsolete | no | how it was before the decision; the measurement behind a decision; a step that is done |
| ADR-0001 | Alternatives | [2026-09-26-core-copied-not-depended-on](records/2026-09-26-core-copied-not-depended-on.md) | no | of 6 sentences: 1 reworded |
| ADR-0001 | Consequences | [copied-and-verified-by-hash](rules/shared-core.md#copied-and-verified-by-hash) | no | of 3 sentences: 1 reworded |
| ADR-0001 | Consequences | [revisit-core-copying](todo.md#revisit-core-copying) | no | |
| ADR-0002 | Context | [bounded-by-the-input](rules/shared-core.md#bounded-by-the-input) | no | of 2 sentences: 2 reworded |
| ADR-0002 | Decision | [pure-functions-only](rules/shared-core.md#pure-functions-only) | no | of 9 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0002 | Decision | [terminal-width-table](rules/shared-core.md#terminal-width-table) | no | of 4 sentences: 3 reworded |
| ADR-0002 | Decision | [bounded-by-the-input](rules/shared-core.md#bounded-by-the-input) | no | of 7 sentences: 1 reworded |
| ADR-0002 | Decision | [refuse-rather-than-guess](rules/shared-core.md#refuse-rather-than-guess) | no | of 3 sentences: 1 reworded |
| ADR-0002 | Consequences | [pure-functions-only](rules/shared-core.md#pure-functions-only) | yes | |
| ADR-0002 | Consequences | obsolete | no | replaced by a later text |
| ADR-0006 | Context | [2026-09-26-five-tools-not-eleven](records/2026-09-26-five-tools-not-eleven.md) | no | |
| ADR-0006 | Context | obsolete | no | how it was before the decision |
| ADR-0006 | Decision | [2026-09-26-five-tools-not-eleven](records/2026-09-26-five-tools-not-eleven.md) | no | of 20 sentences: 1 reworded |
| ADR-0006 | Consequences | [2026-09-26-five-tools-not-eleven](records/2026-09-26-five-tools-not-eleven.md) | no | |
| ADR-0006 | Consequences | [revisit-core-copying](todo.md#revisit-core-copying) | no | of 1 sentence: 1 reworded |
| ADR-0008 | Decision | [mcp-revisions-served](rules/shared-core.md#mcp-revisions-served) | no | of 1 sentence: 1 reworded |
| ADR-0009 | Decision | [core-stays-private](rules/shared-core.md#core-stays-private) | no | of 6 sentences: 5 reworded, 1 without the label of an amendment |
| ADR-0003 | Context | [dialect-is-named](rules/glob-dialects.md#dialect-is-named) | no | of 4 sentences: 2 reworded |
| ADR-0003 | Context | obsolete | no | how it was before the decision |
| ADR-0003 | Decision | [dialect-is-named](rules/glob-dialects.md#dialect-is-named) | no | of 7 sentences: 2 reworded |
| ADR-0003 | Decision | [globstar-is-a-segment](rules/glob-dialects.md#globstar-is-a-segment) | no | of 7 sentences: 4 reworded |
| ADR-0003 | Decision | [characters-and-case](rules/glob-dialects.md#characters-and-case) | yes | |
| ADR-0003 | Decision | [malformed-pattern-refused](rules/glob-dialects.md#malformed-pattern-refused) | no | of 7 sentences: 4 reworded |
| ADR-0003 | Decision | [last-match-wins](rules/glob-dialects.md#last-match-wins) | no | of 1 sentence: 1 reworded |
| ADR-0003 | Decision | [one-engine-exact-answers](rules/glob-dialects.md#one-engine-exact-answers) | no | of 8 sentences: 2 reworded |
| ADR-0003 | Decision | [dot-segments-dropped](rules/glob-dialects.md#dot-segments-dropped) | no | of 2 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0003 | Decision | [contents-exclude-the-directory](rules/glob-dialects.md#contents-exclude-the-directory) | no | of 2 sentences: 2 reworded |
| ADR-0003 | Decision | [braces-expand-first](rules/glob-dialects.md#braces-expand-first) | no | of 14 sentences: 8 reworded, 3 without the label of an amendment |
| ADR-0003 | Decision | [rebase-by-alternative](rules/glob-dialects.md#rebase-by-alternative) | no | of 8 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0003 | Decision | [alternatives-as-read](rules/glob-dialects.md#alternatives-as-read) | no | of 5 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0003 | Decision | [apart-before-any-search](rules/glob-dialects.md#apart-before-any-search) | no | of 16 sentences: 7 reworded, 1 without the label of an amendment |
| ADR-0003 | Decision | obsolete | no | how a fault was found; a pointer to another passage; how it was before the decision; replaced by a later text; said by another text that stays |
| ADR-0003 | Consequences for each tool | [regex-without-regexp](rules/glob-dialects.md#regex-without-regexp) | no | of 1 sentence: 1 reworded |
| ADR-0005 | Paths and patterns | [paths-compare-case-sensitively](rules/document-status.md#paths-compare-case-sensitively) | no | of 2 sentences: 1 reworded, 1 with a link in place of a number |
| ADR-0005 | Paths and patterns | [roots-name-module-folders](rules/document-status.md#roots-name-module-folders) | no | of 14 sentences: 1 reworded, 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0005 | Paths and patterns | obsolete | no | a step that is done |
| ADR-0005 | Documents and state | [document-is-the-record](rules/document-status.md#document-is-the-record) | no | of 3 sentences: 1 reworded |
| ADR-0005 | Documents and state | [where-a-status-is-read](rules/document-status.md#where-a-status-is-read) | no | of 11 sentences: 8 reworded, 2 without the label of an amendment |
| ADR-0005 | Documents and state | [status-section-is-history](rules/document-status.md#status-section-is-history) | no | of 11 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0005 | Documents and state | [deliberate-differences](rules/document-status.md#deliberate-differences) | no | of 7 sentences: 4 reworded |
| ADR-0005 | Documents and state | [status-not-read-by-path](rules/document-status.md#status-not-read-by-path) | no | of 11 sentences: 5 reworded, 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0005 | Documents and state | [state-outside-the-tree](rules/document-status.md#state-outside-the-tree) | no | of 2 sentences: 2 reworded |
| ADR-0005 | Documents and state | [lifecycle-words](rules/document-status.md#lifecycle-words) | no | of 10 sentences: 6 reworded |
| ADR-0005 | Documents and state | [2026-11-12-deferred-is-not-in-force](records/2026-11-12-deferred-is-not-in-force.md) | no | of 7 sentences: 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0005 | Documents and state | [paused-items-kept](rules/document-status.md#paused-items-kept) | no | of 3 sentences: 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0005 | Documents and state | [premises-and-goals](rules/document-status.md#premises-and-goals) | no | of 2 sentences: 1 reworded |
| ADR-0005 | Documents and state | [status-words-in-english](rules/document-status.md#status-words-in-english) | no | of 6 sentences: 4 reworded |
| ADR-0005 | Documents and state | [record-names-read-once](rules/document-status.md#record-names-read-once) | no | of 3 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0005 | Documents and state | obsolete | no | a step that is done; said by another text that stays; the measurement behind a decision; replaced by a later text |
| ADR-0005 | People | [two-human-gates](rules/document-status.md#two-human-gates) | yes | |
| ADR-0005 | People | [rulings-cannot-be-forged](rules/document-status.md#rulings-cannot-be-forged) | yes | |
| ADR-0005 | People | [rule-files-need-a-person](rules/document-status.md#rule-files-need-a-person) | no | of 5 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0005 | Consequences | [breaking-a-clause-needs-a-record](rules/document-status.md#breaking-a-clause-needs-a-record) | no | of 1 sentence: 1 reworded |
| ADR-0005 | Findings and output | [finding-and-hint](rules/tool-output.md#finding-and-hint) | yes | |
| ADR-0005 | Findings and output | [format-versions](rules/tool-output.md#format-versions) | no | of 2 sentences: 2 reworded |
| ADR-0005 | Findings and output | [stable-fingerprints](rules/tool-output.md#stable-fingerprints) | no | of 6 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0005 | Findings and output | [one-json-envelope](rules/tool-output.md#one-json-envelope) | no | of 12 sentences: 8 reworded |
| ADR-0005 | Findings and output | [severity-words](rules/tool-output.md#severity-words) | no | of 5 sentences: 5 reworded |
| ADR-0005 | Findings and output | [tools-talk-through-clis](rules/tool-output.md#tools-talk-through-clis) | no | of 4 sentences: 2 reworded, 1 with a link in place of a number |
| ADR-0005 | Findings and output | [kept-answers-list-inputs](rules/tool-output.md#kept-answers-list-inputs) | no | of 7 sentences: 4 reworded, 1 without the label of an amendment |
| ADR-0005 | Findings and output | obsolete | no | a step that is done; how it was before the decision; said by another text that stays |
| ADR-0005 | Names | [full-package-names](rules/tool-releases.md#full-package-names) | no | of 13 sentences: 6 reworded, 1 without the label of an amendment |
| ADR-0005 | Names | [one-organization-and-scope](rules/tool-releases.md#one-organization-and-scope) | no | of 4 sentences: 3 reworded, 1 without the label of an amendment |
| ADR-0005 | Names | [history-keeps-old-names](rules/tool-releases.md#history-keeps-old-names) | no | of 4 sentences: 3 reworded |
| ADR-0005 | Names | obsolete | no | how it was before the decision; a step that is done; said by another text that stays |
| ADR-0005 | Documentation | [readme-is-the-front-page](rules/tool-releases.md#readme-is-the-front-page) | no | of 6 sentences: 1 without the label of an amendment |
| ADR-0005 | Documentation | [guides-stay-in-core](rules/tool-releases.md#guides-stay-in-core) | no | of 3 sentences: 3 reworded |
| ADR-0005 | Documentation | obsolete | no | how it was before the decision |
| ADR-0009 | Context | [version-says-what-changes](rules/tool-releases.md#version-says-what-changes) | no | of 4 sentences: 2 reworded |
| ADR-0009 | Context | obsolete | no | how a fault was found |
| ADR-0009 | Decision | [version-says-what-changes](rules/tool-releases.md#version-says-what-changes) | no | of 8 sentences: 3 reworded |
| ADR-0009 | Decision | [deprecated-before-removed](rules/tool-releases.md#deprecated-before-removed) | no | of 2 sentences: 1 reworded |
| ADR-0009 | Decision | [one-release-a-round](rules/tool-releases.md#one-release-a-round) | no | of 2 sentences: 1 reworded |
| ADR-0009 | Decision | [changelog-states-the-policy](rules/tool-releases.md#changelog-states-the-policy) | no | of 3 sentences: 2 reworded |
| ADR-0009 | Decision | [2026-09-30-minor-can-turn-a-run-red](records/2026-09-30-minor-can-turn-a-run-red.md) | no | |
| ADR-0009 | Decision | [what-stable-takes](rules/tool-releases.md#what-stable-takes) | no | of 5 sentences: 2 reworded |
| ADR-0009 | Decision | [new-rules-warn-first](rules/tool-releases.md#new-rules-warn-first) | no | of 1 sentence: 1 reworded |
| ADR-0009 | Decision | [harness-lower-bounds](rules/tool-releases.md#harness-lower-bounds) | no | of 3 sentences: 3 reworded |
| ADR-0009 | Decision | obsolete | no | replaced by a later text; said by another text that stays; a step that is done; a pointer to another passage |
| ADR-0009 | Alternatives | [2026-09-30-minor-can-turn-a-run-red](records/2026-09-30-minor-can-turn-a-run-red.md) | no | of 7 sentences: 1 reworded |
| ADR-0009 | Consequences | [version-says-what-changes](rules/tool-releases.md#version-says-what-changes) | no | of 2 sentences: 2 reworded |
| ADR-0009 | Consequences | [support-window-at-stable](todo.md#support-window-at-stable) | no | of 1 sentence: 1 reworded |
| ADR-0009 | Consequences | obsolete | no | a step that is done |
| ADR-0004 | Context | [simple-outside-code](rules/markdown-reading.md#simple-outside-code) | yes | |
| ADR-0004 | Context | obsolete | no | how it was before the decision |
| ADR-0004 | Decision | [commonmark-decides-code](rules/markdown-reading.md#commonmark-decides-code) | no | of 12 sentences: 1 reworded |
| ADR-0004 | Decision | [simple-outside-code](rules/markdown-reading.md#simple-outside-code) | no | of 2 sentences: 1 reworded |
| ADR-0004 | Decision | [unclosed-front-matter](rules/markdown-reading.md#unclosed-front-matter) | no | of 2 sentences: 1 reworded |
| ADR-0004 | Decision | [keys-of-any-script](rules/markdown-reading.md#keys-of-any-script) | no | of 2 sentences: 1 reworded |
| ADR-0004 | Decision | [one-key-written-back](rules/markdown-reading.md#one-key-written-back) | no | of 3 sentences: 1 without the label of an amendment |
| ADR-0004 | Decision | [images-inside-link-text](rules/markdown-reading.md#images-inside-link-text) | yes | |
| ADR-0004 | Decision | [links-hold-no-links](rules/markdown-reading.md#links-hold-no-links) | yes | |
| ADR-0004 | Decision | [definitions-open-paragraphs](rules/markdown-reading.md#definitions-open-paragraphs) | no | of 5 sentences: 2 reworded |
| ADR-0004 | Decision | [three-masks](rules/markdown-reading.md#three-masks) | no | of 6 sentences: 2 reworded |
| ADR-0004 | Decision | [made-when-first-read](rules/markdown-reading.md#made-when-first-read) | yes | |
| ADR-0004 | Decision | [claims-open-an-item](rules/markdown-reading.md#claims-open-an-item) | no | of 10 sentences: 1 without the label of an amendment |
| ADR-0004 | Decision | [commit-references-marked](rules/markdown-reading.md#commit-references-marked) | no | of 13 sentences: 2 reworded, 1 without the label of an amendment, 1 with a link in place of a number |
| ADR-0004 | Decision | [annotations-bind-below](rules/markdown-reading.md#annotations-bind-below) | no | of 5 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0004 | Decision | [register-rows-by-key](rules/markdown-reading.md#register-rows-by-key) | no | of 1 sentence: 1 reworded |
| ADR-0004 | Decision | [anchors-as-rendered](rules/markdown-reading.md#anchors-as-rendered) | no | of 16 sentences: 2 reworded, 1 without the label of an amendment |
| ADR-0004 | Decision | obsolete | no | how a fault was found; how it was before the decision; said by another text that stays; the measurement behind a decision; a step that is done |
| ADR-0004 | Open questions | [anchors-no-heading-gives](todo.md#anchors-no-heading-gives) | no | |
| ADR-0004 | Open questions | [images-inside-link-text](rules/markdown-reading.md#images-inside-link-text) | no | of 3 sentences: 1 reworded |
| ADR-0004 | Open questions | [commonmark-decides-code](rules/markdown-reading.md#commonmark-decides-code) | no | of 3 sentences: 1 reworded |
| ADR-0004 | Open questions | obsolete | no | said by another text that stays |
| ADR-0004 | Consequences | obsolete | no | a step that is done |
| ADR-0001 | Consequences | [checked-against-something-else](rules/tests-and-toolchain.md#checked-against-something-else) | no | of 2 sentences: 1 reworded |
| ADR-0003 | How the differences were found | [checked-against-something-else](rules/tests-and-toolchain.md#checked-against-something-else) | no | of 3 sentences: 1 reworded |
| ADR-0003 | Consequences for each tool | obsolete | no | a step that is done |
| ADR-0004 | Consequences | [checked-against-something-else](rules/tests-and-toolchain.md#checked-against-something-else) | yes | |
| ADR-0007 | Context | obsolete | no | how it was before the decision |
| ADR-0007 | Decision | [checked-against-something-else](rules/tests-and-toolchain.md#checked-against-something-else) | no | of 10 sentences: 1 reworded |
| ADR-0007 | Decision | [thresholds-are-measurements](rules/tests-and-toolchain.md#thresholds-are-measurements) | no | of 3 sentences: 2 reworded |
| ADR-0007 | Decision | [negative-case-tested](rules/tests-and-toolchain.md#negative-case-tested) | yes | |
| ADR-0007 | Decision | [cost-is-a-ratio](rules/tests-and-toolchain.md#cost-is-a-ratio) | no | of 9 sentences: 2 reworded, 2 without the label of an amendment |
| ADR-0007 | Consequences | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-27: the first gate | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-27: the first sweep under the gate | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-27: the sweep of 119345e, and the gate at 94.5 | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-28: the sweeps of d5fab98 and 65ef842, and what timing out hid | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-28: what only a clock held | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-09-30: the sweep in shards | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-10-07: a sweep that measured the runner | obsolete | no | the retired mutation sweep |
| ADR-0007 | 2026-10-11: the order a mutant's test files run in | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-10-12: nothing the sweep reads stands under an `as` | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-10-12: a survivor that is a file that did not load | obsolete | no | how a fault was found |
| ADR-0007 | 2026-10-24: what a clock decided | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-11-08: what a clock decided, written out or marked | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-11-09: the order's own record of the last run | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-11-12: the record shared between a sweep's workers | obsolete | no | the measurement behind a decision |
| ADR-0007 | 2026-12-07: the scanner's loops, bounded | obsolete | no | the measurement behind a decision |
| ADR-0008 | Context | [recommended-versions](rules/tests-and-toolchain.md#recommended-versions) | no | of 2 sentences: 1 reworded |
| ADR-0008 | Decision | [oldest-runtime-typed](rules/tests-and-toolchain.md#oldest-runtime-typed) | no | of 2 sentences: 2 reworded |
| ADR-0008 | Decision | [strictest-compiler-options](rules/tests-and-toolchain.md#strictest-compiler-options) | yes | |
| ADR-0008 | Decision | [actions-pinned-to-commits](rules/tests-and-toolchain.md#actions-pinned-to-commits) | no | of 1 sentence: 1 reworded |
| ADR-0008 | Decision | [runner-images-named](rules/tests-and-toolchain.md#runner-images-named) | no | of 1 sentence: 1 reworded |
| ADR-0008 | Decision | obsolete | no | replaced by a later text |
| ADR-0008 | Consequences | [reread-toolchain-versions](todo.md#reread-toolchain-versions) | no | of 1 sentence: 1 reworded |
| ADR-0008 | Consequences | obsolete | no | a step that is done |
| ADR-0008 | Amended 2026-10-07: vitest is held on 4 until Stryker's runner reads 5 | [recommended-versions](rules/tests-and-toolchain.md#recommended-versions) | no | of 4 sentences: 1 reworded |
| ADR-0008 | Amended 2026-10-07: vitest is held on 4 until Stryker's runner reads 5 | obsolete | no | a step that is done; the measurement behind a decision |
| ADR-0008 | Amended 2026-10-08: every job names its runner image | [runner-images-named](rules/tests-and-toolchain.md#runner-images-named) | no | of 14 sentences: 10 reworded, 1 without the label of an amendment |
| ADR-0008 | Amended 2026-10-08: every job names its runner image | [image-moves-on-purpose](rules/tests-and-toolchain.md#image-moves-on-purpose) | no | of 14 sentences: 4 reworded |
| ADR-0008 | Amended 2026-10-08: every job names its runner image | [move-gates-image](todo.md#move-gates-image) | no | of 14 sentences: 9 reworded |
| ADR-0008 | Amended 2026-10-08: every job names its runner image | obsolete | no | the measurement behind a decision; the retired mutation sweep; replaced by a later text |
| ADR-0008 | Amended 2026-11-08: vitest 5, here first | obsolete | no | a step that is done |
| ADR-0008 | Amended 2026-11-09: the order's record, carried with vitest 5 | [test-order-record-goes](todo.md#test-order-record-goes) | no | of 4 sentences: 2 reworded |
| ADR-0008 | Amended 2026-11-09: the order's record, carried with vitest 5 | obsolete | no | said by another text that stays; the measurement behind a decision; a step that is done |
| ADR-0008 | Amended 2026-11-12: a pull request runs four legs | [pull-request-legs](rules/tests-and-toolchain.md#pull-request-legs) | no | of 7 sentences: 6 reworded, 1 without the label of an amendment |
| ADR-0008 | Amended 2026-11-12: a pull request runs four legs | [all-green-is-required](rules/tests-and-toolchain.md#all-green-is-required) | yes | |
| ADR-0008 | Amended 2026-11-12: a pull request runs four legs | obsolete | no | the measurement behind a decision; said by another text that stays; a pointer to another passage |
| ADR-0008 | Amended 2026-11-12: the record shared between a sweep's workers | obsolete | no | said by another text that stays; a step that is done |
| ADR-0008 | Amended 2026-11-13: a pull request runs no macOS leg | [pull-request-legs](rules/tests-and-toolchain.md#pull-request-legs) | no | of 5 sentences: 3 reworded, 2 without the label of an amendment |
| ADR-0008 | Amended 2026-11-13: a pull request runs no macOS leg | obsolete | no | the measurement behind a decision; said by another text that stays; replaced by a later text |
| ADR-0007 | Decision | [quickest-test-file-first](rules/mutation-gate.md#quickest-test-file-first) | no | of 6 sentences: 5 reworded |
| ADR-0007 | Decision | [nothing-measured-under-as](rules/mutation-gate.md#nothing-measured-under-as) | no | of 4 sentences: 1 reworded, 1 without the label of an amendment |
| ADR-0007 | Decision | [load-failure-gets-a-test](rules/mutation-gate.md#load-failure-gets-a-test) | no | of 2 sentences: 2 reworded |
| ADR-0007 | Decision | [equivalent-written-out-first](rules/mutation-gate.md#equivalent-written-out-first) | no | of 4 sentences: 3 reworded, 1 without the label of an amendment |
| ADR-0007 | Decision | [loops-end-under-mutants](rules/mutation-gate.md#loops-end-under-mutants) | no | of 2 sentences: 2 reworded |
| ADR-0007 | Decision | [survivor-is-read](rules/mutation-gate.md#survivor-is-read) | no | of 2 sentences: 1 reworded |
| ADR-0007 | Decision | obsolete | no | the retired mutation sweep; a pointer to another passage; said by another text that stays; the measurement behind a decision |
| ADR-0010 | Context | [2026-12-06-the-diff-is-the-gate](records/2026-12-06-the-diff-is-the-gate.md) | no | of 5 sentences: 1 reworded |
| ADR-0010 | Context | obsolete | no | a pointer to another passage |
| ADR-0010 | The pull request's gate | [changed-lines-gated](rules/mutation-gate.md#changed-lines-gated) | no | of 8 sentences: 4 reworded |
| ADR-0010 | Two kinds of Timeout | [clock-timeout-never-caught](rules/mutation-gate.md#clock-timeout-never-caught) | no | of 15 sentences: 5 reworded |
| ADR-0010 | Equivalent mutants | [equivalent-has-its-comment](rules/mutation-gate.md#equivalent-has-its-comment) | no | of 14 sentences: 4 reworded |
| ADR-0010 | The plan, the shards and the report | [plan-holds-every-mutant](rules/mutation-gate.md#plan-holds-every-mutant) | yes | |
| ADR-0010 | The plan, the shards and the report | [report-counts-each-once](rules/mutation-gate.md#report-counts-each-once) | yes | |
| ADR-0010 | Full runs and the baseline | [full-run-weekly](rules/mutation-gate.md#full-run-weekly) | no | of 6 sentences: 4 reworded |
| ADR-0010 | A worker's crash in a full run | [worker-crash-allowlist](rules/mutation-gate.md#worker-crash-allowlist) | no | of 19 sentences: 2 reworded |
| ADR-0010 | A worker's crash in a full run | obsolete | no | a step that is done |
| ADR-0010 | The baseline file | [baseline-entries-by-kind](rules/mutation-gate.md#baseline-entries-by-kind) | no | of 12 sentences: 1 reworded |
| ADR-0010 | The baseline file | obsolete | no | how it was before the decision; a step that is done |
| ADR-0010 | Packaging | [one-copy-of-the-scripts](rules/mutation-gate.md#one-copy-of-the-scripts) | no | of 7 sentences: 2 reworded |
| ADR-0010 | Packaging | obsolete | no | a step that is done |
| ADR-0010 | Consequences | [2026-12-06-the-diff-is-the-gate](records/2026-12-06-the-diff-is-the-gate.md) | no | of 6 sentences: 1 reworded |
| ADR-0010 | Consequences | [full-run-weekly](rules/mutation-gate.md#full-run-weekly) | no | of 2 sentences: 1 reworded |
| ADR-0010 | Consequences | [one-copy-of-the-scripts](rules/mutation-gate.md#one-copy-of-the-scripts) | no | of 1 sentence: 1 reworded |
| ADR-0010 | 2026-12-06: the gate's first form | obsolete | no | how a fault was found |
| ADR-0010 | 2026-12-06: a worker's crash against the baseline, and baseline schemaVersion 2 | [2026-12-06-crash-held-by-the-baseline](records/2026-12-06-crash-held-by-the-baseline.md) | no | |
| ADR-0010 | 2026-12-06: a worker's crash against the baseline, and baseline schemaVersion 2 | [guard-crash-disables-reviewed](todo.md#guard-crash-disables-reviewed) | no | |
| ADR-0010 | 2026-12-06: a worker's crash against the baseline, and baseline schemaVersion 2 | [worker-crash-allowlist](rules/mutation-gate.md#worker-crash-allowlist) | no | of 1 sentence: 1 reworded |
| ADR-0010 | 2026-12-06: a worker's crash against the baseline, and baseline schemaVersion 2 | obsolete | no | a pointer to another passage; how a fault was found; said by another text that stays |
| ADR-0010 | 2026-12-06: spec-core on its own gate | [clock-timeout-never-caught](rules/mutation-gate.md#clock-timeout-never-caught) | no | of 2 sentences: 2 reworded |
| ADR-0010 | 2026-12-06: spec-core on its own gate | obsolete | no | a step that is done; the measurement behind a decision |
| ADR-0010 | 2026-12-12: a stop on time alone is rerun before it counts | [2026-12-12-time-stops-are-rerun](records/2026-12-12-time-stops-are-rerun.md) | no | of 5 sentences: 1 reworded |
| ADR-0010 | 2026-12-12: a stop on time alone is rerun before it counts | [stops-on-time-are-rerun](rules/mutation-gate.md#stops-on-time-are-rerun) | no | of 17 sentences: 5 reworded |
| ADR-0010 | 2026-12-12: a stop on time alone is rerun before it counts | [limits-by-dry-run-time](todo.md#limits-by-dry-run-time) | no | of 1 sentence: 1 reworded |
| ADR-0010 | 2026-12-12: a stop on time alone is rerun before it counts | obsolete | no | a step that is done; a pointer to another passage |
