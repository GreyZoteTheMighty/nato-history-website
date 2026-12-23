import type { LoadedMapState } from './mapData';
import { rotatePoint } from './camera';
import type { Box } from './projection';

type Shape = LoadedMapState['shapes'][number];

/** One label per labelled country, on its largest shape; plus the hovered shape. */
export function labelledShapes(state: LoadedMapState, ids: Set<string>, hoverKey: string | null) {
  const best = new Map<string, Shape>();
  const area = (b: Box) => (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]);
  for (const s of state.shapes) {
    if (!ids.has(s.props.id) || s.props.kind !== 'state') continue;
    const cur = best.get(s.props.id);
    if (!cur || area(s.bounds) > area(cur.bounds)) best.set(s.props.id, s);
  }
  const out = [...best.values()];
  const h = hoverKey ? state.shapes.find((s) => s.props.key === hoverKey) : undefined;
  if (h && !best.has(h.props.id)) out.push(h);
  return out;
}

/** Width of one character of label text, in em (Inter 600 with its halo). */
export const LABEL_CHAR_EM = 0.66;

/** Gap kept between a marker's name and the edge of the screen, in px. */
const EDGE_PX = 8;

/**
 * How far (screen px) to slide a marker's name sideways so it stays on screen: a host city
 * near the edge of a wide view, such as Washington, D.C. on the founding card on a phone.
 * The dot stays put; only its name moves.
 */
export function markerLabelShift(screenX: number, name: string, fontPx: number, screenWidth: number): number {
  const half = (name.length * LABEL_CHAR_EM * fontPx) / 2;
  if (screenX - half < EDGE_PX) return EDGE_PX - (screenX - half);
  if (screenX + half > screenWidth - EDGE_PX) return screenWidth - EDGE_PX - (screenX + half);
  return 0;
}

/**
 * Keeps labels from running into each other: the largest country is placed first; a label
 * that would overlap one already placed tries up to two lines down or up, then half its width
 * to either side. If none of those is free the label is left out: the country is still named
 * on the card and in the map's text label. Sizes are in map units: em is the font size at the
 * current zoom. Labels stay upright on screen, so on a map turned by `a` degrees they are placed
 * in view units: x, y are the label's centre in view units and at is the same point in map units.
 */
export function placeLabels(shapes: Shape[], nameOf: (id: string) => string, em: number, a = 0) {
  const area = (b: Box) => (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]);
  const placed: Box[] = [];
  const out: { s: Shape; x: number; y: number; at: [number, number] }[] = [];
  const pad = 0.15 * em;
  const hits = (b: Box) => placed.some((p) => b[0][0] < p[1][0] + pad && p[0][0] - pad < b[1][0] && b[0][1] < p[1][1] + pad && p[0][1] - pad < b[1][1]);
  for (const s of [...shapes].sort((a, b) => area(b.bounds) - area(a.bounds))) {
    const half = (nameOf(s.props.id).length * LABEL_CHAR_EM * em) / 2;
    const boxAt = (x: number, y: number): Box => [[x - half, y - 0.6 * em], [x + half, y + 0.6 * em]];
    const [x0, y0] = rotatePoint(s.labelAt, a);
    const line = 1.25 * em;
    const tries: [number, number][] = [
      [x0, y0], [x0, y0 + line], [x0, y0 - line], [x0, y0 + 2 * line], [x0, y0 - 2 * line],
      [x0 + half, y0], [x0 - half, y0], [x0 + half, y0 + line], [x0 - half, y0 - line],
    ];
    const spot = tries.find(([x, y]) => !hits(boxAt(x, y)));
    if (!spot) continue;
    placed.push(boxAt(spot[0], spot[1]));
    out.push({ s, x: spot[0], y: spot[1], at: rotatePoint(spot, -a) });
  }
  return out;
}
