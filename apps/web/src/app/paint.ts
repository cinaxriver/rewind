import { range, short, title } from './cards';
import { random } from './look';
import type { SkinId, Survival } from './recipe';
import { skins } from './recipe';
import type { Week } from './week';

export type Texture = 'dots' | 'lined' | 'grid' | 'kraft' | 'linen' | 'plain';

export type Palette = {
  texture: Texture;
  a: string;
  b: string;
  soft: string;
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
  paint: (g: Pen, p: Palette, f: Fonts) => void;
  stickers: Sticker[];
};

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

function palette(a: string, b: string, texture: Texture = 'dots'): Palette {
  return {
    texture,
    a,
    b,
    soft: mix(b, a, 0.6),
    lip: mix(b, a, 0.45),
    up: '#19c37d',
    down: '#ff4d6d',
  };
}

export function skinPalette(skin: SkinId, night: boolean): Palette {
  const s = skins[skin];
  return night ? palette(s.night[0], s.night[1], s.texture) : palette(s.a, s.b, s.texture);
}

export type Style = {
  size: number;
  family: string;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  spacing?: number;
  italic?: boolean;
};

export const condensed = ', sans-serif';

function stretch(family: string): CanvasFontStretch {
  return family.endsWith(condensed) ? 'condensed' : 'normal';
}

export function write(g: Pen, text: string, x: number, y: number, style: Style): void {
  const tight = style.family.endsWith(condensed);
  const weight = style.weight ?? (tight ? 800 : 400);
  g.fontStretch = stretch(style.family);
  g.font = `${style.italic ? 'italic ' : ''}${weight} ${style.size * (tight ? 0.8 : 1)}px ${style.family}`;
  g.letterSpacing = `${style.spacing ?? 0}px`;
  g.textAlign = style.align ?? 'left';
  g.fillStyle = style.color;
  g.fillText(text, x, y);
}

export type At = [number, number, CanvasTextAlign?];

export function label(g: Pen, f: Fonts, text: string, at: At, color: string): void {
  write(g, text.toLocaleUpperCase('en-US'), at[0], at[1], {
    size: 2.6,
    family: f.mono,
    color,
    spacing: 0.32,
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
  g.font = `${style.italic ? 'italic ' : ''}${style.weight ?? 400} ${style.size}px ${style.family}`;
  lines(g, text, width).forEach((line, k) => write(g, line, x, y + k * style.size * 1.4, style));
}

export function grain(g: Pen, color: string, count: number, alpha: number): void {
  let seed = 7;
  g.fillStyle = color;
  g.globalAlpha = alpha;
  for (let k = 0; k < count; k += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = (seed % 1000) / 10;
    seed = (seed * 16807) % 2147483647;
    g.fillRect(x, (seed % 1333) / 10, 0.28, 0.28);
  }
  g.globalAlpha = 1;
}

function dots(g: Pen, color: string): void {
  g.fillStyle = color;
  for (let y = 4; y < tall; y += 4) {
    for (let x = 4; x < 100; x += 4) {
      g.fillRect(x, y, 0.3, 0.3);
    }
  }
}

function rules(g: Pen, color: string, step: number, across: boolean): void {
  g.fillStyle = color;
  for (let y = step; y < tall; y += step) {
    g.fillRect(0, y, 100, 0.18);
  }
  for (let x = across ? step : 100; x < 100; x += step) {
    g.fillRect(x, 0, 0.18, tall);
  }
}

function margin(g: Pen, color: string): void {
  g.fillStyle = color;
  g.fillRect(13, 0, 0.3, tall);
  g.fillRect(13.9, 0, 0.15, tall);
}

function weave(g: Pen, color: string): void {
  g.fillStyle = color;
  for (let y = 0; y < tall; y += 0.9) {
    g.fillRect(0, y, 100, 0.12);
  }
  for (let x = 0; x < 100; x += 0.9) {
    g.fillRect(x, 0, 0.12, tall);
  }
}

function blotches(g: Pen, color: string): void {
  g.fillStyle = color;
  g.globalAlpha = 0.03;
  for (let k = 0; k < 40; k += 1) {
    const x = random(`bx${k}`) * 100;
    const y = random(`by${k}`) * tall;
    const r = 4 + random(`br${k}`) * 12;
    for (let step = 1; step <= 5; step += 1) {
      g.beginPath();
      g.arc(x, y, (r * step) / 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}

function surface(g: Pen, p: Palette): void {
  const ink = mix(p.b, p.a, 0.2);
  if (p.texture === 'dots') {
    dots(g, ink);
  }
  if (p.texture === 'lined') {
    rules(g, mix(p.b, p.a, 0.13), 5, false);
    margin(g, mix(p.down, p.a, 0.5));
  }
  if (p.texture === 'grid') {
    rules(g, mix(p.b, p.a, 0.1), 4, true);
  }
  if (p.texture === 'linen') {
    weave(g, mix(p.b, p.a, 0.07));
  }
  if (p.texture === 'kraft') {
    blotches(g, p.b);
    grain(g, p.b, 4000, 0.1);
  }
}

function fibers(g: Pen, color: string): void {
  g.strokeStyle = color;
  g.lineWidth = 0.12;
  g.globalAlpha = 0.16;
  for (let k = 0; k < 420; k += 1) {
    const x = random(`fx${k}`) * 100;
    const y = random(`fy${k}`) * tall;
    const turn = random(`fa${k}`) * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(turn) * 2.4, y + Math.sin(turn) * 2.4);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function vignette(g: Pen, color: string): void {
  const edge = g.createRadialGradient(50, tall / 2, 30, 50, tall / 2, 92);
  edge.addColorStop(0, 'rgb(0 0 0 / 0)');
  edge.addColorStop(1, color);
  g.fillStyle = edge;
  g.fillRect(0, 0, 100, tall);
  const spine = g.createLinearGradient(0, 0, 9, 0);
  spine.addColorStop(0, 'rgb(0 0 0 / 0.1)');
  spine.addColorStop(1, 'rgb(0 0 0 / 0)');
  g.fillStyle = spine;
  g.fillRect(0, 0, 9, tall);
}

function inset(g: Pen, p: Palette): void {
  g.strokeStyle = mix(p.b, p.a, 0.7);
  g.globalAlpha = 0.5;
  g.lineWidth = 0.25;
  g.strokeRect(2.2, 2.2, 95.6, tall - 4.4);
  g.globalAlpha = 1;
}

export function paper(g: Pen, p: Palette): void {
  g.fillStyle = p.a;
  g.fillRect(0, 0, 100, tall);
  grain(g, p.b, 5000, 0.07);
  fibers(g, p.b);
  surface(g, p);
  vignette(g, 'rgb(0 0 0 / 0.07)');
  inset(g, p);
}

function shrink(g: Pen, text: string, family: string, start: number): number {
  let px = start;
  g.fontStretch = stretch(family);
  g.letterSpacing = `${px * 0.4}px`;
  g.font = `400 ${px}px ${family}`;
  while (g.measureText(text).width > 82 && px > 4) {
    px -= 0.5;
    g.letterSpacing = `${px * 0.4}px`;
    g.font = `400 ${px}px ${family}`;
  }
  return px;
}

export function backPage(name: string): Sheet['paint'] {
  return (g, pal, f) => {
    paper(g, pal);
    g.fillStyle = mix(pal.b, pal.a, 0.14);
    for (let y = 40; y < tall - 12; y += 7) {
      g.fillRect(10, y, 80, 0.25);
    }
    write(g, name.toLocaleUpperCase('en-US'), 8, 28, {
      size: shrink(g, name.toLocaleUpperCase('en-US'), f.num, 15),
      family: f.num,
      color: pal.soft,
      spacing: 0.4,
    });
    label(g, f, 'rewind', [8, tall - 8], pal.soft);
  };
}

function head(g: Pen, p: Palette, f: Fonts, text: string, no: number): void {
  label(g, f, text, [8, 11], p.soft);
  label(g, f, `0${no}`, [92, 11, 'right'], p.soft);
}

export function rounded(g: Pen, box: [number, number, number, number], r: number): void {
  g.beginPath();
  g.roundRect(box[0], box[1], box[2], box[3], r);
}

function note(g: Pen, p: Palette, f: Fonts, text: string): void {
  paragraph(g, text, [8, tall - 14, 84], { size: 3, family: f.sans, color: p.soft });
}

export function empty(g: Pen, p: Palette, f: Fonts, text: string): void {
  g.setLineDash([2, 1.6]);
  g.lineWidth = 0.5;
  g.strokeStyle = p.soft;
  rounded(g, [11, 50, 78, 30], 3);
  g.stroke();
  g.setLineDash([]);
  paragraph(g, text, [50, 63, 66], { size: 3.8, family: f.sans, color: p.soft, align: 'center' });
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

function leather(g: Pen, p: Palette): void {
  for (let k = 0; k < 2600; k += 1) {
    const x = random(`lx${k}`) * 100;
    const y = random(`ly${k}`) * tall;
    const r = 0.5 + random(`lr${k}`) * 1.1;
    g.fillStyle = k % 2 ? p.a : '#000';
    g.globalAlpha = 0.05;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.7, random(`la${k}`) * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const spine = g.createLinearGradient(0, 0, 11, 0);
  spine.addColorStop(0, 'rgb(0 0 0 / 0.35)');
  spine.addColorStop(0.45, 'rgb(255 255 255 / 0.1)');
  spine.addColorStop(1, 'rgb(0 0 0 / 0)');
  g.fillStyle = spine;
  g.fillRect(0, 0, 11, tall);
}

function stitches(g: Pen, p: Palette): void {
  g.strokeStyle = mix(p.a, p.b, 0.45);
  g.lineWidth = 0.35;
  g.setLineDash([1.3, 1]);
  rounded(g, [4, 4, 92, tall - 8], 3);
  g.stroke();
  g.setLineDash([]);
}

export function cover(name: string, wallet: string): Sheet['paint'] {
  return (g, p, f) => {
    g.fillStyle = p.b;
    g.fillRect(0, 0, 100, tall);
    grain(g, p.a, 6000, 0.06);
    leather(g, p);
    stitches(g, p);
    label(g, f, 'Solana · traveler notebook', [8, 12], p.a);
    g.fillStyle = p.lip;
    rounded(g, [8, 26.6, 40, 40], 8.8);
    g.fill();
    g.fillStyle = p.a;
    rounded(g, [8, 25, 40, 40], 8.8);
    g.fill();
    write(g, name.charAt(0).toLocaleUpperCase('en-US'), 28, 56, {
      size: 26,
      family: f.num,
      color: p.b,
      align: 'center',
    });
    const px = fit(g, name, f, 84, 10);
    write(g, name, 8, 84, {
      size: px,
      family: f.sans,
      weight: 900,
      color: p.a,
      spacing: -px * 0.04,
    });
    write(g, range(), 8, tall - 8, { size: 2.8, family: f.mono, color: p.a });
    write(g, wallet ? `No. ${short(wallet)}` : 'guest', 92, tall - 8, {
      size: 2.8,
      family: f.mono,
      color: p.a,
      align: 'right',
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

function field(g: Pen, p: Palette, f: Fonts, text: [string, string], y: number): void {
  const [name, value] = text;
  label(g, f, name, [41, y], p.soft);
  write(g, value, 41, y + 5.2, { size: 4.4, family: f.sans, weight: 800, color: p.b });
}

function figure(
  g: Pen,
  p: Palette,
  f: Fonts,
  at: [number, CanvasTextAlign],
  item: { text: string; name: string; color: string },
): void {
  const { text, name, color } = item;
  write(g, text, at[0], 88, { size: 11, family: f.num, color, align: at[1] });
  label(g, f, name, [at[0], 93.5, at[1]], p.soft);
}

function figures(g: Pen, p: Palette, f: Fonts, week: Week): void {
  figure(g, p, f, [8, 'left'], {
    text: `${sign(week.sol)}%`,
    name: 'SOL',
    color: hue(p, week.sol),
  });
  figure(g, p, f, [50, 'center'], {
    text: `${sign(week.me)}%`,
    name: 'you',
    color: hue(p, week.me),
  });
  figure(g, p, f, [92, 'right'], {
    text: `${week.trades}${week.more ? '+' : ''}`,
    name: 'trade',
    color: p.b,
  });
}

function machine(g: Pen, p: Palette, f: Fonts, week: Week, wallet: string): void {
  const word = week.word
    .toLocaleUpperCase('en-US')
    .normalize('NFD')
    .replace(/[^A-Z]/g, '');
  const style = { size: 3, family: f.mono, color: p.b, spacing: 0.36 };
  write(g, `P<SOL<<${word}`.padEnd(30, '<'), 8, tall - 15, style);
  write(g, wallet.toUpperCase().slice(0, 30).padEnd(30, '<'), 8, tall - 10, style);
}

function photo(g: Pen, p: Palette, f: Fonts, week: Week): void {
  g.fillStyle = p.lip;
  rounded(g, [8, 19, 28, 35], 2);
  g.fill();
  g.fillStyle = p.b;
  rounded(g, [8, 17.6, 28, 35], 2);
  g.fill();
  write(g, week.word.charAt(0).toLocaleUpperCase('en-US'), 22, 43, {
    size: 24,
    family: f.num,
    color: p.a,
    align: 'center',
  });
}

export function passport(week: Week | undefined, wallet: string): Sheet['paint'] {
  return (g, p, f) => {
    paper(g, p);
    head(g, p, f, 'passport', 2);
    if (!week) {
      empty(g, p, f, 'Paste your wallet and your passport page appears here.');
      return;
    }
    photo(g, p, f, week);
    field(g, p, f, ['tip', title(week.word)], 20);
    field(g, p, f, ['wallet', short(wallet)], 31.5);
    field(g, p, f, ['week', range()], 43);
    paragraph(g, week.meaning, [8, 66, 84], {
      size: 3.8,
      family: f.sans,
      italic: true,
      color: p.b,
    });
    figures(g, p, f, week);
    machine(g, p, f, week, wallet);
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
  const radius = 11.6;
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
  g.lineWidth = 0.9;
  g.beginPath();
  g.arc(0, 0, radius, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 0.4;
  g.beginPath();
  g.arc(0, 0, radius + 1.1, 0, Math.PI * 2);
  g.stroke();
  label(g, f, mark.name, [0, -3.2, 'center'], mark.color);
  write(g, mark.text, 0, 4.2, { size: 8, family: f.num, color: mark.color, align: 'center' });
  if (mark.best) {
    label(g, f, 'best', [0, 8.2, 'center'], mark.color);
  }
  g.restore();
}

export function stamps(week: Week | undefined, wallet: string): Sheet['paint'] {
  return (g, p, f) => {
    paper(g, p);
    head(g, p, f, 'stamps', 3);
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
      stamp(
        g,
        p,
        f,
        {
          x: 20.5 + (k % 3) * 29.5,
          y: 32 + Math.floor(k / 3) * 30,
          turn: Math.round((random(`${wallet}|${k}`) - 0.5) * 16),
        },
        {
          name: item.name,
          text: zero ? '—' : sign(item.step),
          color: zero ? p.soft : hue(p, item.step),
          best: k === week.best && k < 7,
        },
      );
    });
    note(
      g,
      p,
      f,
      'Stamp: how your wallet moved against the market that day, in points. The last stamp is the week total.',
    );
  };
}

function bars(g: Pen, p: Palette, f: Fonts, survival: Survival): void {
  const groups = (survival.cohorts[0]?.groups ?? [])
    .filter((group) => group.total >= 5)
    .slice(0, 4);
  groups.forEach((group, k) => {
    const y = 62 + k * 13;
    const value = share(group.alive, group.total);
    write(g, group.dex, 8, y, { size: 3.4, family: f.sans, weight: 800, color: p.b });
    write(g, `${value}%`, 92, y, {
      size: 3.4,
      family: f.sans,
      weight: 800,
      color: p.b,
      align: 'right',
    });
    g.fillStyle = mix(p.b, p.a, 0.15);
    rounded(g, [8, y + 2, 84, 2.2], 1.1);
    g.fill();
    g.fillStyle = hue(p, value - 50);
    rounded(g, [8, y + 2, Math.max(2.2, 0.84 * value), 2.2], 1.1);
    g.fill();
  });
}

export function survivalPage(survival: Survival | undefined): Sheet['paint'] {
  return (g, p, f) => {
    paper(g, p);
    head(g, p, f, 'launches', 4);
    const filled = survival?.cohorts.filter((cohort) => cohort.total > 0) ?? [];
    if (!survival || filled.length === 0) {
      empty(g, p, f, 'Launch survival data did not arrive from CoinGecko just now.');
      return;
    }
    filled.forEach((cohort, k) => {
      const value = share(cohort.alive, cohort.total);
      write(g, `${value}%`, 8 + k * 46, 38, { size: 20, family: f.num, color: hue(p, value - 50) });
      label(g, f, `launched ${cohort.days}d ago`, [8 + k * 46, 44], p.soft);
      write(g, `${cohort.alive}/${cohort.total} alive`, 8 + k * 46, 49, {
        size: 3.2,
        family: f.sans,
        color: p.soft,
      });
    });
    bars(g, p, f, survival);
    note(
      g,
      p,
      f,
      `Alive: the pool’s reserve today is ≥ $${survival.min.toLocaleString('en-US')}. Launchpad is the exchange the pool sits on now.`,
    );
  };
}
