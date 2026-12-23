// No-overlap test (brief, Part 2 → Checks that fail the build): at each listed screen
// size, for every card and camera step, the card's box must not intersect any focus
// shape on screen. Also checks the names drawn on focus countries.
//
// The card's box is its slot box: StoryCard is sized and placed from the same
// storyLayout() call and cannot grow past it (it scrolls inside instead).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Topology } from 'topojson-specification';
import cards from '../src/data/cards.json';
import { fitCamera, pointToScreen, viewToScreen } from '../src/lib/camera';
import { focusBox, focusParts, focusView, labelIdsFor, stepCount } from '../src/lib/focus';
import { boxesIntersect, storyLayout } from '../src/lib/layout';
import { projectTopology, type LoadedMapState } from '../src/lib/mapData';
import { LABEL_CHAR_EM, labelledShapes, markerLabelShift, placeLabels } from '../src/lib/labels';
import { nameOf } from '../src/lib/membership';
import type { Box } from '../src/lib/projection';
import type { Card } from '../src/lib/types';
import { WAVES_FOCUS } from '../src/lib/wavesStyle';

export const SIZES: [number, number][] = [
  [360, 800],
  [768, 1024],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
];

const states = new Map<string, LoadedMapState>();
function state(id: string): LoadedMapState {
  let s = states.get(id);
  if (!s) {
    const topo = JSON.parse(readFileSync(join(__dirname, '..', 'public', 'maps', `${id}.topo.json`), 'utf8')) as Topology;
    s = projectTopology(id, topo);
    states.set(id, s);
  }
  return s;
}

/** Screen box of a label, with the same character width placeLabels assumes; 1.2 em tall. */
function labelBox(at: [number, number], text: string, fontPx: number): Box {
  const w = text.length * fontPx * LABEL_CHAR_EM;
  const h = fontPx * 1.2;
  return [[at[0] - w / 2, at[1] - h / 2], [at[0] + w / 2, at[1] + h / 2]];
}

describe('no card covers its focus', () => {
  // The story's cards, plus the waves map's default view (its panel sits in the left slot).
  for (const card of [...(cards as Card[]), WAVES_FOCUS as Card]) {
    for (let step = 0; step < stepCount(card); step++) {
      for (const [w, h] of SIZES) for (const drawer of [false, true]) {
        it(`${card.id} step ${step} at ${w}×${h}${drawer ? ' with the drawer open' : ''}`, () => {
          const st = state(card.mapState);
          const lay = storyLayout(w, h, card.slot, true, drawer);
          // On phones the drawer is a full-screen sheet over the map: nothing to check.
          if (drawer && lay.phone) return;
          // Everything that sits on the map: the card (unless hidden) and the drawer.
          const covers = [...(lay.cardHidden ? [] : [lay.slotBox]), ...(lay.drawerBox ? [lay.drawerBox] : [])];
          const under = (b: Box) => covers.some((c) => boxesIntersect(b, c));
          // The waves map is never turned (its zoom and move buttons work in map units).
          const view = card.id === WAVES_FOCUS.id ? { a: 0, box: focusBox(st, card, step) } : focusView(st, card, step);
          const cam = fitCamera(view.box, lay.free, lay.padding, view.a);
          const fontPx = lay.phone ? 12 : 14;
          const hits: string[] = [];
          for (const part of focusParts(st, card, step, cam.a)) {
            const sb = viewToScreen(cam, part.box);
            if (under(sb)) hits.push(`shape ${part.id} ${fmt(sb)}`);
            if (sb[0][1] < lay.header - 0.5 || sb[1][1] > h - lay.timeline + 0.5 || sb[0][0] < -0.5 || sb[1][0] > w + 0.5)
              hits.push(`shape ${part.id} is off screen ${fmt(sb)}`);
          }
          // Country labels, chosen and placed exactly as on the site.
          const labelIds = new Set(labelIdsFor(card, step));
          const em = fontPx / cam.k;
          for (const { s, x, y } of placeLabels(labelledShapes(st, labelIds, null), (id) => nameOf(id, card.date), em, cam.a)) {
            const at: [number, number] = [x * cam.k + cam.tx, y * cam.k + cam.ty];
            const lb = labelBox(at, nameOf(s.props.id, card.date), fontPx);
            if (under(lb)) hits.push(`label of ${s.props.id} ${fmt(lb)}`);
          }
          for (const m of card.map?.markers ?? []) {
            const p = pointToScreen(cam, st.project([m.lon, m.lat])!);
            const lb = labelBox([p[0] + markerLabelShift(p[0], m.name, fontPx, w), p[1] - 10], m.name, fontPx);
            if (under(lb)) hits.push(`marker label ${m.name} ${fmt(lb)}`);
          }
          if (card.hostCity && step === 0) {
            const p = pointToScreen(cam, st.project([card.hostCity.lon, card.hostCity.lat])!);
            const lb = labelBox([p[0] + markerLabelShift(p[0], card.hostCity.name, fontPx, w), p[1] - 10], card.hostCity.name, fontPx);
            if (under(lb)) hits.push(`host city label ${fmt(lb)}`);
          }
          expect(hits, `card box ${fmt(lay.slotBox)} covers:\n` + hits.join('\n')).toEqual([]);
        });
      }
    }
  }
});

const fmt = (b: Box) => `[${b.flat().map((v) => Math.round(v)).join(',')}]`;
