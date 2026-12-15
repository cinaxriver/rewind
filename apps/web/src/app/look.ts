import type { Week } from './week';

export const timing = {
  enter: 2.8,
  hold: 3,
  exit: 0.7,
  fade: 1.6,
  travel: 3,
  rise: 1,
  word: 0.1,
  count: 1.6,
  book: { cover: 3.5, page: 6.5, flip: 1.3, sticker: 1.4 },
  at: { tag: 0.2, hero: 0.5, visual: 1.1, caption: 1.7 },
};

export const spring = {
  tap: { type: 'spring', stiffness: 520, damping: 14 },
  enter: { type: 'spring', stiffness: 160, damping: 16 },
  flow: { type: 'spring', stiffness: 110, damping: 18 },
} as const;

export const ease = {
  out: [0.33, 1, 0.68, 1],
  soft: [0.4, 0, 0.2, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export function sceneTime(index: number): number {
  return (index === 0 ? 0 : timing.exit) + timing.enter + timing.hold;
}

export type Kind = 'dot' | 'ring' | 'pill' | 'star' | 'square';

const motifs: Record<string, Kind> = { watcher: 'ring', sniper: 'star', pedaler: 'pill' };
const idle = { me: 0, days: [0], trades: 8, word: '' };

export type Look = {
  kind: Kind;
  colors: string[];
  accent: string;
  flow: 1 | -1;
  speed: number;
  distortion: number;
  swirl: number;
};

export function random(seed: string): number {
  let h = 2166136261;
  for (const char of seed) {
    h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  }
  return (Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function hex(hue: number, saturation: number, light: number): string {
  const a = saturation * Math.min(light, 1 - light);
  const channel = (n: number): string => {
    const k = (n + hue / 30) % 12;
    const c = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

export function look(data: Week | null, wallet: string): Look {
  const { me, days, trades, word } = data ?? idle;
  const heat = clamp((me + 15) / 30);
  const intensity = clamp(trades / 60);
  const swing = clamp(Math.abs(me) / 20);
  const hue = (625 - heat * 245 + (random(wallet) - 0.5) * 16) % 360;
  const saturation = 0.55 + heat * 0.4;
  const light = 0.42 + heat * 0.16;
  return {
    kind: motifs[word] ?? 'dot',
    colors: [
      hex(hue, 0.6, 0.06 + heat * 0.05),
      hex((hue + 336) % 360, saturation, light),
      hex(hue, saturation, light),
      hex((hue + 24) % 360, saturation, light),
    ],
    accent: hex((hue + 8) % 360, 0.9, 0.8),
    flow: (days.at(-1) ?? 0) < 0 ? -1 : 1,
    speed: round(0.25 + intensity * 0.9),
    distortion: round(0.4 + swing * 0.6),
    swirl: round(0.2 + intensity * 0.6),
  };
}

export function camera(
  l: Look,
  step: number,
): { scale: number; rotate: number; x: string; y: string } {
  const reach = step * (0.6 + l.speed);
  return {
    scale: round(1 + reach * 0.03),
    rotate: round(l.flow * reach * 2),
    x: `${step % 2 === 0 ? -2 : 2}%`,
    y: `${round(-l.flow * reach * 0.8)}%`,
  };
}
