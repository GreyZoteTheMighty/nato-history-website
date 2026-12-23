import countriesData from '../data/countries.json';
import wavesData from '../data/waves.json';
import { t } from './strings';
import type { Country, Wave } from './types';

export const countries = countriesData as Country[];
export const waves = wavesData as Wave[];
const byId = new Map(countries.map((c) => [c.id, c]));

/** Occupied or disputed areas: drawn hatched, with a card of their own but no state. */
export const AREA_IDS = new Set(['crimea', 'donetsk', 'luhansk', 'abkhazia', 'south-ossetia', 'transnistria', 'n-cyprus']);

export function country(id: string): Country | undefined {
  return byId.get(id);
}

/** Visible name for a country id on a date. Germany is "West Germany" before reunification. */
export function nameOf(id: string, date: string, fallback?: string): string {
  if (id === 'deu' && date < '1990-10-03' && date >= '1949-05-23') return t('name.westGermany');
  return byId.get(id)?.name ?? fallback ?? id;
}

const EMPIRE_NAMES = {
  gbr: 'empire.gbr', fra: 'empire.fra', bel: 'empire.bel', nld: 'empire.nld', prt: 'empire.prt',
  esp: 'empire.esp', ita: 'empire.ita', jpn: 'empire.jpn',
} as const;

/** Name drawn on a country's colonies and other dependencies: "French Empire", or else the ruler's own name. */
export function empireName(ruler: string, date: string): string {
  return ruler in EMPIRE_NAMES ? t(EMPIRE_NAMES[ruler as keyof typeof EMPIRE_NAMES]) : nameOf(ruler, date);
}

/** Areas and territories whose card belongs under this country's card (countries.json `partOf`). */
export function areasOf(id: string): Country[] {
  return countries.filter((c) => c.partOf === id);
}

export function isMember(id: string, date: string): boolean {
  const c = byId.get(id);
  return !!c?.joined && c.joined <= date;
}

export function membersOn(date: string): Country[] {
  return countries.filter((c) => c.joined && c.joined <= date);
}

/** The most recent wave that had joined by this date. */
export function latestWave(date: string): Wave | undefined {
  return [...waves].reverse().find((w) => w.date <= date);
}
