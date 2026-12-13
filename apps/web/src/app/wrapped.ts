import { corner, pick, seeded, shade, type Ctx, type Of, type Paint } from './blocks';
import { pairs } from './extras';
import {
  grain,
  label,
  mix,
  paper,
  rounded,
  tall,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';

type Box = [number, number, number, number];

function perforated(g: Pen, box: Box, color: string): void {
  const [x, y, w, h] = box;
  g.fillStyle = color;
  g.beginPath();
  for (let k = 0; k <= w; k += 2.4) {
    g.moveTo(x + k, y - 0.1);
    g.arc(x + k, y - 0.1, 0.75, 0, Math.PI * 2);
    g.moveTo(x + k, y + h + 0.1);
    g.arc(x + k, y + h + 0.1, 0.75, 0, Math.PI * 2);
  }
  for (let k = 0; k <= h; k += 2.4) {
    g.moveTo(x - 0.1, y + k);
    g.arc(x - 0.1, y + k, 0.75, 0, Math.PI * 2);
    g.moveTo(x + w + 0.1, y + k);
    g.arc(x + w + 0.1, y + k, 0.75, 0, Math.PI * 2);
  }
  g.fill();
}

function visa(g: Pen, p: Palette, f: Fonts, box: Box, spec: [string, string, string]): void {
  const [x, y, w, h] = box;
  g.fillStyle = spec[2];
  g.fillRect(x, y, w, h);
  perforated(g, box, p.a);
  label(g, f, 'visa 2027', [x + 3, y + 6], mix(p.b, spec[2], 0.7));
  write(g, spec[0].toUpperCase(), x + 3, y + 16, { size: 6.4, family: f.num, color: p.b });
  label(g, f, spec[1], [x + 3, y + h - 4], mix(p.b, spec[2], 0.7));
}

const washes = ['#CFE3DA', '#EBCFCF', '#D9D3E6', '#F1E8BE'];

export function visas(block: Of<'visas'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'visas');
    write(g, pick(block.text, 'Collected stamps'), 8, 30, {
      size: 8,
      family: f.sans,
      weight: 800,
      color: p.b,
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
      const wash = mix(shade(block.tone, p, 'brand'), washes[k % 4] ?? p.a, 0.12);
      visa(g, p, f, box, [name, note, wash]);
    });
    write(
      g,
      pick(block.sub, ctx.data.week ? 'visa stamps for what you did' : 'collect them all'),
      8,
      tall - 10,
      {
        size: 3.4,
        family: f.sans,
        color: p.soft,
      },
    );
  };
}

function row(g: Pen, p: Palette, f: Fonts, at: number, spec: [string, string, string]): void {
  g.fillStyle = mix(p.b, p.a, 0.2);
  g.fillRect(8, at, 84, 0.25);
  write(g, spec[0], 8, at + 26, { size: 26, family: f.num, color: p.b, weight: 300 });
  g.fillStyle = spec[2];
  rounded(g, [56, at + 14, 36, 8], 4);
  g.fill();
  write(g, spec[1], 74, at + 19.6, {
    size: 3.6,
    family: f.sans,
    weight: 700,
    color: p.a,
    align: 'center',
  });
}

export function tally(block: Of<'tally'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'tally');
    write(g, pick(block.text, 'Your week, by the numbers.'), 8, 28, {
      size: 5.2,
      family: f.sans,
      weight: 700,
      color: p.b,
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
      .forEach(([value, name], k) => row(g, p, f, 38 + k * 28, [value, name, colors[k] ?? p.b]));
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
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'halftone');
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
        dot(g, [x, y], 0.18 + weight * 1.45, weight > 0.04 ? color : mix(p.b, p.a, 0.25));
      }
    }
    grain(g, p.b, 800, 0.05);
    write(g, pick(block.text, ctx.data.week?.word ?? 'rewind').toUpperCase(), 8, tall - 14, {
      size: 7,
      family: f.num,
      color: p.b,
    });
    label(g, f, pick(block.sub, kind), [8, tall - 8], p.soft);
  };
}
