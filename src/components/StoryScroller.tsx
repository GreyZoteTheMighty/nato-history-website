import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fitCamera, hullToScreen } from '../lib/camera';
import { focusBox, focusView, labelIdsFor, stepCount } from '../lib/focus';
import { boxesIntersect, storyLayout, type StoryLayout } from '../lib/layout';
import { empireId, loadMapState, type LoadedMapState } from '../lib/mapData';
import { legendFor, mapLabel, overlayVisible, storyFill } from '../lib/mapStyle';
import { country, empireName, nameOf } from '../lib/membership';
import siteStrings from '../data/strings.json';
import { PAGES } from '../lib/pages';
import type { Box } from '../lib/projection';
import { formatDate, t } from '../lib/strings';
import { color, tokens } from '../lib/tokens';
import type { Card } from '../lib/types';
import { useReducedMotion } from '../lib/useReducedMotion';
import { WAVES_FOCUS, wavesFill, wavesMapLabel } from '../lib/wavesStyle';
import { FeedbackBox } from './FeedbackBox';
import { MapStage } from './MapStage';
import { SideDrawer, type DrawerContent } from './SideDrawer';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StartScreen } from './StartScreen';
import { StoryCard } from './StoryCard';
import { TimelineBar } from './TimelineBar';
import { WavesPanel, type Pan, type TimelineMode } from './WavesPanel';

interface Props {
  cards: Card[];
}

/** The start screen's faint world map. */
const START_MAP = '1945-allies-axis';
const WAVES_MAP = WAVES_FOCUS.mapState;
const ZOOM_STEP = 1.5;
const MAX_ZOOM = 8;
const PAN_STEP = 0.2;

/** The ruler's id when a shape stands for a country's colonies ('empire-fra' → 'fra'). */
const rulerOf = (id: string) => (id.startsWith(empireId('')) ? id.slice(empireId('').length) : null);
/** A shape's visible name, or null for a shape with no entry in countries.json (no label, not clickable). */
const knownName = (date: string) => (id: string) => {
  const ruler = rulerOf(id);
  if (ruler) return empireName(ruler, date);
  return country(id) ? nameOf(id, date) : null;
};

/** True if a key press can scroll something between the focused element and the story itself. */
function scrollsInside(target: EventTarget | null, stop: Element | null, dir: number): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== stop; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

function overlaysOnScreen(st: LoadedMapState, c: Card, step: number, lay: StoryLayout, w: number, h: number): boolean {
  const view = focusView(st, c, step);
  const cam = fitCamera(view.box, lay.free, lay.padding, view.a);
  const screen: Box = [[0, 0], [w, h]];
  return st.overlays.some((o) => overlayVisible(c)(o.props) && boxesIntersect(hullToScreen(cam, o.hull), screen));
}

const liveText = (c: Card) =>
  c.heading ? t('live.heading', { heading: c.heading, title: c.title }) : t('live.card', { date: formatDate(c.date), title: c.title });

/** The waves map's focus box after the visitor's zoom and pan (buttons: nothing needs dragging). */
function viewBox(base: Box, view: { zoom: number; x: number; y: number }): Box {
  const w = base[1][0] - base[0][0], h = base[1][1] - base[0][1];
  const cx = (base[0][0] + base[1][0]) / 2 + view.x * w;
  const cy = (base[0][1] + base[1][1]) / 2 + view.y * h;
  const hw = w / view.zoom / 2, hh = h / view.zoom / 2;
  return [[cx - hw, cy - hh], [cx + hw, cy + hh]];
}

/**
 * Turns scroll position into the current section and camera step. Sections: the start
 * screen; one screen per camera step of each card; the waves map; the feedback box.
 * The map is sticky behind them and scrolling soft-snaps to steps. Everything is real
 * HTML in reading order, so the page reads top to bottom without the map.
 */
export function StoryScroller({ cards }: Props) {
  const { w, h } = useViewport();
  // Development only: lets scripts/page-overlap-check.js read the cards' focus lists.
  if (import.meta.env.DEV) (window as unknown as { __cards?: Card[] }).__cards = cards;
  const reduced = useReducedMotion();
  const phone = w < tokens.layout.phoneBreak;
  const scroller = useRef<HTMLDivElement>(null);
  const n = cards.length;
  const WAVES = n;
  const FEEDBACK = n + 1;
  /** card -1 is the start screen; n is the waves map; n + 1 is the feedback box. */
  const [pos, setPos] = useState({ card: -1, step: 0 });
  const [live, setLive] = useState('');
  const [states, setStates] = useState<Record<string, LoadedMapState>>({});
  /** Map states that failed to load: not fetched again until the visitor asks. */
  const [failed, setFailed] = useState<Record<string, true>>({});

  // Waves map state.
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [mode, setMode] = useState<TimelineMode>('year');
  const [year, setYear] = useState<{ date: string; mapState: string; index: number } | null>(null);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });

  // Drawer.
  const [drawer, setDrawer] = useState<DrawerContent | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const openDrawer = useCallback((content: DrawerContent, from?: HTMLElement | null) => {
    // Keep the first opener while the drawer swaps content (a map click inside an open drawer).
    if (!opener.current) opener.current = from ?? (document.activeElement as HTMLElement | null);
    setDrawer(content);
  }, []);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closeDrawer = useCallback(() => {
    returnFocus.current = opener.current;
    opener.current = null;
    setDrawer(null);
  }, []);
  // Once the drawer has gone, focus returns to what opened it.
  useEffect(() => {
    if (drawer || !returnFocus.current) return;
    const back = returnFocus.current;
    returnFocus.current = null;
    if (back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true });
  }, [drawer]);

  const steps = useCallback((i: number) => (i >= 0 && i < n ? stepCount(cards[i]) : 1), [cards, n]);

  // Section offsets in px: the start screen, one screen per camera step, then waves and feedback.
  const offsets = useMemo(() => {
    let y = h;
    const out: number[] = [];
    for (let i = 0; i <= FEEDBACK; i++) {
      out.push(y);
      y += steps(i) * h;
    }
    return out;
  }, [h, steps, FEEDBACK]);

  const atEnd = pos.card >= WAVES;
  const card = pos.card >= 0 && pos.card < n ? cards[pos.card] : null;

  // Load the current section's map state, and prefetch two cards either side.
  useEffect(() => {
    const near = [0, 1, -1, 2, -2].map((d) => cards[pos.card + d]).filter(Boolean).map((c) => c.mapState);
    const want = [...new Set([START_MAP, ...near, ...(pos.card >= n - 2 ? [WAVES_MAP] : []), ...(year ? [year.mapState] : [])])];
    for (const id of want) {
      if (states[id] || failed[id]) continue;
      loadMapState(id)
        .then((s) => setStates((prev) => (prev[id] ? prev : { ...prev, [id]: s })))
        .catch((e: Error) => {
          // The message is for developers; visitors see map.loadFailed if this map is the one they need.
          console.error(e);
          setFailed((prev) => ({ ...prev, [id]: true }));
        });
    }
  }, [cards, pos.card, states, failed, n, year]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const mid = el.scrollTop + h / 2;
    let i = -1;
    for (let k = 0; k < offsets.length; k++) if (offsets[k] <= mid) i = k;
    const step = i < 0 ? 0 : Math.min(steps(i) - 1, Math.max(0, Math.floor((mid - offsets[i]) / h)));
    setPos((p) => (p.card === i && p.step === step ? p : { card: i, step }));
  }, [offsets, h, steps]);

  useEffect(onScroll, [onScroll]);

  // A card's More drawer belongs to that card: moving on to another section closes it. If focus
  // was in the drawer, it goes to the title of the section now on screen (or back to the opener).
  useEffect(() => {
    if ((drawer?.type === 'card' && drawer.card.id !== cards[pos.card]?.id) || (pos.card < 0 && drawer)) {
      if (document.activeElement?.closest('.drawer')) {
        const id = pos.card >= 0 && pos.card < n ? `card-title-${cards[pos.card].id}` : pos.card === WAVES ? 'waves-title' : null;
        const title = id ? document.getElementById(id) : null;
        returnFocus.current = title?.hasAttribute('tabindex') ? title : opener.current;
      }
      setDrawer(null);
      opener.current = null;
    }
  }, [pos.card, cards, drawer, n, WAVES]);

  // Announce each new section once, politely.
  useEffect(() => {
    if (pos.card >= 0 && pos.card < n) setLive(liveText(cards[pos.card]));
    else if (pos.card === WAVES) setLive(t('live.heading', { heading: t('waves.heading'), title: t('waves.title') }));
    else if (pos.card === FEEDBACK) setLive(t('live.heading', { heading: t('feedback.heading'), title: t('feedback.title') }));
  }, [pos.card, cards, n, WAVES, FEEDBACK]);

  const scrollToStep = useCallback(
    (i: number, step: number) => {
      const top = i < 0 ? 0 : offsets[i] + step * h;
      scroller.current?.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    },
    [offsets, h, reduced],
  );

  const start = useCallback(() => {
    scrollToStep(0, 0);
    // Keyboard and screen-reader users continue from the first card's title.
    document.getElementById(`card-title-${cards[0].id}`)?.focus({ preventScroll: true });
  }, [scrollToStep, cards]);

  // Page Down / Page Up and the arrow keys move one camera step at a time.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (drawer || tag === 'input' || tag === 'textarea' || tag === 'select' || e.altKey || e.ctrlKey || e.metaKey) return;
      const dir = e.key === 'PageDown' || e.key === 'ArrowDown' ? 1 : e.key === 'PageUp' || e.key === 'ArrowUp' ? -1 : 0;
      // A card taller than its slot scrolls inside: the keys scroll it first, as they would anywhere else.
      if (!dir || e.defaultPrevented || scrollsInside(e.target, scroller.current, dir)) return;
      e.preventDefault();
      let { card: i, step } = pos;
      if (dir > 0) {
        if (i >= 0 && step + 1 < steps(i)) step += 1;
        else if (i < FEEDBACK) { i += 1; step = 0; }
      } else if (i >= 0) {
        if (step > 0) step -= 1;
        else { i -= 1; step = i >= 0 ? steps(i) - 1 : 0; }
      }
      scrollToStep(i, step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pos, steps, scrollToStep, drawer, FEEDBACK]);

  // The timeline bar: on the waves map in "chosen year" mode a dot sets the year; otherwise it jumps.
  const onTimeline = useCallback(
    (i: number) => {
      if (atEnd && mode === 'year') setYear({ date: cards[i].date, mapState: cards[i].mapState, index: i });
      else scrollToStep(i, 0);
    },
    [atEnd, mode, cards, scrollToStep],
  );

  // Until the current section's map has loaded, keep showing the last one that did (dimmed).
  const wantMap = atEnd ? (year?.mapState ?? WAVES_MAP) : card ? card.mapState : START_MAP;
  const lastShown = useRef<{ key: string; card: Card | null; step: number; state: LoadedMapState } | null>(null);
  const ready = states[wantMap];
  if (ready) lastShown.current = { key: atEnd ? 'waves' : card ? card.id : 'start', card, step: pos.step, state: ready };
  const shown = lastShown.current;
  const mapFailed = !ready && !!failed[wantMap];

  const map = (() => {
    if (!shown) return mapFailed ? null : <p className="loading">{t('loading.map')}</p>;
    if (shown.key === 'start') {
      return (
        <MapStage
          state={shown.state}
          fillFor={() => ({ fill: color('map-non-member') })}
          showOverlay={() => false}
          free={[[0, 0], [w, h]]}
          padding={0}
          nameOf={knownName(shown.state.date)}
          label={t('map.start')}
          reducedMotion={reduced}
          stale={!ready}
          faint
        />
      );
    }
    if (shown.key === 'waves') {
      const lay = storyLayout(w, h, WAVES_FOCUS.slot, true, !!drawer);
      const asOf = year?.date ?? '9999-12-31';
      const base = focusBox(states[WAVES_MAP] ?? shown.state, WAVES_FOCUS, 0);
      return (
        <MapStage
          state={shown.state}
          fillFor={wavesFill(asOf, hover ?? pinned)}
          showOverlay={(o) => o.from <= asOf}
          focus={viewBox(base, view)}
          free={lay.free}
          padding={lay.padding}
          nameOf={knownName(asOf)}
          label={wavesMapLabel(year?.date ?? siteStrings['site.coversUpTo'], hover ?? pinned)}
          reducedMotion={reduced}
          stale={!ready}
          showing="waves#0"
          onShapeClick={(id) => openDrawer({ type: 'country', id, date: asOf })}
        />
      );
    }
    const c = shown.card!;
    const lay = storyLayout(w, h, c.slot, true, !!drawer);
    const markers = [
      ...(c.hostCity && shown.step === 0 ? [{ key: 'host', name: c.hostCity.name, lon: c.hostCity.lon, lat: c.hostCity.lat }] : []),
      ...(c.map?.markers ?? []).map((m) => ({ key: m.name, ...m })),
    ].map((m) => ({ key: m.key, name: m.name, at: shown.state.project([m.lon, m.lat])! }));
    const cardView = focusView(shown.state, c, shown.step);
    return (
      <MapStage
        state={shown.state}
        fillFor={storyFill(c, shown.step)}
        showOverlay={overlayVisible(c)}
        focus={cardView.box}
        angle={cardView.a}
        free={lay.free}
        padding={lay.padding}
        labelIds={labelIdsFor(c, shown.step)}
        nameOf={knownName(c.date)}
        label={mapLabel(c, shown.step, shown.state.set)}
        reducedMotion={reduced}
        stale={!ready}
        markers={markers}
        lines={c.map?.line ? [{ key: 'line', d: shown.state.borderPath(c.map.line.between, c.map.line.and) }] : []}
        showing={`${c.id}#${shown.step}`}
        onShapeClick={(id) => openDrawer({ type: 'country', id: rulerOf(id) ?? id, date: c.date })}
      />
    );
  })();

  const endLayout = storyLayout(w, h, WAVES_FOCUS.slot, true, !!drawer && atEnd);
  const drawerSlot = card ? card.slot : WAVES_FOCUS.slot;

  return (
    <div className="story" ref={scroller} onScroll={onScroll}>
      <a className="skip-link" href={PAGES.text}>{t('skip.text')}</a>
      <div className="story-map" style={{ height: h, marginBottom: -h }}>
        {map}
      </div>
      {mapFailed && (
        <div className="map-error" role="alert">
          <p>{t('map.loadFailed')}</p>
          <button type="button" className="btn-ghost" onClick={() => setFailed({})}>{t('map.retry')}</button>
        </div>
      )}
      {pos.card >= 0 && <SiteHeader current="story" onHome={() => scrollToStep(-1, 0)} />}
      <main className="story-cards">
        <section className="story-section story-section--start" style={{ height: h }}>
          <div className="story-snap" style={{ top: 0, height: h }} />
          <StartScreen onStart={start} />
        </section>
        {cards.map((c, i) => {
          const lay = storyLayout(w, h, c.slot, true, !!drawer && i === pos.card);
          const step = i === pos.card ? pos.step : 0;
          const st = states[c.mapState];
          // The key names a pattern only when it is on screen at this camera step.
          const disputedOnScreen = !!st && overlaysOnScreen(st, c, step, lay, w, h);
          return (
            <section key={c.id} className="story-section" aria-labelledby={`card-title-${c.id}`} style={{ height: stepCount(c) * h }}>
              {Array.from({ length: stepCount(c) }, (_, k) => (
                <div key={k} className="story-snap" style={{ top: k * h, height: h }} />
              ))}
              <div className="story-stage" style={{ height: h }}>
                <StoryCard
                  card={c}
                  layout={lay}
                  legend={legendFor(c, step, disputedOnScreen)}
                  onOpenCountry={(id, from) => openDrawer({ type: 'country', id, date: c.date }, from)}
                  onMore={(cc, from) => openDrawer({ type: 'card', card: cc }, from)}
                />
              </div>
            </section>
          );
        })}
        <section className="story-section" aria-labelledby="waves-title" style={{ height: h }}>
          <div className="story-snap" style={{ top: 0, height: h }} />
          <div className="story-stage" style={{ height: h }}>
            <WavesPanel
              layout={pos.card === WAVES ? endLayout : storyLayout(w, h, WAVES_FOCUS.slot)}
              asOf={year?.date ?? null}
              pinned={pinned}
              onHighlight={setHover}
              onPin={(id) => setPinned((p) => (p === id ? null : id))}
              mode={mode}
              onMode={setMode}
              onShowAll={() => setYear(null)}
              onZoom={(d) =>
                setView((v) => (d === 0 ? { zoom: 1, x: 0, y: 0 } : { ...v, zoom: Math.min(MAX_ZOOM, Math.max(1, v.zoom * (d > 0 ? ZOOM_STEP : 1 / ZOOM_STEP))) }))
              }
              onPan={(d: Pan) =>
                setView((v) => {
                  const s = PAN_STEP / v.zoom;
                  return { ...v, x: v.x + (d === 'left' ? -s : d === 'right' ? s : 0), y: v.y + (d === 'up' ? -s : d === 'down' ? s : 0) };
                })
              }
              onOpenCountry={(id, from) => openDrawer({ type: 'country', id, date: year?.date ?? '9999-12-31' }, from)}
            />
          </div>
        </section>
        <section className="story-section" aria-labelledby="feedback-title" style={{ height: h }}>
          <div className="story-snap" style={{ top: 0, height: h }} />
          <div className="story-stage" style={{ height: h }}>
            <FeedbackBox layout={pos.card === FEEDBACK ? endLayout : storyLayout(w, h, WAVES_FOCUS.slot)} active={pos.card === FEEDBACK} />
          </div>
        </section>
      </main>
      <SiteFooter />
      {pos.card >= 0 && (
        <TimelineBar
          cards={cards}
          current={atEnd ? (mode === 'year' && year ? year.index : -1) : pos.card}
          width={w}
          phone={phone}
          onJump={onTimeline}
        />
      )}
      {drawer && pos.card >= 0 && (
        <SideDrawer
          content={drawer}
          box={storyLayout(w, h, drawerSlot, true, true).drawerBox!}
          phone={phone}
          onClose={closeDrawer}
          onOpenCountry={(id) => openDrawer({ type: 'country', id, date: drawer.type === 'country' ? drawer.date : drawer.card.date })}
        />
      )}
      <div className="sr-only" aria-live="polite">{live}</div>
    </div>
  );
}
