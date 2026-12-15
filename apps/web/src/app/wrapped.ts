import { pick, seeded, shade, type Ctx, type Of, type Paint } from './blocks';
import { pairs } from './extras';
import {
  counted,
  label,
  mix,
  cascade,
  phase,
  pop,
  rounded,
  tall,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';

type Box = [number, number, number, number];

function visa(g: Pen, p: Palette, f: Fonts, box: Box, spec: [string, string, string]): void {
  const [x, y, w, h] = box;
  const tone = g.createLinearGradient(x, y, x + w, y + h);
  tone.addColorStop(0, mix(spec[2], p.a, 0.22));
  tone.addColorStop(1, mix(p.alt, p.a, 0.12));
  g.fillStyle = tone;
  rounded(g, box, 3);
  g.fill();
  g.lineWidth = 0.5;
  g.strokeStyle = spec[2];
  g.stroke();
  label(g, f, 'visa 2027', [x + w / 2, y + 7, 'center'], p.soft);
  write(g, spec[0].toUpperCase(), x + w / 2, y + 17, {
    size: 6.4,
    family: f.num,
    color: p.b,
    align: 'center',
  });
  label(g, f, spec[1], [x + w / 2, y + h - 4, 'center'], p.soft);
}

const washes = ['#CFE3DA', '#EBCFCF', '#D9D3E6', '#F1E8BE'];

export function visas(block: Of<'visas'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    write(g, pick(block.text, 'Collected stamps'), 50, 32, {
      size: 7,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
      max: 92,
    });
    const fallback: [string, string][] = [
      ['trades', 'this week'],
      ['alive', 'launches'],
      ['best day', 'weekly'],
      ['streak', 'days'],
    ];
    const rows = pairs(block.items, fallback).slice(0, 6);
    rows.forEach(([name, note], k) => {
      const box: Box = [9 + (k % 2) * 43, 42 + Math.floor(k / 2) * 30, 38, 26];
      const wash = mix(shade(block.tone, p, 'brand'), washes[k % 4] ?? p.a, 0.6);
      const e = cascade(t, k, rows.length);
      pop(g, { x: box[0] + box[2] / 2, y: box[1] + box[3] / 2, e }, () =>
        visa(g, p, f, box, [name, note, wash]),
      );
    });
    g.globalAlpha = phase(t, 0.7, 0.3);
    write(
      g,
      pick(block.sub, ctx.data.week ? 'visa stamps for what you did' : 'collect them all'),
      50,
      tall - 10,
      {
        size: 3.4,
        family: f.sans,
        color: p.soft,
        align: 'center',
      },
    );
  };
}

function row(
  g: Pen,
  p: Palette,
  f: Fonts,
  at: number,
  spec: { texts: [string, string, string]; e: number },
): void {
  const { texts, e } = spec;
  g.globalAlpha = e;
  g.fillStyle = mix(p.b, p.a, 0.2);
  g.fillRect(8, at, 84, 0.25);
  write(g, shownCount(texts[0], e), 8, at + 26 + (1 - e) * 8, {
    size: 22,
    family: f.num,
    color: p.b,
    weight: 800,
  });
  g.fillStyle = texts[2];
  rounded(g, [62, at + 12, 30, 8], 4);
  g.fill();
  write(g, texts[1], 77, at + 17.6, {
    size: 3.6,
    family: f.sans,
    weight: 700,
    color: p.a,
    align: 'center',
  });
}

function shownCount(text: string, e: number): string {
  const unit = text.endsWith('%') ? '%' : '';
  return `${counted(text.replace('%', ''), e)}${unit}`;
}

export function tally(block: Of<'tally'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    write(g, pick(block.text, 'Your week, by the numbers.'), 50, 28, {
      size: 5.2,
      family: f.sans,
      weight: 700,
      color: p.b,
      align: 'center',
      max: 92,
    });
    const week = ctx.data.week;
    const fallback: [string, string][] = week
      ? [
          [`${week.trades}`, 'trades'],
          [`${Math.round(week.me * 10) / 10}%`, 'my week'],
          [`${Math.round(week.sol * 10) / 10}%`, 'SOL'],
        ]
      : [
          ['0', 'trades'],
          ['0', 'my week'],
          ['0', 'SOL'],
        ];
    const colors = [shade(block.tone, p, 'down'), shade('sun', p, 'sun'), shade('up', p, 'up')];
    pairs(block.items, fallback)
      .slice(0, 3)
      .forEach(([value, name], k) =>
        row(g, p, f, 38 + k * 28, {
          texts: [value, name, colors[k] ?? p.b],
          e: cascade(t, k, 3, 0.45),
        }),
      );
  };
}

function dot(g: Pen, at: [number, number], size: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.arc(at[0], at[1], size, 0, Math.PI * 2);
  g.fill();
}

function shape(kind: string, x: number, y: number): number {
  const cx = (x - 50) / 30;
  const cy = (y - tall / 2) / 30;
  if (kind === 'wave') {
    return 1 - Math.abs(cy - Math.sin(cx * 2.4) * 0.5) * 2.2;
  }
  if (kind === 'bars') {
    return Math.abs(cx) < 1.1 && cy > 0.9 - (Math.floor((cx + 1.1) * 2.2) % 5) * 0.45 - 0.9 ? 1 : 0;
  }
  return 1 - Math.hypot(cx, cy) * 1.1;
}

export function halftone(block: Of<'halftone'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const color = shade(block.tone, p, 'brand');
    const kind = block.kind ?? 'orb';
    const jitter = seeded(`ht${block.seed ?? 0}`);
    const step = 3.4;
    for (let y = 30; y < tall - 24; y += step) {
      for (let x = 9; x < 92; x += step) {
        const weight = Math.max(
          0,
          Math.min(1, shape(kind, x, y) + (jitter(x * 7 + y) - 0.5) * 0.25),
        );
        const e = phase(t, Math.hypot(x - 50, y - tall / 2) / 120, 0.55);
        dot(g, [x, y], (0.18 + weight * 1.45) * e, weight > 0.04 ? color : mix(p.b, p.a, 0.25));
      }
    }
    g.globalAlpha = phase(t, 0.7, 0.3);
    write(g, pick(block.text, ctx.data.week?.word ?? 'rewind').toUpperCase(), 50, tall - 14, {
      size: 8,
      family: f.num,
      color: p.b,
      align: 'center',
      max: 92,
    });
    label(g, f, pick(block.sub, kind), [50, tall - 8, 'center'], p.soft);
  };
}
