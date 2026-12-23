import { useMemo, useRef, useState } from 'react';
import { formatDate, t } from '../lib/strings';
import type { Card } from '../lib/types';

interface Props {
  cards: Card[];
  current: number;
  width: number;
  phone: boolean;
  onJump: (index: number) => void;
}

/** Card kinds that get a dot: the timeline proper. */
const ON_TIMELINE = new Set(['wave', 'event', 'structure', 'summit']);
const T0 = 1945;
const T1 = 2027;
/** Dots closer than this (px) share one button whose popover lists every card in the cluster. */
const CLUSTER_PX = 26;

const yearOf = (iso: string) => {
  const [y, m = '1', d = '1'] = iso.split('-');
  return Number(y) + (Number(m) - 1) / 12 + (Number(d) - 1) / 365;
};

/**
 * A thin bar on a true year scale, with decade ticks and a dot per card at its real date.
 * Hovering or focusing a dot shows its title; clicking jumps there. Crowded years keep
 * their true spacing, and one hover lists every card in the cluster.
 */
export function TimelineBar({ cards, current, width, phone, onJump }: Props) {
  const pad = phone ? 16 : 32;
  const x = (iso: string) => pad + ((yearOf(iso) - T0) / (T1 - T0)) * (width - 2 * pad);
  const [open, setOpen] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const clusters = useMemo(() => {
    const out: { x0: number; xs: number[]; items: { card: Card; index: number }[] }[] = [];
    cards.forEach((card, index) => {
      if (!ON_TIMELINE.has(card.kind)) return;
      const px = x(card.date);
      const last = out[out.length - 1];
      if (last && px - last.x0 < CLUSTER_PX) { last.items.push({ card, index }); last.xs.push(px); }
      else out.push({ x0: px, xs: [px], items: [{ card, index }] });
    });
    // A cluster's button sits at the mean of its dots, so neighbours can drift closer than
    // the start-to-start rule allows: merge until every pair of buttons is CLUSTER_PX apart.
    const centre = (c: (typeof out)[number]) => c.xs.reduce((a, b) => a + b, 0) / c.xs.length;
    for (let i = 1; i < out.length; ) {
      if (centre(out[i]) - centre(out[i - 1]) < CLUSTER_PX) {
        out[i - 1].items.push(...out[i].items);
        out[i - 1].xs.push(...out[i].xs);
        out.splice(i, 1);
        i = Math.max(1, i - 1);
      } else i++;
    }
    return out;
    // x depends only on width and pad
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, width, phone]);

  const ticks: number[] = [];
  for (let y = 1950; y <= 2020; y += phone ? 20 : 10) ticks.push(y);

  return (
    <nav className={phone ? 'timeline timeline--phone' : 'timeline'} aria-label={t('timeline.label')}>
      <div className="timeline-axis" aria-hidden="true" style={{ left: pad, right: pad }} />
      {ticks.map((y) => (
        <span key={y} className="timeline-tick" aria-hidden="true" style={{ left: x(`${y}`) }}>
          {y}
        </span>
      ))}
      <ol className="timeline-dots">
        {clusters.map((cl, ci) => {
          const cx = cl.xs.reduce((a, b) => a + b, 0) / cl.xs.length;
          const single = cl.items.length === 1;
          const isCurrent = cl.items.some((it) => it.index === current);
          const y0 = cl.items[0].card.date.slice(0, 4);
          const y1 = cl.items[cl.items.length - 1].card.date.slice(0, 4);
          const label = single
            ? t('timeline.dot', { date: formatDate(cl.items[0].card.date), title: cl.items[0].card.title })
            : t('timeline.cluster', { years: y0 === y1 ? y0 : `${y0}–${y1}`, n: cl.items.length });
          const popLeft = Math.max(8, Math.min(width - 296, cx - 144)) - cx;
          const popId = `timeline-pop-${ci}`;
          return (
            <li
              key={cl.items[0].card.id}
              className="timeline-item"
              style={{ left: cx }}
              onMouseEnter={() => setOpen(ci)}
              onMouseLeave={() => setOpen((o) => (o === ci ? null : o))}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen((o) => (o === ci ? null : o)); }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && open === ci) { e.stopPropagation(); setOpen(null); buttons.current[ci]?.focus(); }
              }}
            >
              <button
                ref={(el) => { buttons.current[ci] = el; }}
                type="button"
                className="timeline-dot"
                aria-label={label}
                aria-current={isCurrent ? 'true' : undefined}
                aria-expanded={single ? undefined : open === ci}
                aria-controls={single ? undefined : popId}
                onFocus={() => setOpen(ci)}
                // Hover or focus has usually opened a cluster before the click (a tap does both), so a
                // click only ever opens it. It closes with Escape, or when the pointer or focus leaves.
                onClick={() => (single ? onJump(cl.items[0].index) : setOpen(ci))}
              >
                <span />
              </button>
              {open === ci && (
                <div id={popId} className="timeline-pop" style={{ left: popLeft }} role={single ? 'tooltip' : undefined}>
                  {single ? (
                    <p>{label}</p>
                  ) : (
                    <ul>
                      {cl.items.map((it) => (
                        <li key={it.card.id}>
                          <button type="button" onClick={() => { setOpen(null); onJump(it.index); }}>
                            <span className="timeline-pop-date">{formatDate(it.card.date)}</span> {it.card.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
