import { range, short, title } from './cards';
import { random } from './look';
import type { SkinId, Survival } from './recipe';
import { skins } from './recipe';
import type { Week } from './week';

export type Palette = {
  a: string;
  b: string;
  soft: string;
  alt: string;
  lip: string;
  up: string;
  down: string;
};
export type Fonts = { sans: string; mono: string; num: string; hand: string };
export type Sticker = { text: string; tone: 'up' | 'down' | 'plain' };
export type Pen = CanvasRenderingContext2D;
export type Sheet = {
  id: string;
  name: string;
  paint: (g: Pen, p: Palette, f: Fonts, t: number) => void;
  stickers: Sticker[];
};

export function cascade(t: number, k: number, n: number, span = 0.3): number {
  return phase(t, (k * (1 - span)) / Math.max(1, n - 1), span);
}

export function phase(t: number, start: number, span = 0.45): number {
  const x = Math.min(1, Math.max(0, (t - start) / span));
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
}

export function counted(text: string, e: number): string {
  const hit = /^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/s.exec(text);
  if (!hit) {
    return text;
  }
  const [, lead = '', digitsText = '', tail = ''] = hit;
  const n = Number.parseFloat(digitsText.replace(/,/g, ''));
  if (!Number.isFinite(n)) {
    return text;
  }
  const digits = digitsText.split('.')[1]?.length ?? 0;
  const scaled = n * e;
  const shown = Math.abs(scaled) < 0.5 * 10 ** -digits ? 0 : scaled;
  const value = shown.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${lead}${value}${tail}`;
}

export function pop(g: Pen, at: { x: number; y: number; e: number }, draw: () => void): void {
  const back = 1 + 2.70158 * (at.e - 1) ** 3 + 1.70158 * (at.e - 1) ** 2;
  g.save();
  g.globalAlpha = Math.min(1, at.e * 2);
  g.translate(at.x, at.y);
  g.scale(back, back);
  g.translate(-at.x, -at.y);
  draw();
  g.restore();
}

export const size = { width: 768, height: 1024 };
const unit = size.width / 100;
export const tall = size.height / unit;

function channel(hex: string, at: number): number {
  return Number.parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);
}

export function mix(from: string, to: string, weight: number): string {
  const parts = [0, 1, 2].map((at) =>
    Math.round(channel(from, at) * weight + channel(to, at) * (1 - weight))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`;
}

export function palette(a: string, b: string): Palette {
  return {
    a,
    b,
    soft: mix(b, a, 0.7),
    alt: mix('#ffffff', b, 0.5),
    lip: mix(b, a, 0.45),
    up: '#19c37d',
    down: '#ff4d6d',
  };
}

export function skinPalette(skin: SkinId, night: boolean): Palette {
  const s = skins[skin];
  return night ? palette(s.night[0], s.night[1]) : palette(s.a, s.b);
}

export function invert(p: Palette): Palette {
  return palette(p.b, p.a);
}

export type Style = {
  size: number;
  family: string;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  spacing?: number;
  italic?: boolean;
  max?: number;
};

export const condensed = ', sans-serif';

function stretch(family: string): CanvasFontStretch {
  return family.endsWith(condensed) ? 'condensed' : 'normal';
}

export function write(g: Pen, text: string, x: number, y: number, style: Style): void {
  const tight = style.family.endsWith(condensed);
  const weight = style.weight ?? (tight ? 800 : 600);
  g.fontStretch = stretch(style.family);
  const font = (px: number): string =>
    `${style.italic ? 'italic ' : ''}${weight} ${px}px ${style.family}`;
  g.font = font(style.size);
  g.letterSpacing = `${style.spacing ?? 0}px`;
  const wide = style.max ? g.measureText(text).width : 0;
  if (style.max && wide > style.max) {
    g.font = font((style.size * style.max) / wide);
  }
  g.textAlign = style.align ?? 'left';
  g.fillStyle = style.color;
  g.fillText(text, x, y);
}

export type At = [number, number, CanvasTextAlign?];

export function label(g: Pen, f: Fonts, text: string, at: At, color: string): void {
  write(g, text.toLocaleUpperCase('en-US'), at[0], at[1], {
    size: 3.4,
    family: f.mono,
    color,
    spacing: 0.18,
    align: at[2],
  });
}

export function lines(g: Pen, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...out, line];
}

export function paragraph(g: Pen, text: string, box: [number, number, number], style: Style): void {
  const [x, y, width] = box;
  g.font = `${style.italic ? 'italic ' : ''}${style.weight ?? 600} ${style.size}px ${style.family}`;
  lines(g, text, width).forEach((line, k) => write(g, line, x, y + k * style.size * 1.4, style));
}

export function rounded(g: Pen, box: [number, number, number, number], r: number): void {
  g.beginPath();
  g.roundRect(box[0], box[1], box[2], box[3], r);
}

function note(g: Pen, p: Palette, f: Fonts, text: string): void {
  paragraph(g, text, [50, tall - 12, 80], {
    size: 3.8,
    family: f.sans,
    color: p.soft,
    align: 'center',
  });
}

export function empty(g: Pen, p: Palette, f: Fonts, text: string): void {
  g.setLineDash([2, 1.6]);
  g.lineWidth = 0.5;
  g.strokeStyle = p.soft;
  rounded(g, [11, 50, 78, 30], 3);
  g.stroke();
  g.setLineDash([]);
  paragraph(g, text, [50, 63, 66], {
    size: 3.8,
    family: f.sans,
    color: p.soft,
    align: 'center',
  });
}

function fit(g: Pen, text: string, f: Fonts, max: number, start: number): number {
  let px = start;
  g.font = `900 ${px}px ${f.sans}`;
  while (g.measureText(text).width > max && px > 4) {
    px -= 0.5;
    g.font = `900 ${px}px ${f.sans}`;
  }
  return px;
}

export function cover(name: string, wallet: string): Sheet['paint'] {
  return (g, p, f) => {
    label(g, f, 'Solana · week in review', [50, 14, 'center'], p.b);
    g.fillStyle = p.b;
    rounded(g, [30, 28, 40, 40], 8.8);
    g.fill();
    write(g, name.charAt(0).toLocaleUpperCase('en-US'), 50, 59, {
      size: 26,
      family: f.num,
      color: p.a,
      align: 'center',
    });
    const px = fit(g, name, f, 84, 10);
    write(g, name, 50, 90, {
      size: px,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
      spacing: -px * 0.04,
    });
    write(g, range(), 50, tall - 14, {
      size: 3.4,
      family: f.mono,
      color: p.b,
      align: 'center',
    });
    write(g, wallet ? `No. ${short(wallet)}` : 'guest', 50, tall - 8, {
      size: 3.4,
      family: f.mono,
      color: p.soft,
      align: 'center',
    });
  };
}

export function sign(value: number, digits = 1): string {
  return `${value > 0 ? '+' : ''}${value.toLocaleString('en-US', { maximumFractionDigits: digits })}`;
}

export function share(alive: number, total: number): number {
  return total ? Math.round((alive / total) * 100) : 0;
}

export function hue(p: Palette, value: number): string {
  return value < 0 ? p.down : p.up;
}

export function donut(
  g: Pen,
  p: Palette,
  at: { x: number; y: number; r: number; w: number },
  value: { share: number; color: string },
): void {
  g.lineCap = 'round';
  g.lineWidth = at.w;
  g.strokeStyle = mix(p.b, p.a, 0.14);
  g.beginPath();
  g.arc(at.x, at.y, at.r, 0, Math.PI * 2);
  g.stroke();
  const fill = g.createLinearGradient(at.x - at.r, at.y - at.r, at.x + at.r, at.y + at.r);
  fill.addColorStop(0, value.color);
  fill.addColorStop(1, p.alt);
  g.strokeStyle = fill;
  g.beginPath();
  g.arc(at.x, at.y, at.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, value.share));
  g.stroke();
  g.lineCap = 'butt';
}

function badge(g: Pen, p: Palette, f: Fonts, week: Week): void {
  const tile = g.createLinearGradient(32, 22, 68, 58);
  tile.addColorStop(0, p.b);
  tile.addColorStop(1, p.alt);
  g.fillStyle = tile;
  rounded(g, [32, 22, 36, 36], 10);
  g.fill();
  write(g, week.word.charAt(0).toLocaleUpperCase('en-US'), 50, 49, {
    size: 26,
    family: f.num,
    color: p.a,
    align: 'center',
  });
}

function figure(
  g: Pen,
  p: Palette,
  f: Fonts,
  at: number,
  item: { text: string; name: string; color: string },
): void {
  write(g, item.text, at, 118, {
    size: 10.5,
    family: f.num,
    color: item.color,
    align: 'center',
    max: 27,
  });
  label(g, f, item.name, [at, 124, 'center'], p.soft);
}

function figures(g: Pen, p: Palette, f: Fonts, week: Week, e: number): void {
  figure(g, p, f, 20, {
    text: `${sign(week.sol * e)}%`,
    name: 'SOL',
    color: hue(p, week.sol),
  });
  figure(g, p, f, 50, {
    text: `${sign(week.me * e)}%`,
    name: 'you',
    color: hue(p, week.me),
  });
  figure(g, p, f, 80, {
    text: `${Math.round(week.trades * e)}${week.more ? '+' : ''}`,
    name: 'trades',
    color: p.b,
  });
}

export function passport(week: Week | undefined, wallet: string): Sheet['paint'] {
  return (g, p, f, t) => {
    if (!week) {
      empty(g, p, f, 'Paste your wallet and your passport page appears here.');
      return;
    }
    pop(g, { x: 50, y: 40, e: phase(t, 0, 0.4) }, () => badge(g, p, f, week));
    g.globalAlpha = phase(t, 0.25, 0.3);
    const px = fit(g, title(week.word), f, 84, 15);
    write(g, title(week.word), 50, 78, {
      size: px,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
    });
    label(g, f, `${short(wallet)} · ${range()}`, [50, 86, 'center'], p.soft);
    paragraph(g, week.meaning, [50, 97, 70], {
      size: 3.9,
      family: f.sans,
      italic: true,
      color: p.b,
      align: 'center',
    });
    g.globalAlpha = 1;
    figures(g, p, f, week, phase(t, 0.35, 0.6));
  };
}

export function steps(week: Week): number[] {
  return week.days.map((value, k) => Math.round((value - (week.days[k - 1] ?? 0)) * 10) / 10);
}

export function weekday(k: number): string {
  const date = new Date(Date.now() - (6 - k) * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function stamp(
  g: Pen,
  p: Palette,
  f: Fonts,
  at: { x: number; y: number; turn: number },
  mark: { name: string; text: string; color: string; best: boolean },
): void {
  const radius = 13.4;
  g.save();
  g.translate(at.x, at.y);
  g.rotate((at.turn * Math.PI) / 180);
  if (mark.best) {
    g.globalAlpha = 0.14;
    g.fillStyle = mark.color;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  g.strokeStyle = mark.color;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(0, 0, radius, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 0.4;
  g.beginPath();
  g.arc(0, 0, radius + 1.1, 0, Math.PI * 2);
  g.stroke();
  label(g, f, mark.name, [0, -3.2, 'center'], mark.color);
  write(g, mark.text, 0, 4.6, {
    size: 9.4,
    family: f.num,
    color: mark.color,
    align: 'center',
  });
  if (mark.best) {
    label(g, f, 'best', [0, 8.2, 'center'], mark.color);
  }
  g.restore();
}

export function stamps(week: Week | undefined, wallet: string): Sheet['paint'] {
  return (g, p, f, t) => {
    if (!week || week.days.every((value) => value === 0)) {
      empty(g, p, f, 'A stamp needs a wallet and at least one trade this week.');
      return;
    }
    const list = [
      ...steps(week).map((step, k) => ({ name: weekday(k), step })),
      { name: 'week', step: week.days.at(-1) ?? 0 },
    ];
    list.forEach((item, k) => {
      const zero = item.step === 0 && k < 7;
      const at = { x: 19 + (k % 3) * 31, y: 34 + Math.floor(k / 3) * 33 };
      const e = cascade(t, k, list.length);
      const turn = Math.round((random(`${wallet}|${k}`) - 0.5) * 16);
      const mark = {
        name: item.name,
        text: zero ? '—' : sign(Math.round(item.step * e * 10) / 10),
        color: zero ? p.soft : hue(p, item.step),
        best: k === week.best && k < 7,
      };
      pop(g, { ...at, e }, () => stamp(g, p, f, { ...at, turn }, mark));
    });
    g.globalAlpha = phase(t, 0.7, 0.3);
    note(
      g,
      p,
      f,
      'Stamp: how your wallet moved against the market that day, in points. The last stamp is the week total.',
    );
  };
}

function bars(g: Pen, p: Palette, f: Fonts, survival: Survival, t: number): void {
  const groups = (survival.cohorts[0]?.groups ?? [])
    .filter((group) => group.total >= 5)
    .slice(0, 4);
  groups.forEach((group, k) => {
    const y = 80 + k * 9.5;
    const value = share(group.alive, group.total);
    const e = cascade(t, k, groups.length, 0.4);
    write(g, group.dex, 10, y, {
      size: 3.6,
      family: f.sans,
      weight: 800,
      color: p.b,
    });
    write(g, `${Math.round(value * e)}%`, 90, y, {
      size: 3.6,
      family: f.sans,
      weight: 800,
      color: p.b,
      align: 'right',
    });
    g.fillStyle = mix(p.b, p.a, 0.14);
    rounded(g, [10, y + 2, 80, 2.6], 1.3);
    g.fill();
    const fill = g.createLinearGradient(10, 0, 90, 0);
    fill.addColorStop(0, hue(p, value - 50));
    fill.addColorStop(1, p.alt);
    g.fillStyle = fill;
    rounded(g, [10, y + 2, Math.max(2.6, 0.8 * value * e), 2.6], 1.3);
    g.fill();
  });
}

export function survivalPage(survival: Survival | undefined): Sheet['paint'] {
  return (g, p, f, t) => {
    const filled = survival?.cohorts.filter((cohort) => cohort.total > 0) ?? [];
    if (!survival || filled.length === 0) {
      empty(g, p, f, 'Launch survival data did not arrive from CoinGecko just now.');
      return;
    }
    filled.slice(0, 2).forEach((cohort, k) => {
      const value = share(cohort.alive, cohort.total);
      const x = filled.length === 1 ? 50 : 27 + k * 46;
      const e = cascade(t, k, 2, 0.5);
      donut(
        g,
        p,
        { x, y: 40, r: 17, w: 5.5 },
        { share: (value / 100) * e, color: hue(p, value - 50) },
      );
      write(g, `${Math.round(value * e)}%`, x, 44, {
        size: 12,
        family: f.num,
        color: p.b,
        align: 'center',
      });
      label(g, f, `launched ${cohort.days}d ago`, [x, 66, 'center'], p.soft);
    });
    bars(g, p, f, survival, t);
    g.globalAlpha = phase(t, 0.7, 0.3);
    note(g, p, f, `Alive: pool reserve today ≥ $${survival.min.toLocaleString('en-US')}.`);
  };
}
