import { range } from './cards';
import { random } from './look';
import {
  label,
  lines,
  mix,
  paragraph,
  phase,
  rounded,
  write,
  type Fonts,
  type Palette,
  type Pen,
  type Sheet,
} from './paint';
import type { Block, Data, Recipe } from './recipe';

export type Ctx = { data: Data; wallet: string; recipe: Recipe; code: string };
export type Paint = Sheet['paint'];
export type Of<T extends Block['type']> = Extract<Block, { type: T }>;
type Tone = NonNullable<Of<'title'>['tone']>;
type Spot = { x: number; y: number; r: number };

const tints: Record<Tone, (p: Palette) => string> = {
  brand: (p) => p.b,
  up: (p) => p.up,
  down: (p) => p.down,
  sun: () => '#FFC83D',
  sky: () => '#6EC1FF',
  lav: () => '#B49CFF',
  ink: () => '#1A191C',
};
const heights = { m: 9, l: 13, xl: 18 } as const;
const anchors = { left: 8, center: 50, right: 92 } as const;
const bars = { left: 8, center: 38, right: 68 } as const;
const cycle: Tone[] = ['sun', 'lav', 'sky'];
const turn = Math.PI / 180;

export function shade(tone: Tone | undefined, p: Palette, fallback: Tone): string {
  return tints[tone ?? fallback](p);
}

export function pick(value: string | undefined, fallback: string): string {
  return value === undefined || value === '' ? fallback : value;
}

export function seeded(seed: string): (k: number) => number {
  return (k) => random(`${seed}|${k}`);
}

function underline(g: Pen, color: string, at: [number, number]): void {
  g.fillStyle = color;
  rounded(g, [at[0], at[1], 24, 1.6], 0.8);
  g.fill();
}

export function title(block: Of<'title'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const color = shade(block.tone, p, 'brand');
    const size = heights[block.size ?? 'l'];
    const align = block.align ?? 'center';
    const x = anchors[align];
    const text = pick(block.text, ctx.recipe.title);
    g.font = `900 ${size}px ${f.sans}`;
    const end = 44 + (lines(g, text, 84).length - 1) * size * 1.4 + size * 0.3;
    const style = {
      size,
      family: f.sans,
      weight: 900,
      color,
      align,
      spacing: -size * 0.04,
    };
    paragraph(g, text, [x, 44, 84], style);
    if (block.underline !== false) {
      underline(g, color, [bars[align], end]);
    }
    const sub = { size: 4.2, family: f.sans, color: p.soft, align };
    paragraph(g, pick(block.sub, range()), [x, end + 9, 84], sub);
  };
}

export function strip(g: Pen, color: string, y: number): void {
  g.save();
  g.rotate(-0.05);
  g.globalAlpha = 0.75;
  g.fillStyle = color;
  g.fillRect(-7, y - 2.5, 14, 5);
  g.restore();
}

type Sticky = { x: number; y: number; w: number; h: number; turn: number };
type Look = {
  color: string;
  text: string;
  family: string;
  tape: string | null;
};

function sticky(g: Pen, at: Sticky, look: Look): void {
  g.save();
  g.translate(at.x + at.w / 2, at.y + at.h / 2);
  g.rotate(at.turn * turn);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  rounded(g, [-at.w / 2 + 0.8, -at.h / 2 + 1.2, at.w, at.h], 0.6);
  g.fill();
  g.fillStyle = look.color;
  rounded(g, [-at.w / 2, -at.h / 2, at.w, at.h], 0.6);
  g.fill();
  const style = { size: 7, family: look.family, color: '#2a2622' };
  paragraph(g, look.text, [-at.w / 2 + 4, -at.h / 2 + 11, at.w - 8], style);
  if (look.tape) {
    strip(g, look.tape, -at.h / 2);
  }
  g.restore();
}

function fallbackNote(data: Data): string {
  return data.week
    ? `you made ${data.week.trades} trades this week`
    : 'remember: connect a wallet first';
}

export function note(block: Of<'note'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const texts = block.items?.length ? block.items : [pick(block.text, fallbackNote(ctx.data))];
    const family = block.font === 'mono' ? f.mono : f.hand;
    texts.slice(0, 3).forEach((text, k) => {
      const color = mix(shade(block.tone ?? cycle[k % 3], p, 'sun'), '#ffffff', 0.7);
      const at = {
        x: 12 + (k % 2) * 22,
        y: 22 + k * 36,
        w: 56,
        h: 34,
        turn: (block.angle ?? -4) + (k % 2) * 7,
      };
      sticky(g, at, {
        color,
        text,
        family,
        tape: block.tape === false ? null : p.soft,
      });
    });
  };
}

export function barcode(
  g: Pen,
  color: string,
  seed: string,
  box: [number, number, number, number],
): void {
  const roll = seeded(seed);
  g.fillStyle = color;
  let x = box[0];
  for (let k = 0; x < box[0] + box[2]; k += 1) {
    const width = 0.4 + roll(k) * 1.4;
    g.fillRect(x, box[1], width, box[3]);
    x += width + 0.5 + roll(k + 90) * 0.8;
  }
}

function notches(g: Pen, p: Palette): void {
  g.fillStyle = p.a;
  for (const x of [8, 92]) {
    g.beginPath();
    g.arc(x, 55, 4, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = p.a;
  g.lineWidth = 0.4;
  g.setLineDash([1.2, 1.2]);
  g.beginPath();
  g.moveTo(70, 31);
  g.lineTo(70, 79);
  g.stroke();
  g.setLineDash([]);
}

export function ticket(block: Of<'ticket'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const color = shade(block.tone, p, 'brand');
    g.fillStyle = color;
    rounded(g, [8, 28, 84, 54], 3);
    g.fill();
    notches(g, p);
    const [from = 'wallet', to = 'market'] = block.items ?? [];
    label(g, f, 'rewind ticket', [14, 36], p.a);
    const name = { size: 7, family: f.sans, weight: 900, color: p.a };
    paragraph(g, pick(block.text, ctx.recipe.title), [14, 50, 52], name);
    const route = { size: 3.6, family: f.mono, color: p.a };
    write(g, `${from} → ${to}`, 14, 70, route);
    write(g, pick(block.sub, range()), 14, 76, route);
    g.save();
    g.translate(81, 55);
    g.rotate(-Math.PI / 2);
    write(g, ctx.code, 0, 1, {
      ...route,
      size: 4,
      align: 'center',
      spacing: 0.6,
    });
    g.restore();
    barcode(g, color, ctx.code, [8, 90, 84, 14]);
  };
}

function outline(g: Pen, shape: 'star' | 'circle' | 'shield', at: Spot): void {
  g.beginPath();
  if (shape === 'circle') {
    g.arc(at.x, at.y, at.r, 0, Math.PI * 2);
    return;
  }
  if (shape === 'shield') {
    g.moveTo(at.x - at.r * 0.85, at.y - at.r * 0.8);
    g.lineTo(at.x + at.r * 0.85, at.y - at.r * 0.8);
    g.quadraticCurveTo(at.x + at.r * 0.95, at.y + at.r * 0.55, at.x, at.y + at.r);
    g.quadraticCurveTo(
      at.x - at.r * 0.95,
      at.y + at.r * 0.55,
      at.x - at.r * 0.85,
      at.y - at.r * 0.8,
    );
    return;
  }
  for (let k = 0; k < 28; k += 1) {
    const angle = (k / 28) * Math.PI * 2 - Math.PI / 2;
    const reach = at.r * (k % 2 ? 0.88 : 1);
    g.lineTo(at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach);
  }
  g.closePath();
}

function ribbons(g: Pen, color: string): void {
  g.fillStyle = mix(color, '#000000', 0.8);
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(50 + side * 6, 70);
    g.lineTo(50 + side * 19, 70);
    g.lineTo(50 + side * 22, 100);
    g.lineTo(50 + side * 13, 94);
    g.lineTo(50 + side * 4, 100);
    g.closePath();
    g.fill();
  }
}

export function badge(block: Of<'badge'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const color = shade(block.tone, p, 'sun');
    const at = { x: 50, y: 56, r: 26 };
    if (block.ribbon !== false) {
      ribbons(g, color);
    }
    outline(g, block.shape ?? 'star', at);
    const sheen = g.createLinearGradient(at.x - at.r, at.y - at.r, at.x + at.r, at.y + at.r);
    sheen.addColorStop(0, p.alt);
    sheen.addColorStop(0.5, color);
    sheen.addColorStop(1, mix(color, '#000000', 0.7));
    g.fillStyle = sheen;
    g.fill();
    outline(g, 'circle', { ...at, r: 19 });
    g.strokeStyle = mix('#ffffff', color, 0.6);
    g.lineWidth = 0.7;
    g.stroke();
    const text = pick(block.text, ctx.recipe.title.slice(0, 8));
    write(g, text.toLocaleUpperCase('en-US'), 50, 62, {
      size: 13,
      family: f.num,
      color: '#1A191C',
      align: 'center',
      max: 80,
    });
    label(g, f, pick(block.sub, 'this week'), [50, 112, 'center'], p.soft);
  };
}

function quoteSize(text: string): number {
  if (text.length < 40) {
    return 9;
  }
  return text.length < 80 ? 6.4 : 5;
}

function fallbackQuote(data: Data): string {
  return data.week?.meaning ?? 'This week you wrote your own notebook.';
}

export function quote(block: Of<'quote'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const color = shade(block.tone, p, 'brand');
    const right = block.align === 'right';
    g.fillStyle = color;
    rounded(g, [8, 32, 84, 62], 7);
    g.fill();
    g.beginPath();
    g.moveTo(right ? 68 : 18, 93);
    g.lineTo(right ? 80 : 30, 93);
    g.lineTo(right ? 78 : 20, 108);
    g.fill();
    const text = pick(block.text, fallbackQuote(ctx.data));
    const size = quoteSize(text);
    const typed = text.slice(0, Math.ceil(text.length * phase(t, 0.45, 0.5)));
    write(g, '“', 14, 56, { size: 30, family: f.num, color: p.a });
    paragraph(g, typed, [16, 62, 68], {
      size,
      family: f.sans,
      weight: 800,
      color: p.a,
    });
    write(g, `— ${pick(block.sub, 'rewind')}`, right ? 80 : 20, 120, {
      size: 4.4,
      family: f.mono,
      color: p.soft,
      align: right ? 'right' : 'left',
    });
  };
}

function scene(g: Pen, tint: string, shape: 'square' | 'circle'): void {
  const sky = g.createLinearGradient(0, -34, 0, 20);
  sky.addColorStop(0, tint);
  sky.addColorStop(1, mix(tint, '#ffffff', 0.35));
  g.fillStyle = sky;
  g.fillRect(-28, -34, 56, 54);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath();
  if (shape === 'circle') {
    g.arc(10, -14, 8, 0, Math.PI * 2);
  } else {
    g.rect(2, -22, 14, 14);
  }
  g.fill();
  g.fillStyle = mix(tint, '#000000', 0.7);
  g.beginPath();
  g.moveTo(-28, 20);
  g.lineTo(-10, -6);
  g.lineTo(4, 20);
  g.lineTo(14, 8);
  g.lineTo(28, 20);
  g.fill();
}

export function polaroid(block: Of<'polaroid'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    g.save();
    g.translate(50, 62);
    g.rotate((block.angle ?? -4) * turn);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    rounded(g, [-31, -37, 64, 78], 1);
    g.fill();
    g.fillStyle = '#fffdf8';
    rounded(g, [-32, -38, 64, 78], 1);
    g.fill();
    scene(g, shade(block.tone, p, 'sky'), block.shape ?? 'circle');
    const caption = pick(block.text, ctx.data.week?.word ?? 'this week');
    write(g, caption, 0, 32, {
      size: 8,
      family: f.hand,
      color: '#2a2622',
      align: 'center',
    });
    if (block.tape !== false) {
      strip(g, p.soft, -38);
    }
    g.restore();
  };
}

function cells(g: Pen, color: string, seed: string, box: [number, number, number]): void {
  const roll = seeded(seed);
  const n = 21;
  const cell = box[2] / n;
  g.fillStyle = color;
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const corner7 = (col < 8 || col > 12) && (row < 8 || row > 12) && (col < 8 || row < 8);
      if (!corner7 && roll(row * n + col) > 0.52) {
        g.fillRect(box[0] + col * cell, box[1] + row * cell, cell, cell);
      }
    }
  }
}

function finders(g: Pen, color: string, p: Palette, box: [number, number, number]): void {
  const cell = box[2] / 21;
  for (const [cx, cy] of [
    [0, 0],
    [14, 0],
    [0, 14],
  ] as const) {
    const x = box[0] + cx * cell;
    const y = box[1] + cy * cell;
    g.fillStyle = color;
    g.fillRect(x, y, cell * 7, cell * 7);
    g.fillStyle = p.a;
    g.fillRect(x + cell, y + cell, cell * 5, cell * 5);
    g.fillStyle = color;
    g.fillRect(x + cell * 2, y + cell * 2, cell * 3, cell * 3);
  }
}

export function code(block: Of<'code'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const color = shade(block.tone, p, 'brand');
    const text = pick(block.text, ctx.code);
    if (block.kind === 'bars') {
      barcode(g, color, `${ctx.code}${text}`, [14, 40, 72, 40]);
    } else {
      cells(g, color, `${ctx.code}${text}`, [20, 30, 60]);
      finders(g, color, p, [20, 30, 60]);
    }
    write(g, text, 50, 100, {
      size: 5,
      family: f.mono,
      color,
      align: 'center',
      spacing: 0.8,
    });
    label(g, f, pick(block.sub, 'scan the recipe'), [50, 108, 'center'], p.soft);
  };
}

type Mark = { x: number; y: number; r: number; turn: number };

function inkShape(g: Pen, shape: Of<'stamp'>['shape'], r: number): void {
  if (shape === 'rect') {
    rounded(g, [-r * 1.3, -r * 0.8, r * 2.6, r * 1.6], 1.4);
  } else if (shape === 'ticket') {
    rounded(g, [-r * 1.3, -r * 0.7, r * 2.6, r * 1.4], r * 0.5);
  } else {
    outline(g, shape === 'star' ? 'star' : 'circle', { x: 0, y: 0, r });
  }
}

function wear(g: Pen, at: Mark, level: number): void {
  const roll = seeded(`wear${at.x}`);
  g.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < level * 420; k += 1) {
    g.globalAlpha = 0.9;
    g.fillRect(
      (roll(k) - 0.5) * at.r * 3,
      (roll(k + 500) - 0.5) * at.r * 2.2,
      0.5 + roll(k + 900) * 1.4,
      0.4,
    );
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

function pressed(
  g: Pen,
  p: Palette,
  f: Fonts,
  at: Mark,
): (spec: Of<'stamp'>, color: string) => void {
  return (spec, color) => {
    g.save();
    g.translate(at.x, at.y);
    g.rotate(at.turn * turn);
    g.strokeStyle = color;
    g.lineWidth = 1;
    inkShape(g, spec.shape, at.r);
    g.stroke();
    g.lineWidth = 0.4;
    g.scale(0.88, 0.88);
    inkShape(g, spec.shape, at.r);
    g.stroke();
    g.scale(1 / 0.88, 1 / 0.88);
    const text = pick(spec.text, 'APPROVED').toLocaleUpperCase('en-US');
    write(g, text, 0, at.r * 0.18, {
      size: Math.min(at.r * 0.5, (at.r * 2.7) / Math.max(text.length, 1)),
      family: f.num,
      color,
      align: 'center',
      spacing: 0.5,
    });
    const sub = pick(spec.sub, range()).toLocaleUpperCase('en-US');
    write(g, sub, 0, at.r * 0.62, {
      size: Math.min(2.6, (at.r * 1.5) / (sub.length * 0.6)),
      family: f.mono,
      color,
      align: 'center',
      spacing: 0.1,
    });
    wear(g, at, spec.wear ?? 0.25);
    g.restore();
  };
}

const radii: Record<number, number> = { 1: 27, 2: 21, 3: 17 };
const spots: Record<number, [number, number][]> = {
  1: [[50, 62]],
  2: [
    [36, 46],
    [64, 90],
  ],
  3: [
    [30, 40],
    [68, 66],
    [36, 100],
  ],
};

export function stamp(block: Of<'stamp'>): Paint {
  return (g, p, f) => {
    const count = block.count ?? 1;
    const color = shade(block.tone, p, 'brand');
    (spots[count] ?? spots[1] ?? []).forEach(([x, y], k) => {
      const at = {
        x,
        y,
        r: radii[count] ?? 17,
        turn: (block.angle ?? -12) + k * 9,
      };
      pressed(g, p, f, at)(block, color);
    });
  };
}
