# MockProMax

DSSSB TGT Mathematics practice. The current offline pilot provides timed Reasoning and Numerical Ability tests with per-question review, local history, an answer comparison and a paper inventory.

## Run locally

Open `index.html` in a current browser and choose either private file, `Last-Nail-Reasoning.html` or `MockProMax-Numerical.html`. The app reads its JSON data block locally and checks it against the expected pilot digest. It does not execute the imported file or send its contents over the network. Each test contains 20 questions. Reopen the same private file on reload. Attempts are kept separately by subject. Opening a standalone file directly can use a different storage origin. If the browser restricts local file access, serve the source directory on localhost with only the public source files present.

The public source includes no question bank. Keep PDFs, generated HTML, personal attempts and private data outside any published directory. Git ignore rules do not prevent a web server from serving files. The current build has no account login or cloud sync. Use one tab and one browser profile per test. The timer keeps running while away.

## Test

Run the format and loader tests with Node.js 20 or newer.

```sh
node test-format.cjs
node test-loader.cjs
```

For a portable private build, use Python 3.10+ and a trusted local copy of the original pilot outside this checkout. The extraction step creates `private/bank.json` or `private/maths.json` and refuses to replace an existing file. Never publish the dist folder.

```sh
node test-loader.cjs ../Last-Nail-Reasoning.html
python3 extract.py ../Last-Nail-Reasoning.html
python3 build.py private/bank.json
node test.cjs

node test-loader.cjs ../MockProMax-Numerical.html
python3 extract.py ../MockProMax-Numerical.html
python3 build.py private/maths.json
node test.cjs dist/MockProMax-Numerical.html
```

The pilot tests use a simulated clock and document. They cover scoring, deadline, answer changes, marking, resume and review. Visual and cross-device testing are pending.

## Planned exams

The format module supports individual sections, Part A, Part B and 120-minute full papers. It checks section boundaries, review counts, lock confirmation and transitions. Reasoning and Numerical Ability are available as separate tests. Numerical Ability uses the rounded mean question count per topic across nine shifts. Four questions were translated into English. The production chart was redrawn from the PDF values.

| Part | Section order | Questions |
| --- | --- | --- |
| A | Reasoning, General Awareness, Numerical Ability, English, Hindi | 20 each |
| B | Discipline 1 to 4, Discipline 5, Teaching Methodology | 20, 20, 20, 20, 10, 10 |

Next steps include topic and solution checks, multi-section screens, and owner-only server access for private content and attempt sync. The initial target is five sets each at baseline and two gradually harder levels.
