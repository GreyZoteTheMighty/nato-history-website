import type { FillSpec } from '../components/MapStage';
import type { ShapeProps } from './mapData';
import { country, countries, waves } from './membership';
import { formatDate, t } from './strings';
import { color, waveColor } from './tokens';
import type { Wave } from './types';

/** Opacity of the waves that are not highlighted (design prototype: 0.22). */
const DIMMED = 0.22;

export const membersOfWave = (w: Wave) => countries.filter((c) => c.waveId === w.id);

/**
 * Waves map colouring: each member's main national territory in its wave's colour
 * (the 11 time-ordered wave tokens), everything else the dimmed grey. A highlighted
 * wave stays at full strength and the rest dim. With a chosen year, members that had
 * not yet joined stay grey.
 */
export function wavesFill(asOf: string, highlight: string | null) {
  return (s: ShapeProps): FillSpec => {
    if (s.kind !== 'state') return { fill: color('map-non-member-dim') };
    const c = country(s.id);
    const w = c?.waveId && c.joined && c.joined <= asOf ? waves.find((x) => x.id === c.waveId) : undefined;
    if (!w) return { fill: color('map-non-member-dim') };
    return { fill: waveColor(w.colorToken), opacity: highlight && highlight !== w.id ? DIMMED : 1 };
  };
}

export const waveLabel = (w: Wave) => `${w.date.slice(0, 4)} ${w.name}`;

export function wavesMapLabel(asOf: string, highlight: string | null): string {
  const parts = [t('waves.mapLabel', { year: asOf.slice(0, 4) })];
  const w = highlight ? waves.find((x) => x.id === highlight) : undefined;
  if (w) parts.push(t('waves.highlight', { wave: waveLabel(w) }));
  return parts.join('; ') + '.';
}

export const asOfLine = (date: string | null) => (date ? t('waves.asOf', { date: formatDate(date) }) : t('waves.all'));

/**
 * The waves map's camera focus as a card-shaped object, so the site and the no-overlap
 * test frame it the same way: every member, beside a card in the left slot.
 */
export const WAVES_FOCUS = {
  id: 'waves',
  kind: 'summary' as const,
  date: '9999-12-31',
  title: '',
  summary: '',
  countryIds: [] as string[],
  focus: countries.filter((c) => c.joined).map((c) => c.id),
  slot: 'left' as const,
  mapState: 'members-2026',
  sourceIds: [] as string[],
};
