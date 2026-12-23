import type { Box } from './projection';

/**
 * Screen transform from map units: the map is turned by `a` degrees (clockwise on screen)
 * about the map-units origin, then scaled and moved: screen = k · R(a) · map + [tx, ty].
 * "View units" are map units turned by `a`: screen = k · view + [tx, ty]. Focus boxes are
 * measured in view units, so a turned map still fits its focus exactly.
 */
export interface Camera {
  k: number;
  tx: number;
  ty: number;
  /** Degrees, clockwise on screen. 0 leaves the projection as drawn. */
  a: number;
}

/** Turns a point by `a` degrees clockwise on screen (y points down). */
export function rotatePoint(p: [number, number], a: number): [number, number] {
  if (!a) return p;
  const r = (a * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}

/** Bounds of points after turning them by `a` degrees: a shape's box in view units, from its hull. */
export function rotatedBounds(points: [number, number][], a: number): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of points) {
    const [x, y] = rotatePoint(p, a);
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return [[x0, y0], [x1, y1]];
}

/**
 * Fits a focus box (view units for the angle `a`) inside a free rectangle (screen px), with
 * padding. The whole focus box ends up inside free minus padding, centred.
 * Pure: the no-overlap test calls it with the same inputs the site uses.
 */
export function fitCamera(focus: Box, free: Box, padding: number, a = 0): Camera {
  const fw = Math.max(1, free[1][0] - free[0][0] - 2 * padding);
  const fh = Math.max(1, free[1][1] - free[0][1] - 2 * padding);
  const bw = Math.max(1e-6, focus[1][0] - focus[0][0]);
  const bh = Math.max(1e-6, focus[1][1] - focus[0][1]);
  const k = Math.min(fw / bw, fh / bh);
  const fcx = (free[0][0] + free[1][0]) / 2;
  const fcy = (free[0][1] + free[1][1]) / 2;
  const bcx = (focus[0][0] + focus[1][0]) / 2;
  const bcy = (focus[0][1] + focus[1][1]) / 2;
  return { k, tx: fcx - k * bcx, ty: fcy - k * bcy, a };
}

/** A box in view units on screen. */
export function viewToScreen(cam: Camera, b: Box): Box {
  return [
    [b[0][0] * cam.k + cam.tx, b[0][1] * cam.k + cam.ty],
    [b[1][0] * cam.k + cam.tx, b[1][1] * cam.k + cam.ty],
  ];
}

/** A point in map units on screen. */
export function pointToScreen(cam: Camera, p: [number, number]): [number, number] {
  const [x, y] = rotatePoint(p, cam.a);
  return [x * cam.k + cam.tx, y * cam.k + cam.ty];
}

/** Screen bounds of a shape (its hull, in map units). */
export function hullToScreen(cam: Camera, hull: [number, number][]): Box {
  return viewToScreen(cam, rotatedBounds(hull, cam.a));
}

/**
 * The camera as a CSS transform for the map layer. It turns about the focus centre rather
 * than the map origin, so while one camera eases into the next the view swings around what
 * it is looking at instead of sweeping across the map.
 */
export function cameraTransform(cam: Camera, focus: Box): string {
  const c: [number, number] = [(focus[0][0] + focus[1][0]) / 2, (focus[0][1] + focus[1][1]) / 2];
  const m = rotatePoint(c, -cam.a); // the focus centre in map units
  const sx = c[0] * cam.k + cam.tx, sy = c[1] * cam.k + cam.ty;
  const f = (v: number, d = 2) => v.toFixed(d);
  return `translate(${f(sx)}px, ${f(sy)}px) rotate(${f(cam.a, 3)}deg) scale(${f(cam.k, 5)}) translate(${f(-m[0])}px, ${f(-m[1])}px)`;
}

export function unionBoxes(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  return boxes.reduce<Box>(
    (a, b) => [
      [Math.min(a[0][0], b[0][0]), Math.min(a[0][1], b[0][1])],
      [Math.max(a[1][0], b[1][0]), Math.max(a[1][1], b[1][1])],
    ],
    boxes[0],
  );
}
