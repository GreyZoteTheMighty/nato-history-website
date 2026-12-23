# Side-by-side check against the Claude Design handoff

Build step 8 of the brief. The bundle (`NATO Expansion Explainer.html`) decides how the site looks;
the brief decides content and behaviour. Screenshots of the built site are in `docs/screens/`,
taken with headless Microsoft Edge at 1440×900 (desktop) and 390×844 (phone) by
`npm run screenshots`. The prototype's own map could not be rendered for comparison: it loaded its
map from a server file that is not in the bundle, so the comparison is against the prototype's markup,
design-token artboard and copy.

## Matches the design

- **Tokens:** every colour, the 11 wave colours, type scale (Archivo 900/800, Inter 400–700),
  8 px spacing, layout numbers (header 48, timeline 56/48, side card 32% at 340–440 px, top/bottom
  reserve 260 px, phone sheet 48% up to 420 px, drawer 42% up to 480 px, camera padding 40/16) and
  motion (camera 750 ms on `cubic-bezier(0.33, 0, 0.15, 1)`, fill 400 ms, drawer 280 ms) come from
  the design's token artboard (`src/styles/tokens.json`).
- **Card:** surface card, 16 px radius, large accent year, title, summary, map key, country chips,
  More button: the prototype's card markup.
- **Structure:** sticky map behind one section per card, soft snap, slots, drawer, timeline bar
  with clustered dots, waves map card with legend rows and the year/story toggle, feedback card.

## Screen by screen

| # | Design screen | Built (`docs/screens/`) | Differences and why |
| --- | --- | --- | --- |
| 1 | Start screen with Start button | `01-start-*` | None. |
| 2 | Cold War intro: 1945 Allies and Axis; blocs, Iron Curtain, Berlin | `02a-*`, `02b-*` | The prototype coloured British, French and Danish colonies as Allied and counted Denmark as Allied. The brief says "each state coloured by its side", so dependencies stay grey and occupied Denmark is not shaded. The Iron Curtain line is computed from the 1948 CShapes borders, not a hand-drawn line. |
| 3 | Founding: the 12 founders across the North Atlantic, Washington marked | `03-*` | Since 17 December 2026 one view, centred on the North Atlantic (the Washington close-up was dropped at the site owner's request). Labels that would collide in the Benelux cluster are left out (Luxembourg at 1440×900); every founder is still on the card. |
| 4 | How NATO works | `04a-*`, `04b-*` | None. |
| 5 | West Germany 1955 beside its country | `05-*` | The date line reads "9 May" under the large "1955" rather than repeating the year. |
| 6 | 2004 wave; Madrid 1997 summit's two steps | `06a-*` to `06c-*` | The host step frames the host city only: Spain's shape includes the Canary Islands, which pulled the camera over Africa. |
| 7 | Drawer from More and from a country | `07a-*`, `07b-*` | Sources in the drawer link to their Bibliography entries. |
| 8 | Countries seeking to join | `08-*` | None. |
| 9 | Closing summary | `09-*` | None. |
| 10 | Waves map: wave colours, legend highlight, country card | `10a-*`, `10b-*` | Added zoom and move buttons (brief: visitors explore freely, and nothing needs dragging). On an equal-area map North America dwarfs Europe, where most waves are; the zoom buttons are the remedy. |
| 11 | Feedback, unsent and sent | `11a-*`, `11b-*` | The form now opens a prefilled GitHub issue, so the second state says GitHub opened in a new tab. |
| 12 | Glossary, Bibliography, Text version | `12-*` | None. |

## Deliberate departures from the design, across the site

1. **Map geometry from CShapes 2.0.** The prototype drew Natural Earth shapes and used CShapes only to
   decide ownership. The brief requires CShapes borders by date, so shapes come from CShapes, with
   Natural Earth only for territories CShapes lacks (Greenland, the Faroes, Svalbard, Jan Mayen,
   Franz Josef Land) and for the hatched areas.
2. **Coastline.** Grey land against the dark ocean is 1.9:1; the brief asks map shapes to reach 3:1
   against their surroundings. A thin coastline in the control-border grey (4.19:1) supplies that
   edge without changing any colour in the design.
3. **Phone card.** To fit the essentials in the 48% sheet, the year (36 px, design 44 px) and date
   share one row, the host city joins the date line, blocks sit 8 px apart, chips are 28 px tall,
   and the country list comes before the map key. Cards that still overflow scroll inside, with a
   shadow at the bottom edge.
4. **Map key wording.** Shorter labels that still name each pattern ("Invited (hatched)" for
   "Hatched amber: invited"), and the key lists only patterns on screen.
5. **Labels.** Only the countries in the current camera step's focus are named; colliding labels are
   moved a line or half a width, or left out.
6. **Phone header.** Below 420 px the site name gives way to the three links, which otherwise wrap
   out of the 48 px header.
7. **Motion.** Countries fill with a 400 ms left-to-right wipe (the brief's wording) instead of the
   prototype's colour fade; shapes new to a map state fade in.
8. **Projection centre.** 40°W, 47°N, chosen for the widest frame on landscape screens.
