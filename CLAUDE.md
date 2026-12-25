# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"History of NATO": a neutral, scroll-driven map explainer of NATO's founding and enlargement. Vite + React 18 + TypeScript, built to static files (`dist/`) for GitHub Pages. It is built from an external brief (`NATO Expansion Explainer — Website Brief`) and a Claude Design bundle; the brief's rules (neutral wording, recognised borders, text limits, allowed sources, WCAG 2.2 AA) are enforced by tests. `README.md` only describes the site for visitors; the build-progress list, launch gate status and design decisions are in its earlier version (`git show 9f72bbb:README.md`): read that before starting work.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server (`.claude/launch.json` has `alliance-lines-dev` on port 5173) |
| `npm run check` | Everything that fails the build: `data:check` + `typecheck` + `test` |
| `npm test` | Vitest (`tests/*.test.ts`, node environment) |
| `npx vitest run tests/noOverlap.test.ts` | One test file; add `-t "<name>"` for one test |
| `npm run build` | `check`, `vite build`, then `a11y` against `dist/` |
| `npm run a11y` | axe + target size + reflow + keyboard pass on the built site in headless Edge/Chrome (needs `dist/`). `node scripts/a11y-check.mjs --quick` = desktop only |
| `npm run screenshots` | Rebuilds the site and writes `docs/screens/*.png` |
| `npm run data:fetch` / `data:build` / `data:check` | Download raw datasets (SHA-256 pinned) → build `public/maps/*.topo.json` → map invariants |
| `npm run factcheck:extract` | Regenerate `factcheck/claims.json` from content |

Launch gate (PowerShell): `$env:LAUNCH='1'; npm test`. It fails on any unconfirmed fact-check claim and any `TODO:` source id or country `note` starting with `TODO`. The feedback form opens a prefilled GitHub issue (`NEW_ISSUE_URL` in `src/lib/pages.ts`).

Headless Edge via `scripts/a11y-check.mjs` / `scripts/screenshots.mjs` is the reliable way to verify rendering: the desktop app's browser pane is often hidden, so screenshots crop, `requestAnimationFrame` does not run and focus events do not fire there.

## Architecture

**Content is data.** All visible text lives in `src/data/*.json`: `cards.json` (the story, in order), `countries.json`, `waves.json`, `glossary.json`, `sources.json`, and `strings.json` (UI strings via `t(key, vars)` in `src/lib/strings.ts`, which throws on a missing placeholder). Types are in `src/lib/types.ts`; fields marked EXTENSION go beyond the brief's data model. Don't hard-code UI text in components.

**Pages.** Four HTML entry points (`index.html`, `text.html`, `glossary.html`, `bibliography.html`, wired in `vite.config.ts`) all load `src/main.tsx`, which picks the view from `<html data-page="...">`. Links between pages use the relative paths in `src/lib/pages.ts` (`base: './'` for GitHub Pages). The Text version, Glossary and Bibliography render from the same JSON as the story.

**Story page.** `StoryScroller` is the controller: scroll position → section (start screen, one screen per camera step of each card, waves map, feedback) → camera. The map (`MapStage`, SVG) is sticky behind real HTML cards. The pipeline per step:
- `lib/layout.ts`: card slot box and the remaining free area for a viewport (phones use a bottom sheet; the open `SideDrawer` shrinks the free area).
- `lib/focus.ts`: a card's `focus` ids (or `steps[i]`, where `hostCity` means the card's host city) → a box in map units.
- `lib/camera.ts`: fits that box into the free area with padding. Cameras have an angle: regional views on frame maps are turned north-up at the focus centre (`viewAngle` in `focus.ts`; wide transatlantic views and the world map are not), so focus boxes are in turned "view units" measured from shape hulls, and labels and markers are turned back to stay upright.
- `lib/mapStyle.ts` / `lib/wavesStyle.ts`: fills, labels and legends for story vs. waves mode; `lib/membership.ts` answers who was a member on a date (and names Germany "West Germany" 1949–1990).
- `lib/labels.ts`: which shape carries each country label (only the step's focus countries are labelled) and nudges colliding labels.
- `tests/noOverlap.test.ts` checks every card × step × six viewport sizes (and the drawer-open layout) so cards never cover their focus countries or labels. Changing a card's `focus`, `slot`, or layout numbers can break it. `scripts/page-overlap-check.js` runs the same check on the rendered dev page (paste it into the browser console).

**Map data pipeline.** `scripts/build-map.mjs` turns CShapes 2.0 + Natural Earth + Gleditsch–Ward (in `data-raw/`, gitignored) into one TopoJSON per map state in `public/maps/`, plus `manifest.json`. Every map state and every deviation from raw CShapes is declared in `scripts/map-config.json` (`mapStates`, `recognisedBorders`, `gapFill`, `overlays`, `gwToId`, and `dependencyOwners`, the legal ruler of each colony on the 1945 map, which shades colonies with their ruler's map group; `projectTopology` joins touching colonies of one ruler into a single `empire-<ruler>` shape, so they are never drawn or named as countries). A card's `mapState` must name a state in the manifest (content test). `src/lib/mapData.ts` fetches and projects a state at runtime (`projectTopology` is pure and is also used by the tests); projected shapes are cached by CShapes key. Projection is Lambert azimuthal equal-area centred at 40°W 47°N (`lib/projection.ts`). Settled decisions, don't reopen them: Crimea stays Ukrainian after 2014-03-18 (`data:check` fails otherwise); Greenland, Faroes, Svalbard, Jan Mayen and Franz Josef Land come from Natural Earth.

**Design tokens.** `src/styles/tokens.json` is the source for colours, wave colours, fonts, spacing, motion and layout numbers. `lib/tokens.ts` writes them to `:root` as CSS custom properties; `tests/contrast.test.ts` checks token contrast. Reduced motion turns all animation into cuts (`useReducedMotion`).

## Content and sourcing rules

- Tests (`tests/content.test.ts`) fail on unknown `sourceIds`/`countryIds`/`mapState`, bad ISO dates, and text over limits (summary word limits by card kind; title 8 words, body 200, contested 120, ≤5 key dates). They also pin the data: exactly 11 waves, 32 members, and each country's `joined` must equal its wave's `date`, so a corrected join date changes `countries.json` and `waves.json` together (and any card text quoting it).
- A source id written `TODO:<what is missing>` marks an unsourced claim: allowed in development, fails the launch gate.
- Disputed causes are never stated as fact; they go in a card's `contested` viewpoints, attributed to a party.
- Fact-check workflow (`factcheck/README.md`): a *fresh* session that did not write the content sets `status`/`evidence`/`note` in `factcheck/claims.json` and lists new sources in `factcheck/new-sources.md`; it must not edit `src/data/*.json`. The writing session then applies corrections. After any content change run `npm run factcheck:extract`: claims whose text changed reset to unchecked, and `tests/factcheck.test.ts` fails if the ledger is out of date with the content.
