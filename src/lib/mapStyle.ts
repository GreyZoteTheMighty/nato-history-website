import type { FillSpec } from '../components/MapStage';
import type { ShapeProps, OverlayProps } from './mapData';
import { countries, country, isMember, membersOn, nameOf } from './membership';
import { listNames, t } from './strings';
import { color } from './tokens';
import type { Card, GroupFill } from './types';

/** The Warsaw Pact was signed on this date; before it the same shade is labelled "Soviet bloc". */
const WARSAW_PACT_SIGNED = '1955-05-14';

/** Countries a wave card shows as newly joined: its countries whose join date is the card's date. */
export function newlyJoined(card: Card): string[] {
  if (card.kind !== 'wave') return [];
  return card.countryIds.filter((id) => country(id)?.joined === card.date);
}

/** Countries a summit card shows as invited (from its second camera step): named, not yet members. */
export function invited(card: Card, step: number): string[] {
  if (card.kind !== 'summit' || !card.steps || step < 1) return [];
  const grouped = new Set((card.map?.groups ?? []).flatMap((g) => g.ids));
  return card.steps[1].filter((id) => country(id) && !isMember(id, card.date) && !grouped.has(id));
}

/** A seeking-membership card hatches its country. */
export function seeking(card: Card): string[] {
  return card.kind === 'seeking' ? card.countryIds.filter((id) => !isMember(id, card.date)) : [];
}

export function inSovietBloc(id: string, date: string): boolean {
  const b = country(id)?.sovietBloc;
  return !!b && b.from <= date && date < b.to;
}

const blocLabel = (date: string) => t(date < WARSAW_PACT_SIGNED ? 'legend.sovietBloc' : 'legend.warsawPact');

const GROUP_FILL: Record<GroupFill, FillSpec> = {
  allies: { fill: color('map-allies-1945') },
  axis: { fill: color('map-axis-1945') },
  bloc: { fill: color('map-soviet-bloc') },
  member: { fill: color('map-member') },
  seeking: { fill: 'hatch-seek' },
};

/**
 * Story colouring (brief, The map → Colours): members share one colour, the newly
 * joined wave is in the accent colour, invited countries are hatched in the accent,
 * countries seeking to join are hatched, the Soviet bloc / Warsaw Pact is a muted
 * second shade, everything else is neutral grey. A card's own map groups (the intro
 * maps) come first. Otherwise only main national territory (kind 'state') is coloured:
 * a colony or other dependency takes a map group only, by its own id or else by its
 * ruler's (the 1945 map, where colonies are joined into their ruler's empire).
 */
export function storyFill(card: Card, step: number) {
  const fresh = new Set(newlyJoined(card));
  const inv = new Set(invited(card, step));
  const seek = new Set(seeking(card));
  const groups = new Map<string, FillSpec>();
  for (const g of card.map?.groups ?? []) for (const id of g.ids) if (!groups.has(id)) groups.set(id, GROUP_FILL[g.fill]);
  return (s: ShapeProps): FillSpec => {
    if (s.kind !== 'state') return groups.get(s.id) ?? (s.owner ? groups.get(s.owner) : undefined) ?? { fill: color('map-non-member') };
    const g = groups.get(s.id);
    if (g) return g;
    if (fresh.has(s.id)) return { fill: color('accent') };
    if (isMember(s.id, card.date)) return { fill: color('map-member') };
    if (inv.has(s.id)) return { fill: 'hatch-invite' };
    if (seek.has(s.id)) return { fill: 'hatch-seek' };
    if (inSovietBloc(s.id, card.date)) return { fill: color('map-soviet-bloc') };
    return { fill: color('map-non-member') };
  };
}

export function overlayVisible(card: Card) {
  return (o: OverlayProps) => o.from <= card.date;
}

/** The map's text alternative, e.g. "Map, 1955: 15 members; West Germany newly joined." */
export function mapLabel(card: Card, step: number, set: 'world' | 'frame'): string {
  const year = card.date.slice(0, 4);
  const parts: string[] = [];
  const n = membersOn(card.date).length;
  // Before the founding there are no members to count: the map's groups describe it instead.
  if (n) parts.push(t('map.label', { year, n }));
  else parts.push(t(set === 'world' ? 'map.worldLabel' : 'map.plainLabel', { year }));
  for (const g of card.map?.groups ?? []) parts.push(g.label);
  const fresh = newlyJoined(card).map((id) => nameOf(id, card.date));
  if (fresh.length) parts.push(t('map.newlyJoined', { names: listNames(fresh) }));
  const inv = invited(card, step).map((id) => nameOf(id, card.date));
  if (inv.length) parts.push(t('map.invited', { names: listNames(inv) }));
  const seek = seeking(card).map((id) => nameOf(id, card.date));
  if (seek.length) parts.push(t('map.seeking', { names: listNames(seek) }));
  if (card.hostCity && step === 0) parts.push(t('map.hostCity', { name: card.hostCity.name }));
  for (const m of card.map?.markers ?? []) parts.push(t('map.marker', { name: m.name }));
  if (card.map?.line) parts.push(card.map.line.label);
  const blocGroup = card.map?.groups?.some((g) => g.fill === 'bloc');
  if (!blocGroup && n && countries.some((c) => inSovietBloc(c.id, card.date))) parts.push(t('map.blocShaded', { bloc: blocLabel(card.date) }));
  if (card.map?.note) parts.push(card.map.note);
  return parts.map((p) => p.replace(/\.$/, '')).join('; ') + '.';
}

export interface LegendItem {
  label: string;
  swatch: string;
  pattern?: 'hatch' | 'line';
}

const GROUP_SWATCH: Record<GroupFill, Pick<LegendItem, 'swatch' | 'pattern'>> = {
  allies: { swatch: color('map-allies-1945') },
  axis: { swatch: color('map-axis-1945') },
  bloc: { swatch: color('map-soviet-bloc') },
  member: { swatch: color('map-member') },
  seeking: { swatch: color('map-seeking'), pattern: 'hatch' },
};

/** The card's map key. Colour is never the only signal: every swatch is named. */
export function legendFor(card: Card, step: number, overlaysShown: boolean): LegendItem[] {
  const out: LegendItem[] = [];
  const blocGroup = card.map?.groups?.some((g) => g.fill === 'bloc');
  if (membersOn(card.date).length) {
    out.push({ label: t('legend.members', { n: membersOn(card.date).length }), swatch: color('map-member') });
    if (newlyJoined(card).length) out.push({ label: t('legend.newlyJoined'), swatch: color('accent') });
    if (invited(card, step).length) out.push({ label: t('legend.invited'), swatch: color('accent'), pattern: 'hatch' });
    if (seeking(card).length) out.push({ label: t('legend.seeking'), swatch: color('map-seeking'), pattern: 'hatch' });
    if (!blocGroup && countries.some((c) => inSovietBloc(c.id, card.date))) out.push({ label: blocLabel(card.date), swatch: color('map-soviet-bloc') });
  }
  for (const g of card.map?.groups ?? []) out.push({ label: g.label, ...GROUP_SWATCH[g.fill] });
  if (card.map?.line) out.push({ label: card.map.line.label, swatch: color('map-line'), pattern: 'line' });
  if (overlaysShown) out.push({ label: t('legend.disputed'), swatch: color('map-line'), pattern: 'hatch' });
  return out;
}
