# Alliance Lines

A neutral, scroll-driven map explainer of NATO's founding and enlargement, built from
`NATO Expansion Explainer — Website Brief` (content, data, rules and behaviour) and the Claude
Design handoff bundle (visual style). Vite, React and TypeScript; static files for GitHub Pages.

**Live site:** https://greyzotethemighty.github.io/nato-history-website/

The site is public, but its fact-check is not finished: some claims still lack a source or a
re-check, and the feedback form is not connected yet (see [Before launch](#before-launch)).

## Run it locally

Needs Node.js 24 (the version the deploy uses). The built map files are in the repository, so
`data:fetch` and `data:build` are only needed to rebuild them.

```
npm ci
npm run dev
```

## Publishing

Every push to `main` runs `.github/workflows/deploy.yml`: `npm run build` (all checks, the build and
the accessibility pass), then a deploy to GitHub Pages. A failed check leaves the live site as it was.
To connect the feedback form, set the repository variable `VITE_FEEDBACK_ENDPOINT` (Settings →
Secrets and variables → Actions → Variables) and run the workflow again. The launch gate
(`LAUNCH=1 npm test`) is not part of the deploy; see [Before launch](#before-launch) for what is open.

## Commands

| Command | What it does |
| --- | --- |
| `npm run data:fetch` | Downloads the raw datasets into `data-raw/` and checks each file's pinned SHA-256 |
| `npm run data:build` | Builds one TopoJSON per map state into `public/maps/` |
| `npm run data:check` | Map tests: Crimea, Kosovo, Cyprus, members per map state, ring winding |
| `npm run dev` | Dev server |
| `npm test` | Content checks (ids, sources, text limits) and the no-overlap test |
| `npm run check` | `data:check`, typecheck and `npm test`: every check that fails the build |
| `npm run build` | `npm run check`, the production build in `dist/`, then `npm run a11y` |
| `npm run a11y` | Accessibility checks on the built site in the installed Edge or Chrome: axe (WCAG 2.x A/AA) on every page and story state at desktop and phone sizes, 24 px targets, reflow at 320 px, a full keyboard Tab pass (no focused item hidden), Page Down, drawer focus |
| `npm run screenshots` | Screenshots of the twelve design screens into `docs/screens/` |
| `npm run factcheck:extract` | Rebuilds the fact-check ledger `factcheck/claims.json` from the content |
| `LAUNCH=1 npm test` | Also fails on any `TODO:` source id or TODO note (the launch gate) |

## Build progress

Following the brief's build order (Part 2 → Build order).

- [x] **Step 1:** map data script and `MapStage` drawing one map state
- [x] Step 2: camera fitting a focus into the free area, animating between two cards
- [x] **Step 3:** `StoryScroller`, `StoryCard` and the no-overlap test, with three real cards
  (West Germany 1955, Warsaw Pact 1955, Madrid Summit 1997)
- [x] Step 4: start screen, Cold War intro (1945 Allies and Axis; Soviet bloc, Iron Curtain line
  and Berlin; treaty talks) and How NATO works (Article 5, Article 10)
- [x] **Step 5:** all 29 timeline cards, Countries seeking to join (Ukraine, Georgia, Bosnia and
  Herzegovina) and the closing summary: 38 cards in all (37 since the Algeria 1962 card was
  removed on 17 December 2026)
- [x] Review fixes, 17 December 2026: colonies shaded with their rulers on the 1945 map; the
  Western Allies shaded in 1948; the founding card framed on the North Atlantic (no Washington
  close-up); Article 5 beside the map; regional views turned north-up; the Algeria card removed;
  the France 1966 card explains de Gaulle's stated reasons (summary, More text, key dates)
- [x] **Step 6:** side drawer (a card's More content and every country's card), country buttons
  on cards, clickable map countries and areas, and the timeline bar
- [x] **Step 7:** waves map, feedback box, and the Text version, Glossary and Bibliography pages
- [x] **Step 8 (automated parts):** accessibility checks in the build (`npm run a11y`, token
  contrast test), side-by-side check against the design (`docs/design-comparison.md`), and the
  fact-check ledger and launch gate (`factcheck/`)
- [x] Step 8: the fact-check itself, run 28–29 November 2026 by a fresh session
  (`factcheck/README.md`; results in `factcheck/new-sources.md`)
- [x] West Germany's accession date corrected to 6 May 1955 (the 7 wrong claims), 1 December 2026
- [ ] Step 8 (still to do): re-check the 7 corrected claims; source or reword the 28 unsupported (see
  [Before launch](#before-launch)); manual screen-reader passes with VoiceOver (macOS and iOS)
  and NVDA (Windows)

## Cards and the camera

- `src/lib/layout.ts` decides each card's slot box and the free area for a screen size
  (design tokens: side cards 32% wide, 340–440 px; top/bottom 260 px; phones a bottom sheet).
  `StoryCard` is confined to the slot box and scrolls inside rather than grow.
- `src/lib/focus.ts` turns a card's focus ids into map shapes; the camera fits their box
  (at least about 3,000 km across) into the free area with 40 px padding (16 on phones).
- North up: the frame projection is centred over the mid-Atlantic, so Europe is tilted in it.
  Regional views on frame maps are turned so north points straight up at the centre of the focus
  (`viewAngle` in `focus.ts`; Europe turns 20–58°). Views wider than about 6,500 km (the
  founding, Article 5, joining and summary cards, and the waves map) keep the projection's own
  north, up over the mid-Atlantic. The world map is never turned. Focus boxes are measured in the
  turned view from each shape's convex hull, so the no-overlap test stays exact. Labels, markers
  and hatching are turned back so they stay upright; the camera turns about the focus centre, and
  a label that appears during a move fades in once the move ends. A marker's name slides sideways
  to stay on screen.
- `tests/noOverlap.test.ts` checks every card and camera step at 360×800, 768×1024,
  1280×800, 1440×900, 1920×1080 and 2560×1080, including country and host-city labels.
  `scripts/page-overlap-check.js` runs the same check on the rendered page (paste into the console).
- Only the countries in a step's focus are labelled; labels that would collide are nudged a line.
- Motion: camera 750 ms; a country whose colour changes fills with a 400 ms wipe; shapes new to a
  map state fade in. While a card's map state loads, the previous map is dimmed. Reduced motion
  turns all of it into cuts. Projected shapes are cached by CShapes key, so later states load fast.
- Data-model extensions (the brief's model has no field for these):
  - `Country.sovietBloc` (from, to): the muted second shade, labelled Soviet bloc before
    14 May 1955 and Warsaw Pact after.
  - `Card.heading`: the large label on cards without a single year ("1945–48", "Article 5").
  - `Card.context`: the brief's one extra line when a Cold War crisis is the context for joining.
  - `Card.map`: coloured country groups, a dashed border line, markers and a map note, used by
    the intro maps and by the Bucharest card (Ukraine and Georgia promised membership).
  - In `steps`, the id `hostCity` stands for the card's host city.
- The Iron Curtain line is not drawn by hand: it is every 1948 CShapes border shared by a shaded
  Soviet-bloc state and a western neighbour (`Card.map.line`).

## Drawer and timeline

- `SideDrawer` is a dialog: focus moves to its Close button, Tab stays inside, Escape or Close
  shuts it and focus returns to what opened it. On desktop it slides in from the right (42% of
  the width, up to 480 px) and the camera re-fits the focus into the space left; a side card is
  hidden when it would leave the map under 360 px, and a top or bottom card under the drawer is
  hidden. On phones it is a full-screen sheet. The no-overlap test covers the drawer-open layout.
- Country cards show the join date and wave (brief: histories wait for the fact-check), the
  country's note and its sources. Notes cover Greenland and the Faroes, Kosovo, Cyprus and each
  hatched area. Sources link to their Bibliography entries.
- `TimelineBar`: 1945–2027 on a true scale, a dot per wave, event, structure and summit card;
  dots closer than 26 px share one 24 px button whose popover lists every card in the cluster.

## Waves map, feedback and pages

- Waves map (after the closing summary): every member in its wave's colour; legend rows
  highlight a wave on hover, focus or tap and dim the rest; zoom and move buttons (nothing needs
  dragging); a full member list. Timeline mode: "Show members in a chosen year" makes a timeline
  dot redraw the map for that card's date and borders; "Jump back into the story" jumps.
- Feedback box: one message field (no email address is asked for), visible labels, clear errors,
  a honeypot hidden from screen readers and the tab order, a 3-second minimum, a 1,000-character limit. It posts to `VITE_FEEDBACK_ENDPOINT` with
  credentials omitted (no cookies). TODO(open question): choose the form service and set the
  endpoint (see `.env.example`); until then the form says it is not connected, and
  `LAUNCH=1 npm test` fails.
- Separate pages (`text.html`, `glossary.html`, `bibliography.html`), built from the same data.
  The Text version holds the whole story, the seeking chapter, the waves map as a table and all 32
  member cards. Every source in a drawer or on a page links to its Bibliography entry. The
  Bibliography credits CShapes 2.0 (CC BY-NC-SA 4.0), Natural Earth, the Gleditsch and Ward list
  and the fonts, and in development builds lists the sources still to add.
- "Skip to text version" is the first focusable item on the story page; the footer reads
  "By Huikjred · Covers events up to" the launch date (`site.coversUpTo` in `strings.json`).

## Before launch

`LAUNCH=1 npm test` is the launch gate. It fails until:
- every claim in `factcheck/claims.json` is confirmed (237 claims; checked 28–29 November 2026:
  202 confirmed, 7 wrong, 28 unsupported. The 7 wrong ones are now corrected and await a
  re-check. After the 17 December 2026 review fixes the ledger has 241 claims: 196 confirmed,
  17 unchecked (the 7, plus the new and changed 1945, 1948 and France 1966 text), 28 unsupported),
- no `TODO:` source ids remain (70 references to 48 distinct missing sources across cards,
  countries and the glossary),
- `VITE_FEEDBACK_ENDPOINT` is set (form service still to choose).

Fact-check follow-up (details and suggested wording in `factcheck/new-sources.md`):
- **Done (1 December 2026):** all 7 wrong claims were one error, now fixed. West Germany joined
  NATO on **6 May 1955**, not 9 May (`countries.json` `deu.joined`, wave `w1955`, the 1955 wave
  card's summary, body and key date, and the Warsaw Pact card's "five days" is now "eight days").
  These 7 claims need a fresh-session re-check.
- **Done (1 December 2026):** following the fact-checker's suggestion, the Warsaw Pact card's body
  now says Soviet troops acted in Hungary in 1956 and Soviet-led Warsaw Pact forces in
  Czechoslovakia in 1968 (`warsaw-pact:body`, one of the 7 claims awaiting re-check).
- **28 unsupported claims** need an allowed source or new wording. Among them: the 1945 Allies
  group (Argentina, and the group label); the Donetsk, Luhansk and Abkhazia hatch start dates; the
  Soviet-bloc start dates for Poland, Czechoslovakia and Albania; the Soviet Union's end date
  (the State Department gives 25 December 1991); and the post-2019 border rule (`map-post2019`).

After editing content, run `npm run factcheck:extract`: changed claims reset to unchecked and need
another fresh-session check.

Also still open: the launch date (`site.coversUpTo`), the final site name, the post-2019 border
confirmation (`post2019.confirmed` in `scripts/map-config.json`), and the manual VoiceOver and
NVDA passes.

## Content status

- Card text comes from the Claude Design prototype's drafts, mapped to the brief's data model.
  Contested blocks were added for every row of the brief's dispute table.
- 43 source references across the cards are `TODO:` markers (37 distinct sources still to find,
  such as the Warsaw Treaty text, the summit declarations and Kremlin transcripts).
  `LAUNCH=1 npm test` fails until they are replaced with real entries in `sources.json`.
- Seeking-to-join and summary cards are dated 2026-11-27 as a stand-in for the launch date.
  TODO(launch date): set it there and in `site.coversUpTo` when launch is fixed.
- Glossary definitions come from the design prototype's drafts; 7 of 12 cite a source still to add.
- Country notes cite 20 `TODO:` references (9 distinct sources).
- The fact-check's verdicts on the writer's flagged items (West Germany's date, the 1945 Allies,
  the hatch and Soviet-bloc dates) are listed under [Before launch](#before-launch).

## Map data

Inputs (pinned in `scripts/data-sources.json`):

- **CShapes 2.0** (Schvitz et al. 2022), CC BY-NC-SA 4.0: all state borders by date.
- **Natural Earth 1:50m breakaway and disputed areas**, public domain: hatched overlays only.
- **Natural Earth 1:50m Admin 0 countries**, public domain: only the territories CShapes does not map.
- **Gleditsch and Ward independent states list, v7.0**: tells states from dependencies on a date.

Every departure from the raw CShapes snapshot is listed with its reason in `scripts/map-config.json`:

1. **Recognised borders.** CShapes codes de facto control and moves Crimea to Russia on
   2014-03-18. The brief requires internationally recognised borders, so later snapshots keep
   CShapes' own 2014-03-17 shapes for Russia and Ukraine. `data:check` fails if Crimea is ever
   drawn as Russian.
2. **Gap fill.** CShapes has no Greenland, Faroe Islands, Svalbard, Jan Mayen or Franz Josef Land.
   These come from Natural Earth (site owner's choice, 2026-11-27). Greenland and the Faroes are grey
   dependencies; Svalbard and Jan Mayen are drawn as part of Norway.
3. **Alaska** is a separate CShapes unit until 1959 and is coloured as part of the United States.
4. **After 2019** the 2019-12-31 snapshot is used. TODO(fact-check): confirm that no recognised
   border in the frame changed since then; until `post2019.confirmed` is true the build warns.
5. **Rulers of dependencies** (`dependencyOwners`, 1945 map only): each colony, protectorate or
   mandate gets an `owner` property, its legal ruler on the map date, so the 1945 map shades it with
   its ruler's side. A dependency is never coloured as a NATO member. The build fails if a
   dependency on a listed map state has no ruler and is not in `none` (Bhutan).
   TODO(fact-check): confirm the rulers.

The frame uses a Lambert azimuthal equal-area projection centred at 40°W, 47°N
(`src/lib/projection.ts`). Map files in `public/maps/` are derived from CShapes and shared under
CC BY-NC-SA 4.0 (`public/maps/LICENSE.txt`).

Every date and claim must be confirmed by a fresh-session fact-check before launch; any claim
changed after its check is checked again.
