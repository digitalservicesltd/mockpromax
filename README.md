# MockProMax

An offline DSSSB TGT Mathematics practice app for a single learner. The public checkout contains the exam engine, interface, tests and packaging tools. The private question bank travels in a single personal HTML file. No account, Firebase, remote analytics or network request is required.

## Run

Open the private MockProMax-V2.html file directly in a desktop browser. Alternatively, open index.html from this checkout and select the matching private file locally. The importer verifies the data block and reads JSON without executing the uploaded document. Browser storage can differ between these two locations. The older Reasoning and Numerical Ability pilots still have a loader under legacy/.

Use one tab and a consistent browser profile and file location. Save a backup from Data & backup before moving the file, clearing browser data or changing versions. A restore replaces the records in the current profile. Backups contain personal response history and do not contain questions. The private HTML contains questions and answers in readable form. Keep it off shared or published directories.

## V2 and existing records

The public importer recognises both releases. V2 uses a separate storage key and backup version because question positions have changed. Keep the original private V1 HTML in its original location for earlier attempts and unfinished tests. Restore a backup in the same release that exported it. If you use the importer, choose the corresponding private HTML each time.

## Paper analysis

- **Weightage** compares the observed mean over nine papers with practice sets by section and difficulty. Topic totals for each section across the complete collection follow the reference frequencies. A level or an individual paper can differ. The micro-topic grid shows the counts for each shift. All labels, skill levels and time targets are study estimates.
- **PYQ index** supports topic and ID searches, filters, CSV and JSON export. The complete source index contains references. Only the subset marked for practice has embedded questions. Two source items with ambiguity or unusual distractors are documented in the source notes and kept out of scoring.
- **Bank checks** distinguishes numeric checks, constraint enumeration, worked examples, rule checks and comparisons with supplied keys or practice lists. A matched source mark is evidence of the printed choice only. Factual pairs, language items and archived answers need further independent review. The table counts scored appearances, excluding the two extra pilots.
- V2 counts distinct items by stem, keyed text, passage and chart. In spelling and odd-group questions that depend on the choices, the unordered option set also contributes to identity. Values or examples can vary within a repeated template.

## Practice

- Part A, Part B and Full each have five normal, five +5% and five +10% mocks. The 200-question exam defaults to 120 minutes. Parts default to 60 minutes.
- Sectional has 15 independently assembled sets in each of 11 sections. To extract questions from a larger paper, choose its Start button and change Practice scope. Revision uses the latest eligible response per question or saved questions.
- The 5% and 10% labels specify the intended share of stretch items, not measured difficulty. Some stems, templates, vocabulary, passages and archive items recur.
- A marked selection counts for scoring. The deadline includes time away. Offline expiry is settled on return. Locking closes each section after confirmation and permits only the next section. Unlocked practice allows free movement.
- Trial mode discards the attempt on exit. Data tools can remove an attempt or selectively erase unfinished work, history, timing, answer changes, revision entries, bookmarks or seen records by mock or globally.
- The paper index uses nine supplied shifts. Classification and time targets are study estimates. A PYQ label denotes a sourced question. Some items are translated or re-typeset. The paper marks and imported practice keys are not independently certified final keys.

## Development

Run these commands from the repository root. The first two tests use synthetic data. The remaining steps require the matching private file. The extractor refuses to overwrite existing data.

```sh
node test-format.cjs
node test-desk.cjs
python3 unpack.py ../MockProMax-V2.html
python3 assemble.py private/desk.json
node test-desk.cjs dist/MockProMax.html
node test-quality.cjs dist/MockProMax.html
```

The quality test checks source and topic totals, item identity, rational-option uniqueness, language passage boundaries, CSV generation and the stretch allocation. The bank test checks all scored slots, structural constraints, answer indices, source associations, language separation, scoring at both extremes, section boundaries, time accounting, backup validation and selective deletion. It does not independently solve each question. A changed bank requires a digest update and a new data version or explicit record migration before release. Do not deploy private/ or dist/.
