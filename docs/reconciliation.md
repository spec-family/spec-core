# Where the numbered decisions went

A title names a section of the old document, since most of them were divided.
A row is one section and one place its text went to. The old documents are in
`docs/adr/`, and their text is the one at commit `548d8df`.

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
