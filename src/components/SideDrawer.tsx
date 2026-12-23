import { useEffect, useRef } from 'react';
import { AREA_IDS, areasOf, country, nameOf, waves } from '../lib/membership';
import { formatDate, t } from '../lib/strings';
import { waveColor } from '../lib/tokens';
import type { Box } from '../lib/projection';
import type { Card } from '../lib/types';
import { CountryList } from './CountryList';
import { SourceLinks } from './SourceLinks';

export type DrawerContent =
  | { type: 'card'; card: Card }
  | { type: 'country'; id: string; date: string };

interface Props {
  content: DrawerContent;
  box: Box;
  phone: boolean;
  onClose: () => void;
  /** Opens another country or area card in the drawer (the areas listed on a country's card). */
  onOpenCountry: (id: string) => void;
}

/**
 * The side drawer: a card's More content, or a country's history card (the same card
 * wherever it is opened). A dialog: focus moves in, Tab stays inside, Escape closes it,
 * and the caller returns focus to what opened it.
 */
export function SideDrawer({ content, box, phone, onClose, onOpenCountry }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const key = content.type === 'card' ? content.card.id : content.id;

  // Focus moves into the drawer each time it opens or its content changes.
  useEffect(() => {
    closeRef.current?.focus();
  }, [key]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const f = [...ref.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const [[x0, y0], [x1, y1]] = box;
  return (
    <div
      ref={ref}
      className={phone ? 'drawer drawer--phone' : 'drawer'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onKeyDown={onKeyDown}
      style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }}
    >
      <div className="drawer-bar">
        <button ref={closeRef} type="button" className="drawer-close" aria-label={t('drawer.close')} onClick={onClose}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {content.type === 'card' ? <CardMore card={content.card} /> : <CountryCard id={content.id} date={content.date} onOpenCountry={onOpenCountry} />}
    </div>
  );
}

function CardMore({ card }: { card: Card }) {
  return (
    <article className="drawer-body">
      <p className="drawer-kicker">{card.heading ?? formatDate(card.date)}</p>
      <h2 id="drawer-title" className="drawer-title">{card.title}</h2>
      {card.body && <p>{card.body}</p>}
      {card.contested && (
        <section aria-labelledby="drawer-contested">
          <h3 id="drawer-contested">{t('drawer.contested')}</h3>
          {card.contested.map((v) => (
            <p key={v.label} className="drawer-viewpoint">
              <strong>{v.label}</strong> {v.text}
            </p>
          ))}
        </section>
      )}
      {card.kind !== 'seeking' && card.keyDates && card.keyDates.length > 0 && (
        <section aria-labelledby="drawer-dates">
          <h3 id="drawer-dates">{t('drawer.keyDates')}</h3>
          <DateList items={card.keyDates} />
        </section>
      )}
      <SourceList ids={[...card.sourceIds, ...(card.contested ?? []).flatMap((v) => v.sourceIds)]} />
    </article>
  );
}

function CountryCard({ id, date, onOpenCountry }: { id: string; date: string; onOpenCountry: (id: string) => void }) {
  const c = country(id);
  const name = nameOf(id, date);
  const wave = c?.waveId ? waves.find((w) => w.id === c.waveId) : undefined;
  const area = AREA_IDS.has(id);
  const areas = areasOf(id);
  return (
    <article className="drawer-body">
      <p className="drawer-kicker">{t(area ? 'drawer.areaKind' : 'drawer.countryKicker')}</p>
      <h2 id="drawer-title" className="drawer-title">{name}</h2>
      {c?.joined && wave ? (
        <ul className="drawer-facts">
          <li>{t('drawer.joined', { date: formatDate(c.joined) })}</li>
          <li>
            <span aria-hidden="true" className="card-swatch" style={{ background: waveColor(wave.colorToken) }} />
            {t('drawer.wave', { name: `${wave.date.slice(0, 4)} ${wave.name}` })}
          </li>
        </ul>
      ) : (
        !area && <p className="drawer-facts-plain">{t('drawer.notMember')}</p>
      )}
      {c?.note && <p>{c.note}</p>}
      {/* The keyboard route to the areas a country's note refers to (they have no card of their own). */}
      {areas.length > 0 && (
        <CountryList ids={areas.map((a) => a.id)} date={date} label={t('drawer.areas')} onOpen={(a) => onOpenCountry(a)} />
      )}
      {/* Brief: until a history passes the fact-check, the card shows only the join date and wave. */}
      {c?.history && <p>{c.history}</p>}
      {c?.keyEvents && c.keyEvents.length > 0 && (
        <section aria-labelledby="drawer-events">
          <h3 id="drawer-events">{t('drawer.keyEvents')}</h3>
          <DateList items={c.keyEvents} />
        </section>
      )}
      {c && <SourceList ids={[...c.sourceIds, ...(c.keyEvents ?? []).flatMap((e) => e.sourceIds)]} />}
    </article>
  );
}

function DateList({ items }: { items: { date: string; text: string }[] }) {
  return (
    <ol className="card-milestones">
      {items.map((k) => (
        <li key={k.date + k.text}>
          <span className="card-milestone-date">{formatDate(k.date)}</span>
          <span>{k.text}</span>
        </li>
      ))}
    </ol>
  );
}

function SourceList({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <section aria-labelledby="drawer-sources">
      <h3 id="drawer-sources">{t('drawer.sources')}</h3>
      <SourceLinks ids={ids} />
    </section>
  );
}
