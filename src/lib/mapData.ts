import { geoPath, type GeoProjection } from 'd3-geo';
import { feature, merge, mesh, neighbors } from 'topojson-client';
import type { Feature, Geometry } from 'geojson';
import type { Topology, GeometryCollection, MultiPolygon, Polygon } from 'topojson-specification';
import { makeProjection, projectedBounds, FRAME_EXTENT, REF_WIDTH, type Box, type MapSet } from './projection';

export type ShapeKind = 'state' | 'dependency';

export interface ShapeProps {
  /** Stable key for one CShapes shape (gw@startDate), Natural Earth gap fill (ne:key) or joined colonies (empire:...). */
  key: string;
  /** Site country id, e.g. 'deu', 'sun', 'grl'; or 'empire-<ruler>' for joined colonies. */
  id: string;
  gw: number | null;
  kind: ShapeKind;
  /** Name in the source dataset, for debugging only. Visible names come from countries.json. */
  cs: string;
  src: 'cshapes' | 'naturalearth';
  /** Country id of a dependency's legal ruler, on the map states listed in map-config.json dependencyOwners. */
  owner?: string;
}

export interface OverlayProps {
  id: string;
  from: string;
  style: 'hatch' | 'dotted';
  ne: string;
}

export interface MapShape {
  props: ShapeProps;
  d: string;
  bounds: Box;
  /** Convex hull of the projected shape (map units), for its bounds when the map is turned. */
  hull: [number, number][];
  /** Point inside the shape's largest part, for its label. */
  labelAt: [number, number];
}

export interface MapOverlay {
  props: OverlayProps;
  d: string;
  bounds: Box;
  hull: [number, number][];
}

export interface LoadedMapState {
  id: string;
  set: MapSet;
  date: string;
  bordersAsOf: string;
  width: number;
  height: number;
  /** Bounds of the whole frame (or world) in map units: the default camera focus. */
  extent: Box;
  shapes: MapShape[];
  overlays: MapOverlay[];
  /** Projects lon/lat into this state's map units (for host cities). */
  project: (lonLat: [number, number]) => [number, number] | null;
  /**
   * Degrees to turn the map (clockwise on screen) so north points straight up at this point in
   * map units. Always 0 on the world map, whose meridians are already close to upright.
   */
  northAngle: (at: [number, number]) => number;
  /** Path of every border shared by a country in `between` and one in `and` (map units). */
  borderPath: (between: string[], and: string[]) => string;
  /** The coastline: every edge with sea on one side, so land meets the 3:1 rule against the ocean. */
  coastPath: () => string;
}

const cache = new Map<string, Promise<LoadedMapState>>();
const geometryCache = new Map<string, { d: string; bounds: Box; hull: [number, number][]; labelAt: [number, number] }>();

export function mapUrl(id: string): string {
  return `${import.meta.env.BASE_URL}maps/${id}.topo.json`;
}

/** Loads and projects one map state. Fails with a clear error if the file is missing or malformed. */
export function loadMapState(id: string): Promise<LoadedMapState> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(mapUrl(id))
      .then((r) => {
        if (!r.ok) throw new Error(`Map state "${id}" failed to load (HTTP ${r.status}). Run "npm run data:build".`);
        return r.json() as Promise<Topology>;
      })
      .then((topo) => projectTopology(id, topo));
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

/** Projects a loaded TopoJSON map state. Pure: the no-overlap test calls it on the files directly. */
export function projectTopology(id: string, topo: Topology): LoadedMapState {
  const meta = (topo as unknown as { properties?: { set: MapSet; date: string; bordersAsOf: string } }).properties;
  if (!meta) throw new Error(`Map state "${id}" has no properties block.`);
  const countriesObj = topo.objects.countries as GeometryCollection | undefined;
  if (!countriesObj) throw new Error(`Map state "${id}" has no countries layer.`);
  const { projection, height } = makeProjection(meta.set);
  const path = geoPath(projection);

  // Most shapes are shared between map states (same key = same CShapes shape), so each is
  // projected once per projection and reused. This keeps loads fast and borders still.
  const own = countriesObj.geometries.filter((g) => !(g.properties as unknown as ShapeProps).owner);
  const shapes: MapShape[] = own.map((g) => {
    const props = g.properties as unknown as ShapeProps;
    const ck = `${meta.set}|${props.key}`;
    let geo = geometryCache.get(ck);
    if (!geo) {
      const f = feature(topo, g) as Feature<Geometry, ShapeProps>;
      geo = { d: path(f) ?? '', bounds: path.bounds(f) as Box, hull: projectedHull(f, projection), labelAt: labelPoint(f, path) };
      geometryCache.set(ck, geo);
    }
    return { props, ...geo };
  });
  for (const f of empireFeatures(id, topo, countriesObj)) {
    shapes.push({ props: f.properties, d: path(f) ?? '', bounds: path.bounds(f) as Box, hull: projectedHull(f, projection), labelAt: labelPoint(f, path) });
  }

  const disputedObj = topo.objects.disputed as GeometryCollection | undefined;
  const overlays: MapOverlay[] = disputedObj
    ? disputedObj.geometries.map((g) => {
        const props = g.properties as unknown as OverlayProps;
        const ck = `${meta.set}|overlay:${props.id}`;
        let geo = geometryCache.get(ck);
        if (!geo) {
          const f = feature(topo, g) as Feature<Geometry, OverlayProps>;
          geo = { d: path(f) ?? '', bounds: path.bounds(f) as Box, hull: projectedHull(f, projection), labelAt: [0, 0] };
          geometryCache.set(ck, geo);
        }
        return { props, d: geo.d, bounds: geo.bounds, hull: geo.hull };
      })
    : [];

  const extent: Box = meta.set === 'frame' ? projectedBounds(projection, FRAME_EXTENT) : (path.bounds({ type: 'Sphere' }) as Box);
  return { id, set: meta.set, date: meta.date, bordersAsOf: meta.bordersAsOf, width: REF_WIDTH, height, extent, shapes, overlays,
    project: (p) => projection(p) as [number, number] | null,
    northAngle: (at) => (meta.set === 'frame' ? northAngleAt(projection, at) : 0),
    coastPath: (() => {
      let d: string | null = null;
      return () => (d ??= path(mesh(topo, countriesObj, (a, b) => a === b)) ?? '');
    })(),
    borderPath: (between, and) => {
      const A = new Set(between), B = new Set(and);
      const id = (g: { properties?: unknown }) => (g.properties as ShapeProps).id;
      const line = mesh(topo, countriesObj, (a, b) => a !== b && ((A.has(id(a)) && B.has(id(b))) || (B.has(id(a)) && A.has(id(b)))));
      return path(line) ?? '';
    },
  };
}

/** Id of the shapes that stand for a country's colonies and other dependencies. */
export const empireId = (ruler: string) => `empire-${ruler}`;

/**
 * Dependencies with a known ruler (the 1945 map) are not drawn as countries of their own: those
 * of one ruler that touch are joined into one shape, without the borders between them. Each
 * separate block stays its own shape, so its name appears on the block being pointed at.
 */
function empireFeatures(stateId: string, topo: Topology, countriesObj: GeometryCollection): Feature<Geometry, ShapeProps>[] {
  const geoms = countriesObj.geometries;
  const propsOf = (i: number) => geoms[i].properties as unknown as ShapeProps;
  if (!geoms.some((_, i) => propsOf(i).owner)) return [];
  const touching = neighbors(geoms);
  const done = new Set<number>();
  const out: Feature<Geometry, ShapeProps>[] = [];
  geoms.forEach((_, start) => {
    const owner = propsOf(start).owner;
    if (!owner || done.has(start)) return;
    const block = [start];
    done.add(start);
    for (const i of block) {
      for (const j of touching[i]) if (!done.has(j) && propsOf(j).owner === owner) { done.add(j); block.push(j); }
    }
    out.push({
      type: 'Feature',
      properties: { key: `empire:${stateId}:${propsOf(start).key}`, id: empireId(owner), gw: null, kind: 'dependency', cs: block.map((i) => propsOf(i).cs).join(' + '), src: propsOf(start).src, owner },
      geometry: merge(topo, block.map((i) => geoms[i] as Polygon | MultiPolygon)),
    });
  });
  return out;
}

/** Label point: the centroid of the shape's largest polygon (so islands don't pull it into the sea). */
function labelPoint(f: Feature<Geometry, ShapeProps>, path: ReturnType<typeof geoPath>): [number, number] {
  const g = f.geometry;
  if (g.type === 'MultiPolygon' && g.coordinates.length > 1) {
    let best: [number, number] = [0, 0];
    let bestArea = -1;
    for (const coords of g.coordinates) {
      const part: Feature = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: coords } };
      const a = path.area(part);
      if (a > bestArea) { bestArea = a; best = path.centroid(part) as [number, number]; }
    }
    return best;
  }
  return path.centroid(f) as [number, number];
}

/** Degrees that turn the projected north direction at a map point to straight up (screen y points down). */
export function northAngleAt(projection: GeoProjection, at: [number, number]): number {
  const ll = projection.invert?.(at);
  if (!ll) return 0;
  const lat = Math.max(-88, Math.min(88, ll[1]));
  const a = projection([ll[0], lat - 0.5]);
  const b = projection([ll[0], lat + 0.5]);
  if (!a || !b) return 0;
  const north = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  let turn = -90 - north;
  while (turn <= -180) turn += 360;
  while (turn > 180) turn -= 360;
  return turn;
}

/** Convex hull (Andrew's monotone chain) of every projected vertex of a feature. */
function projectedHull(f: Feature, projection: GeoProjection): [number, number][] {
  const pts: [number, number][] = [];
  const add = (x: number, y: number) => { pts.push([x, y]); };
  const context = { moveTo: add, lineTo: add, closePath() {}, beginPath() {}, arc: add };
  geoPath(projection, context as unknown as CanvasRenderingContext2D)(f);
  if (pts.length < 3) return pts;
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
