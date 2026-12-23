import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cameraTransform, fitCamera, pointToScreen, type Camera } from '../lib/camera';
import type { Box } from '../lib/projection';
import type { LoadedMapState, ShapeProps, OverlayProps } from '../lib/mapData';
import { labelledShapes, markerLabelShift, placeLabels } from '../lib/labels';
import { tokens } from '../lib/tokens';

export interface FillSpec {
  /** A colour, or one of the hatch patterns: 'hatch-seek' | 'hatch-invite'. */
  fill: string;
  opacity?: number;
}

export interface MapStageProps {
  state: LoadedMapState;
  /** Colour for each shape. Called once per shape per render. */
  fillFor: (shape: ShapeProps) => FillSpec;
  /** Which overlays to draw (by date, usually). */
  showOverlay?: (overlay: OverlayProps) => boolean;
  /** Box that must be fully visible, in view units for `angle`. Defaults to the state's whole extent. */
  focus?: Box;
  /** Degrees to turn the map, clockwise on screen (north up for the focus; see focusView). */
  angle?: number;
  /** Screen rectangle the focus is fitted into. Defaults to the whole stage. */
  free?: Box;
  padding?: number;
  /** Country ids whose names are always drawn. */
  labelIds?: string[];
  /** Visible name of a shape's id, or null when it has none: such shapes get no label and no click. */
  nameOf: (id: string) => string | null;
  /** Text for assistive technology: one image with a description of the current state. */
  label: string;
  reducedMotion: boolean;
  /** True while the map for the current card is still loading: the old map is dimmed. */
  stale?: boolean;
  /** A shape or area with a name was clicked. */
  onShapeClick?: (id: string) => void;
  /** Point markers in map units, such as a summit's host city. */
  markers?: { key: string; name: string; at: [number, number] }[];
  /** Dashed lines in map units, such as the edge of the Soviet bloc. */
  lines?: { key: string; d: string }[];
  /** Draws land faintly (the start screen). */
  faint?: boolean;
  /** What the map is showing, e.g. 'madrid-1997#1', exposed as data-showing for page checks. */
  showing?: string;
}

const HATCH_PX = 6;
/** Fade-in of a label that appeared during a camera move, once the move ends. */
const LABEL_FADE_MS = 200;
const HATCH_LINE_PX = 1.4;

interface Rendered {
  state: LoadedMapState;
  cam: Camera;
  focus: Box;
  fills: Map<string, FillSpec>;
}

/** An earlier map state still on screen while the new one comes in. */
interface Exiting extends Rendered {
  /** World ↔ frame: different projections, so the old layer fades out on its own. */
  crossSet: boolean;
}

const fillAttr = (f: FillSpec) => (f.fill.startsWith('hatch-') ? `url(#${f.fill})` : f.fill);

/**
 * Draws one map state and moves the camera so the focus fits the free area.
 * Motion (brief, Visual direction → Motion): camera moves of 750 ms; a country whose
 * colour changes fills with a 400 ms wipe; shapes that only exist in the new map state
 * fade in over the old ones. With reduced motion all of these are instant cuts.
 */
export function MapStage(props: MapStageProps) {
  const { state, fillFor, showOverlay, labelIds = [], nameOf, label, reducedMotion, onShapeClick, markers = [], lines = [], stale, faint, showing } = props;
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect;
      setSize({ w: Math.round(r.width), h: Math.round(r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const padding = props.padding ?? tokens.layout.cameraPadding;
  const angle = props.angle ?? 0;
  const focus = props.focus ?? state.extent;
  const cam: Camera | null = useMemo(() => {
    if (!size) return null;
    const free: Box = props.free ?? [[0, 0], [size.w, size.h]];
    return fitCamera(focus, free, padding, angle);
  }, [size, props.free, focus, padding, angle]);

  const fills = new Map(state.shapes.map((s) => [s.props.key, fillFor(s.props)]));
  const fillSig = state.id + '|' + [...fills.values()].map((f) => f.fill + (f.opacity ?? '')).join(',');

  // Transitions are worked out after each commit, before paint, against what was drawn last.
  const last = useRef<Rendered | null>(null);
  const [exiting, setExiting] = useState<Exiting | null>(null);
  const [entering, setEntering] = useState<Set<string>>(() => new Set());
  const [wipes, setWipes] = useState<{ n: number; from: Map<string, FillSpec> }>({ n: 0, from: new Map() });
  // One pending clear per kind of transition: a new transition replaces the old one's timer,
  // so an earlier timer never cuts a later fade or wipe short.
  const layerTimer = useRef<number | undefined>(undefined);
  /** When the current camera move ends (performance.now() ms), and each label's fade-in delay. */
  const moveEnds = useRef(0);
  const appearDelays = useRef(new Map<string, number>());
  const shownKeys = useRef(new Set<string>());
  // Forget labels that are gone, so one that comes back fades in again.
  useEffect(() => {
    for (const key of [...appearDelays.current.keys()]) if (!shownKeys.current.has(key)) appearDelays.current.delete(key);
  });
  const wipeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { clearTimeout(layerTimer.current); clearTimeout(wipeTimer.current); }, []);

  useLayoutEffect(() => {
    if (!cam) return;
    const prev = last.current;
    last.current = { state, cam, fills, focus };
    if (!prev || reducedMotion) return;
    const later = (timer: { current: number | undefined }, ms: number, fn: () => void) => {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(fn, ms);
    };

    if (prev.state.id !== state.id) {
      const crossSet = prev.state.set !== state.set;
      setExiting({ ...prev, crossSet });
      const oldKeys = new Set(prev.state.shapes.map((s) => s.props.key));
      setEntering(crossSet ? new Set() : new Set(state.shapes.filter((s) => !oldKeys.has(s.props.key)).map((s) => s.props.key)));
      later(layerTimer, tokens.motion.layerFade + 50, () => { setExiting(null); setEntering(new Set()); });
    }
    if (prev.state.set === state.set) {
      const from = new Map<string, FillSpec>();
      for (const [k, f] of fills) {
        const o = prev.fills.get(k);
        // Only a change of colour wipes; dimming (the waves map's highlight) is a short fade.
        if (o && o.fill !== f.fill) from.set(k, { fill: o.fill, opacity: f.opacity });
      }
      if (from.size) {
        setWipes((w) => ({ n: w.n + 1, from }));
        later(wipeTimer, tokens.motion.fill + 50, () => setWipes((w) => ({ n: w.n, from: new Map() })));
      }
    }
    // fillSig and state.id say when to look; the effect reads the latest values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fillSig, cam]);

  const k = cam?.k ?? 1;
  const dur = reducedMotion ? 0 : tokens.motion.camera;

  // A label or marker that appears while the camera is moving (turning, often) would start out
  // tilted, so it fades in once the move has ended. Labels already on screen move with the map.
  const now = performance.now();
  const prevCam = last.current?.cam;
  if (cam && prevCam && dur && (prevCam.k !== cam.k || prevCam.tx !== cam.tx || prevCam.ty !== cam.ty || prevCam.a !== cam.a)) {
    moveEnds.current = now + dur;
  }
  const appearDelay = Math.max(0, moveEnds.current - now);
  const seen = appearDelays.current;
  const shownNow = new Set<string>();
  shownKeys.current = shownNow;
  const appear = (key: string): CSSProperties => {
    shownNow.add(key);
    if (!seen.has(key)) seen.set(key, appearDelay);
    const d = seen.get(key)!;
    return d ? { animation: `map-fade-in ${LABEL_FADE_MS}ms ease-out ${Math.round(d)}ms both` } : {};
  };
  const c = tokens.color;
  const labelSet = new Set(labelIds);
  const fontPx = size && size.w < tokens.layout.phoneBreak ? 12 : 14;
  const a = cam?.a ?? 0;
  // Labels and markers turn back by the map's angle so they stay upright; they ease with the camera.
  const upright = (at: [number, number]) => ({
    transform: `translate(${at[0].toFixed(3)}px, ${at[1].toFixed(3)}px) rotate(${(-a).toFixed(3)}deg)`,
    transition: `transform ${dur}ms ${tokens.motion.cameraEase}`,
  });
  const sameSetExit = exiting && !exiting.crossSet ? exiting : null;

  return (
    <div ref={host} data-showing={showing} className={['map-stage', stale && 'map-stage--stale', faint && 'map-stage--faint'].filter(Boolean).join(' ')}>
      <svg role="img" aria-label={label} width="100%" height="100%">
        <defs>
          <Hatch id="hatch-dispute" k={k} a={a} line={c['map-line']} />
          <Hatch id="hatch-seek" k={k} a={a} line={c['map-seeking']} ground={c['map-non-member']} />
          <Hatch id="hatch-invite" k={k} a={a} line={c.accent} ground={c['map-non-member']} />
        </defs>
        {exiting?.crossSet && (
          <g className="map-layer map-layer--exit" style={{ transform: cameraTransform(exiting.cam, exiting.focus), transformOrigin: '0 0' }}>
            {exiting.state.shapes.map((s) => (
              <path key={s.props.key} className="map-shape" d={s.d} fill={fillAttr(exiting.fills.get(s.props.key)!)} />
            ))}
          </g>
        )}
        {cam && (
          <g
            className={exiting?.crossSet ? 'map-layer map-layer--enter' : 'map-layer'}
            style={{ transform: cameraTransform(cam, focus), transformOrigin: '0 0', transition: `transform ${dur}ms ${tokens.motion.cameraEase}` }}
          >
            {sameSetExit && (
              <g aria-hidden="true">
                {sameSetExit.state.shapes.map((s) => (
                  <path key={s.props.key} className="map-shape" d={s.d} fill={fillAttr(sameSetExit.fills.get(s.props.key)!)} />
                ))}
              </g>
            )}
            {state.shapes.map((s) => {
              const f = fills.get(s.props.key)!;
              const from = wipes.from.get(s.props.key);
              const link = !!onShapeClick && nameOf(s.props.id) !== null;
              return (
                <path
                  key={s.props.key}
                  className={['map-shape', entering.has(s.props.key) && 'map-shape--enter', link && 'map-link'].filter(Boolean).join(' ')}
                  data-id={s.props.id}
                  data-key={s.props.key}
                  d={s.d}
                  fill={fillAttr(from ?? f)}
                  opacity={(from ?? f).opacity ?? 1}
                  onClick={link ? () => onShapeClick!(s.props.id) : undefined}
                  onMouseEnter={() => setHover(s.props.key)}
                  onMouseLeave={() => setHover((h) => (h === s.props.key ? null : h))}
                />
              );
            })}
            {state.shapes
              .filter((s) => wipes.from.has(s.props.key))
              .map((s) => {
                const f = fills.get(s.props.key)!;
                return <path key={`wipe-${wipes.n}-${s.props.key}`} className="map-wipe" d={s.d} fill={fillAttr(f)} opacity={f.opacity ?? 1} />;
              })}
            <path className="map-coast" d={state.coastPath()} />
            {state.overlays
              .filter((o) => (showOverlay ? showOverlay(o.props) : true))
              .map((o) => {
                const link = !!onShapeClick && nameOf(o.props.id) !== null;
                return (
                  <path
                    key={o.props.id}
                    className={['map-overlay', o.props.style === 'dotted' && 'map-overlay--dotted', link && 'map-link'].filter(Boolean).join(' ')}
                    data-id={o.props.id}
                    d={o.d}
                    fill={o.props.style === 'dotted' ? 'none' : 'url(#hatch-dispute)'}
                    onClick={link ? () => onShapeClick!(o.props.id) : undefined}
                  />
                );
              })}
            {lines.map((l) => (
              <path key={l.key} className="map-line" d={l.d} />
            ))}
            <g className="map-labels" style={{ fontSize: `${fontPx / k}px` }}>
              {placeLabels(labelledShapes(state, labelSet, hover).filter((s) => nameOf(s.props.id) !== null), (id) => nameOf(id)!, fontPx / k, a).map(({ s, at }) => (
                <g key={'l' + s.props.key} style={{ ...upright(at), ...appear('l' + s.props.key) }}>
                  <text x={0} y={0} style={{ strokeWidth: `${3 / k}px` }}>
                    {nameOf(s.props.id)}
                  </text>
                </g>
              ))}
            </g>
            {markers.map((m) => (
              <g key={m.key} className="map-marker" style={{ ...upright(m.at), ...appear('m' + m.key) }}>
                <circle cx={0} cy={0} r={5 / k} />
                <text
                  x={cam && size ? markerLabelShift(pointToScreen(cam, m.at)[0], m.name, fontPx, size.w) / k : 0}
                  y={-10 / k}
                  style={{ fontSize: `${fontPx / k}px`, strokeWidth: `${3 / k}px` }}
                >
                  {m.name}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

/** Diagonal hatching, turned back by the map's angle so it always runs at 45° on screen. */
function Hatch({ id, k, a, line, ground }: { id: string; k: number; a: number; line: string; ground?: string }) {
  const s = HATCH_PX / k;
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={s} height={s} patternTransform={`rotate(${(45 - a).toFixed(2)})`}>
      {ground && <rect width={s} height={s} fill={ground} />}
      <line x1={0} y1={0} x2={0} y2={s} stroke={line} strokeWidth={HATCH_LINE_PX / k} />
    </pattern>
  );
}
