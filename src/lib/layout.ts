import { tokens } from './tokens';
import type { Box } from './projection';
import type { Slot } from './types';

const L = tokens.layout;

export interface StoryLayout {
  phone: boolean;
  /** The slot actually used: phones always use 'bottom'. */
  slot: Slot;
  header: number;
  timeline: number;
  /** The rectangle the card is confined to (screen px). The card's rendered box never leaves it. */
  slotBox: Box;
  cardWidth: number;
  cardMaxHeight: number;
  /** The part of the screen the card leaves free: the camera fits the focus in here. */
  free: Box;
  padding: number;
  /** The side drawer's box when it is open (phones: the whole screen). */
  drawerBox?: Box;
  /** True when the open drawer leaves no room for the card: it is hidden and the map uses the space. */
  cardHidden: boolean;
}

/** With the drawer open, a side card is hidden when it would leave the map less than this. */
const MIN_MAP_BESIDE_DRAWER = 360;

/**
 * Where a card sits and what it leaves free, for a screen size and slot.
 * Placement rule from the brief: the card sits in its hand-chosen slot; the camera
 * is fitted to the focus inside the free area. Pure, so the no-overlap test runs
 * the same code the site does.
 */
export function storyLayout(w: number, h: number, slot: Slot, chrome = true, drawer = false): StoryLayout {
  const base = cardLayout(w, h, slot, chrome);
  if (!drawer) return base;
  if (base.phone) return { ...base, drawerBox: [[0, 0], [w, h]], cardHidden: true };
  // The drawer slides in from the right; the camera re-fits the focus into what is left.
  const dw = Math.min(L.drawerMax, Math.round(w * L.drawerShare));
  const drawerBox: Box = [[w - dw, base.header], [w, h]];
  const leftOver = w - dw - base.free[0][0];
  const hidden = boxesIntersect(base.slotBox, drawerBox) || (base.slot === 'left' && leftOver < MIN_MAP_BESIDE_DRAWER);
  const free: Box = hidden
    ? [[0, base.header], [w - dw, h - base.timeline]]
    : [base.free[0], [Math.min(base.free[1][0], w - dw), base.free[1][1]]];
  return { ...base, drawerBox, cardHidden: hidden, free };
}

function cardLayout(w: number, h: number, slot: Slot, chrome: boolean): StoryLayout {
  const phone = w < L.phoneBreak;
  const header = chrome ? L.header : 0;
  const timeline = chrome ? (phone ? L.timelinePhone : L.timeline) : 0;
  const m = L.cardMargin;
  const used: Slot = phone ? 'bottom' : slot;

  if (phone) {
    const inset = tokens.space['1'];
    const sheet = Math.min(Math.round(h * L.phoneSheetShare), L.phoneSheetMax);
    const y1 = h - timeline - inset;
    return {
      phone, slot: used, header, timeline,
      slotBox: [[inset, y1 - sheet], [w - inset, y1]],
      cardWidth: w - 2 * inset,
      cardMaxHeight: sheet,
      free: [[0, header], [w, y1 - sheet]],
      padding: L.cameraPaddingPhone,
      cardHidden: false,
    };
  }

  const side = Math.round(Math.max(L.sideCardMin, Math.min(L.sideCardMax, w * L.sideCardShare)));
  const top = header + m;
  const bottom = h - timeline - m;
  const tbWidth = Math.min(L.topBottomMaxWidth, w - 2 * m);
  const tbX0 = Math.round((w - tbWidth) / 2);
  const base = { phone, slot: used, header, timeline, padding: L.cameraPadding, cardHidden: false };

  switch (used) {
    case 'left':
      return { ...base, slotBox: [[m, top], [m + side, bottom]], cardWidth: side, cardMaxHeight: bottom - top, free: [[m + side, header], [w, h - timeline]] };
    case 'right':
      return { ...base, slotBox: [[w - m - side, top], [w - m, bottom]], cardWidth: side, cardMaxHeight: bottom - top, free: [[0, header], [w - m - side, h - timeline]] };
    case 'top':
      return { ...base, slotBox: [[tbX0, top], [tbX0 + tbWidth, top + L.topBottomReserve]], cardWidth: tbWidth, cardMaxHeight: L.topBottomReserve, free: [[0, top + L.topBottomReserve], [w, h - timeline]] };
    case 'bottom':
      return { ...base, slotBox: [[tbX0, bottom - L.topBottomReserve], [tbX0 + tbWidth, bottom]], cardWidth: tbWidth, cardMaxHeight: L.topBottomReserve, free: [[0, header], [w, bottom - L.topBottomReserve]] };
  }
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return a[0][0] < b[1][0] && b[0][0] < a[1][0] && a[0][1] < b[1][1] && b[0][1] < a[1][1];
}
