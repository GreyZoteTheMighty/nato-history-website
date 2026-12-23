import type { StoryLayout } from '../lib/layout';
import { countries, waves } from '../lib/membership';
import { t } from '../lib/strings';
import { waveColor } from '../lib/tokens';
import { asOfLine, membersOfWave, waveLabel } from '../lib/wavesStyle';
import { CountryList } from './CountryList';

export type TimelineMode = 'year' | 'story';
export type Pan = 'left' | 'right' | 'up' | 'down';

interface Props {
  layout: StoryLayout;
  asOf: string | null;
  pinned: string | null;
  onHighlight: (waveId: string | null) => void;
  onPin: (waveId: string) => void;
  mode: TimelineMode;
  onMode: (m: TimelineMode) => void;
  onShowAll: () => void;
  onZoom: (dir: 1 | -1 | 0) => void;
  onPan: (dir: Pan) => void;
  onOpenCountry: (id: string, opener: HTMLElement) => void;
}

/**
 * The waves map's card (WavesMap in the brief): one legend row per wave that highlights
 * it on hover, focus or tap; the timeline mode; view buttons (nothing needs dragging);
 * and the full member list, the keyboard route to every member's card.
 */
export function WavesPanel(p: Props) {
  const [[x0, y0], [x1, y1]] = p.layout.slotBox;
  const align = p.layout.slot === 'top' ? 'flex-start' : p.layout.slot === 'bottom' ? 'flex-end' : 'center';
  const members = countries.filter((c) => c.joined);
  return (
    <div className="card-slot" data-slot={p.layout.slot} style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, alignItems: align, visibility: p.layout.cardHidden ? 'hidden' : undefined }}>
      <article className={p.layout.phone ? 'card card--phone' : 'card'} aria-labelledby="waves-title" data-card="waves" style={{ width: p.layout.cardWidth, maxHeight: p.layout.cardMaxHeight }}>
        <p className="card-year card-year--word">{t('waves.heading')}</p>
        <h2 id="waves-title" className="card-title" tabIndex={-1}>{t('waves.title')}</h2>
        <p className="card-summary">{t('waves.text')}</p>
        <ul className="waves-legend" aria-label={t('waves.legend')}>
          {waves.map((w) => {
            const n = membersOfWave(w).length;
            return (
              <li key={w.id}>
                <button
                  type="button"
                  className="waves-row"
                  aria-pressed={p.pinned === w.id}
                  onMouseEnter={() => p.onHighlight(w.id)}
                  onMouseLeave={() => p.onHighlight(null)}
                  onFocus={() => p.onHighlight(w.id)}
                  onBlur={() => p.onHighlight(null)}
                  onClick={() => p.onPin(w.id)}
                >
                  <span aria-hidden="true" className="waves-swatch" style={{ background: waveColor(w.colorToken) }} />
                  <span className="waves-name">{waveLabel(w)}</span>
                  <span className="waves-count">{n === 1 ? t('waves.countOne') : t('waves.count', { n })}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <fieldset className="waves-mode">
          <legend>{t('waves.timeline')}</legend>
          {(['year', 'story'] as const).map((m) => (
            <label key={m}>
              <input type="radio" name="waves-mode" checked={p.mode === m} onChange={() => p.onMode(m)} />
              {t(m === 'year' ? 'waves.modeYear' : 'waves.modeStory')}
            </label>
          ))}
        </fieldset>
        <p className="card-note" aria-live="polite">
          {asOfLine(p.asOf)}{' '}
          {p.asOf && (
            <button type="button" className="link-button" onClick={p.onShowAll}>{t('waves.showAll')}</button>
          )}
        </p>
        <div className="waves-view" role="group" aria-label={t('waves.controls')}>
          <ViewButton label={t('waves.zoomIn')} onClick={() => p.onZoom(1)} d="M12 5v14M5 12h14" />
          <ViewButton label={t('waves.zoomOut')} onClick={() => p.onZoom(-1)} d="M5 12h14" />
          <ViewButton label={t('waves.zoomReset')} onClick={() => p.onZoom(0)} d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" />
          <ViewButton label={t('waves.panLeft')} onClick={() => p.onPan('left')} d="M15 6l-6 6 6 6" />
          <ViewButton label={t('waves.panRight')} onClick={() => p.onPan('right')} d="M9 6l6 6-6 6" />
          <ViewButton label={t('waves.panUp')} onClick={() => p.onPan('up')} d="M6 15l6-6 6 6" />
          <ViewButton label={t('waves.panDown')} onClick={() => p.onPan('down')} d="M6 9l6 6 6-6" />
        </div>
        <details className="waves-members">
          <summary>{t('waves.members')}</summary>
          <CountryList ids={members.map((c) => c.id)} date={p.asOf ?? '9999-12-31'} label={t('waves.members')} onOpen={p.onOpenCountry} />
        </details>
      </article>
    </div>
  );
}

function ViewButton({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button type="button" className="view-button" aria-label={label} title={label} onClick={onClick}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </button>
  );
}
