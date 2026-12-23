import raw from '../styles/tokens.json';

export const tokens = raw;
export type ColorToken = keyof typeof raw.color;
export type WaveToken = keyof typeof raw.wave;

export const color = (name: ColorToken): string => raw.color[name];
export const waveColor = (name: string): string => {
  const c = (raw.wave as Record<string, string>)[name];
  if (!c) throw new Error(`Unknown wave colour token: ${name}`);
  return c;
};

/** Writes every colour, font and motion token to :root as a CSS custom property. */
export function installCssTokens(root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(raw.color)) root.style.setProperty(`--color-${k}`, v);
  for (const [k, v] of Object.entries(raw.wave)) root.style.setProperty(`--${k}`, v);
  for (const [k, v] of Object.entries(raw.font)) root.style.setProperty(`--font-${k}`, v);
  for (const [k, v] of Object.entries(raw.space)) root.style.setProperty(`--space-${k}`, `${v}px`);
  root.style.setProperty('--motion-camera', `${raw.motion.camera}ms`);
  root.style.setProperty('--motion-camera-ease', raw.motion.cameraEase);
  root.style.setProperty('--motion-fill', `${raw.motion.fill}ms`);
  root.style.setProperty('--motion-drawer', `${raw.motion.drawer}ms`);
  root.style.setProperty('--motion-layer-fade', `${raw.motion.layerFade}ms`);
}
