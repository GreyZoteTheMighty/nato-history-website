# Fact-check: instructions for the checking session

This is the brief's fact-check (`NATO Expansion Explainer — Website Brief`, Editorial and sourcing
rules → Fact-check before launch). It must be run by a **fresh Claude session that did not write the
content**, so the writing isn't grading itself.

## What to check

`factcheck/claims.json` lists every factual claim on the site (237 at the time of writing): card text,
drawer text, "Why it was contested" viewpoints, key dates and milestones, map groups and notes,
country join dates and notes, wave dates, glossary definitions, the dates each hatched area starts,
and the rule that no recognised border in the map frame changed after 2019.

For each claim, set `status` to one of:

- `confirmed`: an allowed source supports the claim as written (date, number, name and wording).
- `wrong`: an allowed source contradicts it. Put the correct version in `note`.
- `unsupported`: no allowed source found, or the cited source does not say it.

Record what you relied on in `evidence`: `{ "sourceId": "...", "url": "...", "quote": "...", "locator": "..." }`.
Quotes must be under 25 words. A source that is not yet in `src/data/sources.json` goes in by URL.

## Allowed sources, in order of preference (brief)

1. NATO's own site: treaty text, summit declarations, topic pages, official speeches.
2. Official government records and transcripts, including Russian government transcripts where a
   card states the Russian position.
3. Declassified document collections in university archives, such as the National Security Archive.
4. Peer-reviewed research, university-press books, and peer-reviewed datasets.

Not allowed: news sites, opinion columns, blogs, Wikipedia, aggregators and explainer sites.

## Rules for contested claims

A viewpoint ("Russian officials said…", "NATO says…", "Historians disagree on…") is confirmed when a
source shows that party actually said or argued it, not when the claim itself is true. Disputed causes
must never be stated as fact anywhere on the site; flag any sentence that does.

## Things the writer already flagged

- West Germany's accession date: the site says 9 May 1955; NATO may give 6 May 1955.
- The list of Allied states on the 1945 map, and the Axis group, which includes the partners with armistices by 1945.
- The start date of each hatched area (`overlay-*` claims) and the Soviet-bloc shading dates.
- Every `TODO:` source id: find the allowed source, or mark the claim unsupported.

## What not to do

Do not edit the content files (`src/data/*.json`). Only fill in `status`, `evidence` and `note` in
`factcheck/claims.json`, and list any new sources you found, with full citations, in
`factcheck/new-sources.md`. The writing session then makes the corrections, and
`npm run factcheck:extract` resets any claim whose text changed so it is checked again.

## The gate

`LAUNCH=1 npm test` fails unless every claim is `confirmed` and its text has not changed since.
