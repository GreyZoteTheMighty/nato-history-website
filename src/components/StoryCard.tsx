import type { StoryLayout } from '../lib/layout';
import type { LegendItem } from '../lib/mapStyle';
import { formatDate, formatDayMonth, t } from '../lib/strings';
import type { Card } from '../lib/types';
import { CountryList } from './CountryList';

interface Props {
  card: Card;
  layout: StoryLayout;
  legend: LegendItem[];
  onOpenCountry: (id: string, opener: HTMLElement) => void;
  onMore: (card: Card, opener: HTMLElement) => void;
}

/** A card has a More button when the drawer has something to add beyond its sources. */
export const hasMore = (c: Card) => !!(c.body || c.contested?.length || (c.kind !== 'seeking' && c.keyDates?.length));

/**
 * One card in its slot (or as a bottom sheet on phones). The slot box comes from
 * storyLayout(); the card is confined to it and scrolls inside rather than grow past it,
 * which is what lets the no-overlap test reason about the slot box.
 */
export function StoryCard({ card, layout, legend, onOpenCountry, onMore }: Props) {
  const [[x0, y0], [x1, y1]] = layout.slotBox;
  const titleId = `card-title-${card.id}`;
  const align = layout.slot === 'top' ? 'flex-start' : layout.slot === 'bottom' ? 'flex-end' : 'center';
  return (
    <div
      className="card-slot"
      data-slot={layout.slot}
      style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, alignItems: align, visibility: layout.cardHidden ? 'hidden' : undefined }}
    >
      <article
        className={layout.phone ? 'card card--phone' : 'card'}
        aria-labelledby={titleId}
        data-card={card.id}
        style={{ width: layout.cardWidth, maxHeight: layout.cardMaxHeight }}
      >
        {card.heading ? (
          <p className={/^\d{4}$/.test(card.heading) ? 'card-year' : 'card-year card-year--word'}>{card.heading}</p>
        ) : (
          <div className="card-when">
            {/* The large year is decoration; the date line carries the full date for screen readers. */}
            <p className="card-year" aria-hidden="true">{card.date.slice(0, 4)}</p>
            <p className="card-date">
              {formatDayMonth(card.date)}
              <span className="sr-only"> {card.date.slice(0, 4)}</span>
              {card.hostCity && (
                <>
                  <span aria-hidden="true">{t('card.metaSeparator')}</span>
                  <span className="sr-only">. </span>
                  {t('card.hostCity', { name: card.hostCity.name })}
                </>
              )}
            </p>
          </div>
        )}
        <h2 id={titleId} className="card-title" tabIndex={-1}>{card.title}</h2>
        <p className="card-summary">{card.summary}</p>
        {card.context && <p className="card-context">{card.context}</p>}
        {card.kind === 'seeking' && card.keyDates && (
          <>
            <h3 className="card-subhead">{t('card.milestones')}</h3>
            <ol className="card-milestones">
              {card.keyDates.map((k) => (
                <li key={k.date + k.text}>
                  <span className="card-milestone-date">{formatDate(k.date)}</span>
                  <span>{k.text}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        {card.countryIds.length > 0 && (
          <CountryList ids={card.countryIds} date={card.date} label={t('card.countries')} onOpen={onOpenCountry} />
        )}
        <ul className="card-legend" aria-label={t('card.mapKey')}>
          {legend.map((k) => (
            <li key={k.label}>
              <span
                aria-hidden="true"
                className="card-swatch"
                style={{
                  background:
                    k.pattern === 'hatch'
                      ? `repeating-linear-gradient(45deg, ${k.swatch} 0 2px, var(--color-map-non-member) 2px 5px)`
                      : k.pattern === 'line'
                        ? `repeating-linear-gradient(90deg, ${k.swatch} 0 5px, transparent 5px 8px) center / 100% 2px no-repeat`
                        : k.swatch,
                }}
              />
              {k.label}
            </li>
          ))}
        </ul>
        {card.map?.note && <p className="card-note">{card.map.note}</p>}
        {hasMore(card) && (
          <button type="button" className="btn-ghost card-more" onClick={(e) => onMore(card, e.currentTarget)}>
            {t('card.more')}
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </article>
    </div>
  );
}
