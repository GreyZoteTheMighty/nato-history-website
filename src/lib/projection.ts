import { geoAzimuthalEqualArea, geoEqualEarth, geoPath, type GeoProjection } from 'd3-geo';
import type { MultiPoint } from 'geojson';

export type MapSet = 'world' | 'frame';

/**
 * Map units: every map state is projected once into a fixed reference space
 * (REF_WIDTH wide). The camera then scales and translates that space to fit a
 * focus into the free part of the screen, so paths never need re-projecting.
 */
export const REF_WIDTH = 1000;

/**
 * The North America and Europe frame used from the founding card onward:
 * all of the US and Canada including Alaska in the west, about 60°E in the east
 * (European Russia, Ukraine, the Caucasus and Turkey), the Arctic islands in the
 * north and the Mediterranean coast of North Africa in the south.
 */
export const FRAME_EXTENT: MultiPoint = {
  type: 'MultiPoint',
  coordinates: [
    [-168.5, 65.6], // Alaska, Cape Prince of Wales
    [-156.8, 71.4], // Alaska, Point Barrow
    [-141, 69.6], // Alaska–Yukon Arctic coast
    [-166, 53.9], // Alaska, Unalaska (eastern Aleutians)
    [-124.4, 40.4], // California, Cape Mendocino
    [-117, 32.5], // US–Mexico border, Pacific
    [-80.2, 25.1], // Florida Keys
    [-52.6, 47.6], // Newfoundland
    [-35, 83.6], // north Greenland
    [-75, 83], // Ellesmere Island
    [25, 71.2], // Nordkapp
    [60, 69.5], // Arctic Urals
    [60, 52], // southern Urals
    [50.4, 40.4], // Absheron peninsula, Caspian
    [44.8, 37.1], // south-east Turkey
    [35.5, 33.5], // Levant coast
    [-9.8, 30.5], // Atlantic coast of Morocco
    [10, 33], // Tunisia–Libya coast
  ],
};

/** Centre of the azimuthal projection, over the North Atlantic. */
/**
 * Centre of the azimuthal projection, over the mid North Atlantic. Chosen in
 * step 1 by scoring centres for how wide the frame is (aspect about 1.55, which
 * suits landscape screens) and how large Europe appears when the frame fills a
 * 1440×900 screen.
 */
export const FRAME_CENTRE: [number, number] = [-40, 47];

export function makeProjection(set: MapSet): { projection: GeoProjection; height: number } {
  if (set === 'frame') {
    const projection = geoAzimuthalEqualArea()
      .rotate([-FRAME_CENTRE[0], -FRAME_CENTRE[1]])
      .clipAngle(150)
      .precision(0.3);
    projection.fitWidth(REF_WIDTH, FRAME_EXTENT);
    const b = projectedBounds(projection, FRAME_EXTENT);
    return { projection, height: b[1][1] - b[0][1] };
  }
  const projection = geoEqualEarth().rotate([-10, 0]).precision(0.3);
  projection.fitWidth(REF_WIDTH, { type: 'Sphere' });
  const [[, y0], [, y1]] = geoPath(projection).bounds({ type: 'Sphere' });
  return { projection, height: y1 - y0 };
}

export type Box = [[number, number], [number, number]];

export function projectedBounds(projection: GeoProjection, mp: MultiPoint): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of mp.coordinates) {
    const p = projection(c as [number, number]);
    if (!p) continue;
    x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
    x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
  }
  return [[x0, y0], [x1, y1]];
}
