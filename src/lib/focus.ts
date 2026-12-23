import { rotatePoint, rotatedBounds, unionBoxes } from './camera';
import type { LoadedMapState } from './mapData';
import type { Box } from './projection';
import type { Card } from './types';

/** In a step list, this token stands for the card's hostCity. */
export const HOST_CITY = 'hostCity';

/** Smallest focus box side, in map units (frame: about 13 km each, so 220 is about 3,000 km), so a single country is shown within its region. */
const MIN_SIDE = { frame: 220, world: 60 } as const;
/** Half-size of the box kept clear around a host city marker and its label, in map units. */
const CITY_RADIUS = { frame: 20, world: 6 } as const;

export interface FocusPart {
  /** Country id, overlay (area) id, or 'hostCity'. */
  id: string;
  /** Box of one shape that must stay uncovered, in view units (map units turned by the view angle). */
  box: Box;
}

export function focusTokens(card: Card, step: number): string[] {
  if (card.steps) {
    const s = card.steps[step];
    if (!s) throw new Error(`Card ${card.id} has no camera step ${step}.`);
    return s;
  }
  return card.focus;
}

export function stepCount(card: Card): number {
  return card.steps ? card.steps.length : 1;
}

/**
 * Every shape the card must not cover at this camera step.
 * A country contributes its state shapes (main national territory); if it has none on
 * this map (a dependency, such as Algeria before 1962) its own shapes are used.
 * Fails fast on an id that is not on the map. Boxes are in view units for the angle `a`.
 */
export function focusParts(state: LoadedMapState, card: Card, step: number, a = 0): FocusPart[] {
  const parts: FocusPart[] = [];
  for (const id of focusTokens(card, step)) {
    if (id === HOST_CITY) {
      if (!card.hostCity) throw new Error(`Card ${card.id} uses '${HOST_CITY}' in its focus but has no hostCity.`);
      const at = state.project([card.hostCity.lon, card.hostCity.lat]);
      if (!at) throw new Error(`Host city of ${card.id} is outside the ${state.id} map.`);
      const p = rotatePoint(at, a);
      const r = CITY_RADIUS[state.set];
      parts.push({ id, box: [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]] });
      continue;
    }
    const overlay = state.overlays.find((o) => o.props.id === id);
    if (overlay) {
      parts.push({ id, box: rotatedBounds(overlay.hull, a) });
      continue;
    }
    const all = state.shapes.filter((s) => s.props.id === id);
    if (!all.length) throw new Error(`Focus '${id}' of card ${card.id} is not on map state ${state.id}.`);
    const main = all.filter((s) => s.props.kind === 'state');
    for (const s of main.length ? main : all) parts.push({ id, box: rotatedBounds(s.hull, a) });
  }
  if (!parts.length) throw new Error(`Card ${card.id} step ${step} has an empty focus.`);
  return parts;
}

/** Focus width in map units (about 6,500 km) above which a frame view spans the Atlantic. */
const ATLANTIC_WIDE = 500;

/**
 * How far to turn the map for this card and step: north straight up at the centre of the
 * focus. Countries in Europe sit far from the frame projection's centre over the North
 * Atlantic, where its north is tilted, so regional views are turned. Views that span the
 * Atlantic keep the projection's own north, up over the mid-Atlantic; the world map is never turned.
 */
export function viewAngle(state: LoadedMapState, card: Card, step: number): number {
  if (state.set !== 'frame') return 0;
  const b = unionBoxes(focusParts(state, card, step).map((p) => p.box))!;
  if (b[1][0] - b[0][0] > ATLANTIC_WIDE) return 0;
  const a = state.northAngle([(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]);
  return Math.round(a * 10) / 10;
}

/** The camera's angle and the box it fits (view units). */
export function focusView(state: LoadedMapState, card: Card, step: number): { a: number; box: Box } {
  const a = viewAngle(state, card, step);
  return { a, box: focusBox(state, card, step, a) };
}

/** The box the camera fits: the union of the focus parts, grown to a minimum size around its centre. */
export function focusBox(state: LoadedMapState, card: Card, step: number, a = 0): Box {
  const b = unionBoxes(focusParts(state, card, step, a).map((p) => p.box))!;
  const min = MIN_SIDE[state.set];
  const cx = (b[0][0] + b[1][0]) / 2;
  const cy = (b[0][1] + b[1][1]) / 2;
  const w = Math.max(min, b[1][0] - b[0][0]);
  const h = Math.max(min, b[1][1] - b[0][1]);
  return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy + h / 2]];
}

/** Countries whose names are drawn at this step: the card's countries that are in the step's focus. */
export function labelIdsFor(card: Card, step: number): string[] {
  const f = new Set(focusTokens(card, step));
  return card.countryIds.filter((id) => f.has(id));
}
