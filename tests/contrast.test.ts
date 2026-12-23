// Contrast of the design tokens (brief, Accessibility → Colour): text at least 4.5:1; map
// shapes, borders, the focus outline and controls at least 3:1 against what surrounds them.
// Ratios use the WCAG 2.2 relative-luminance formula.
import { describe, expect, it } from 'vitest';
import tokens from '../src/styles/tokens.json';

const c = tokens.color as Record<string, string>;
const wave = tokens.wave as Record<string, string>;

function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const TEXT: [string, string][] = [
  ['text', 'base'], ['text', 'surface'], ['text', 'surface-raised'],
  ['text-muted', 'base'], ['text-muted', 'surface'], ['text-muted', 'surface-raised'],
  ['accent', 'base'], ['accent', 'surface'], ['accent', 'surface-raised'],
  ['on-accent', 'accent'], ['on-accent', 'accent-hover'],
];
// Graphical objects and controls, against what surrounds them.
const NON_TEXT: [string, string][] = [
  ['focus-ring', 'base'], ['focus-ring', 'surface'], ['focus-ring', 'surface-raised'],
  ['control-border', 'base'], ['control-border', 'surface'],
  // Map colours that carry meaning, against non-member land and against the ocean.
  ['map-member', 'map-non-member'], ['map-member', 'base'],
  ['accent', 'map-non-member'],
  ['map-soviet-bloc', 'map-non-member'], ['map-soviet-bloc', 'base'],
  ['map-allies-1945', 'map-non-member'], ['map-axis-1945', 'map-non-member'],
  ['map-seeking', 'map-non-member'], ['map-line', 'map-non-member'], ['map-line', 'base'],
  // Land against the ocean: the grey fill alone is 1.9:1, so a coastline carries the 3:1 edge.
  ['map-coast', 'base'],
  // Country borders drawn over coloured shapes.
  ['map-border', 'map-member'], ['map-border', 'accent'], ['map-border', 'map-soviet-bloc'],
];

describe('design token contrast (WCAG 2.2)', () => {
  for (const [fg, bg] of TEXT) {
    it(`text ${fg} on ${bg} ≥ 4.5:1`, () => expect(contrast(c[fg], c[bg])).toBeGreaterThanOrEqual(4.5));
  }
  for (const [fg, bg] of NON_TEXT) {
    it(`${fg} against ${bg} ≥ 3:1`, () => expect(contrast(c[fg], c[bg])).toBeGreaterThanOrEqual(3));
  }
  for (const [name, hex] of Object.entries(wave)) {
    it(`${name} against the dimmed non-member grey ≥ 3:1`, () => expect(contrast(hex, c['map-non-member-dim'])).toBeGreaterThanOrEqual(3));
    it(`${name} against the ocean ≥ 3:1`, () => expect(contrast(hex, c.base)).toBeGreaterThanOrEqual(3));
  }
});
