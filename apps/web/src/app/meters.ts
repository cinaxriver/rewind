import { corner, pick, seeded, shade, type Ctx, type Of, type Paint } from './blocks';
import { cohort, plot, reading, series } from './charts';
import { pairs } from './extras';
import {
  hue,
  label,
  mix,
  paper,
  rounded,
  sign,
  steps,
  tall,
  weekday,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';
import type { Data } from './recipe';

type Metric = NonNullable<Of<'gauge'>['metric']>;

const ink = '#1A191C';

function level(data: Data, metric: Metric): number | null {
  if (metric === 'trades') {
    return data.week ? Math.min(data.week.trades / 100, 1) : null;
  }
  const r = reading(data, metric);
  if (!r) {
    return null;
  }
  return metric.startsWith('alive')
    ? r.value / 100 + 0.5
    : Math.min(Math.max(r.value, -20), 20) / 40 + 0.5;
}

function defaultMetric(data: Data): Metric {
  return data.week ? 'wallet' : 'alive7';
}

function pale(p: Palette, color: string): string {
  return mix(color, p.a, 0.78);
}

function wins(data: Data): number | null {
  return data.week
    ? Math.round((steps(data.week).filter((step) => step > 0).length / 7) * 100)
    : null;
}

function defaults(data: Data): [string, string][] {
  const out: [string, string][] = [];
  const week = cohort(data, 7);
  const month = cohort(data, 30);
  const winning = wins(data);
  if (week !== null) {
    out.push(['launched 7d ago', String(week)]);
  }
  if (month !== null) {
    out.push(['launched 30d ago', String(month)]);
  }
  if (winning !== null) {
    out.push(['winning days', String(winning)]);
  }
  return out.length
    ? out
    : [
        ['winning days', '57'],
        ['launches alive', '64'],
        ['stamps earned', '40'],
      ];
}

function track(
  g: Pen,
  p: Palette,
  spec: { kind: string; y: number; ratio: number; color: string },
): void {
  const { kind, y, ratio, color } = spec;
  if (kind === 'segments') {
    for (let k = 0; k < 10; k += 1) {
      g.fillStyle = k < Math.round(ratio * 10) ? color : pale(p, color);
      rounded(g, [10 + k * 8.2, y, 7, 5], 1);
      g.fill();
    }
    return;
  }
  const h = kind === 'pill' ? 7 : 3;
  g.fillStyle = pale(p, color);
  rounded(g, [10, y, 80, h], h / 2);
  g.fill();
  g.fillStyle = color;
  rounded(g, [10, y, Math.max(h, 80 * ratio), h], h / 2);
  g.fill();
}

export function progress(block: Of<'progress'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'progress');
    const rows = pairs(block.items, defaults(ctx.data));
    write(g, pick(block.text, 'progress'), 10, 30, { size: 9, family: f.num, color: p.b });
    rows.slice(0, 6).forEach(([name, raw], k) => {
      const value = Math.min(100, Math.max(0, Number.parseFloat(raw) || 0));
      const y = 44 + k * 14;
      label(g, f, name, [10, y], p.soft);
      write(g, `${Math.round(value)}%`, 90, y, {
        size: 4,
        family: f.mono,
        color: p.b,
        align: 'right',
      });
      track(g, p, {
        kind: block.kind ?? 'bar',
        y: y + 3,
        ratio: value / 100,
        color: shade(block.tone, p, k % 2 ? 'sky' : 'brand'),
      });
    });
  };
}

function ticks(g: Pen, p: Palette, center: [number, number], r: number): void {
  g.strokeStyle = mix(p.b, p.a, 0.5);
  g.lineWidth = 0.4;
  for (let k = 0; k <= 10; k += 1) {
    const a = Math.PI + (k / 10) * Math.PI;
    g.beginPath();
    g.moveTo(center[0] + Math.cos(a) * (r + 2), center[1] + Math.sin(a) * (r + 2));
    g.lineTo(
      center[0] + Math.cos(a) * (r + (k % 5 ? 3.5 : 5)),
      center[1] + Math.sin(a) * (r + (k % 5 ? 3.5 : 5)),
    );
    g.stroke();
  }
}

function needle(g: Pen, color: string, center: [number, number], angle: number): void {
  g.save();
  g.translate(center[0], center[1]);
  g.rotate(angle);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, -1.4);
  g.lineTo(34, 0);
  g.lineTo(0, 1.4);
  g.closePath();
  g.fill();
  g.restore();
  g.beginPath();
  g.arc(center[0], center[1], 3, 0, Math.PI * 2);
  g.fill();
}

export function gauge(block: Of<'gauge'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'gauge');
    const metric = block.metric ?? defaultMetric(ctx.data);
    const value = level(ctx.data, metric);
    const r = reading(ctx.data, metric);
    if (value === null || !r) {
      write(g, 'no data', 50, 60, { size: 6, family: f.num, color: p.soft, align: 'center' });
      return;
    }
    const color = shade(block.tone, p, 'brand');
    const center: [number, number] = [50, 74];
    g.lineCap = 'round';
    g.lineWidth = block.kind === 'arc' ? 9 : 4;
    g.strokeStyle = pale(p, color);
    g.beginPath();
    g.arc(center[0], center[1], 34, Math.PI, Math.PI * 2);
    g.stroke();
    if (block.kind === 'arc') {
      g.strokeStyle = color;
      g.beginPath();
      g.arc(center[0], center[1], 34, Math.PI, Math.PI + Math.PI * value);
      g.stroke();
    } else {
      ticks(g, p, center, 34);
      needle(g, color, center, Math.PI + Math.PI * value);
    }
    g.lineCap = 'butt';
    write(g, `${r.text}${block.unit ?? r.unit}`, 50, 100, {
      size: 20,
      family: f.num,
      color,
      align: 'center',
    });
    label(g, f, pick(block.text, r.name), [50, 108, 'center'], p.soft);
  };
}

export function thermometer(block: Of<'thermometer'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'thermometer');
    const metric = block.metric ?? defaultMetric(ctx.data);
    const value = level(ctx.data, metric);
    const r = reading(ctx.data, metric);
    if (value === null || !r) {
      write(g, 'no data', 50, 60, { size: 6, family: f.num, color: p.soft, align: 'center' });
      return;
    }
    const color = shade(block.tone, p, 'down');
    g.fillStyle = pale(p, color);
    rounded(g, [20, 22, 9, 82], 4.5);
    g.fill();
    g.beginPath();
    g.arc(24.5, 108, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = color;
    const top = 100 - value * 72;
    rounded(g, [22.5, top, 4, 108 - top], 2);
    g.fill();
    g.beginPath();
    g.arc(24.5, 108, 6.5, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k <= 10; k += 1) {
      g.fillStyle = mix(p.b, p.a, 0.5);
      g.fillRect(31, 28 + k * 7.2, k % 5 ? 3 : 6, 0.5);
    }
    write(g, `${r.text}${block.unit ?? r.unit}`, 48, 62, {
      size: block.size === 'xl' ? 22 : 16,
      family: f.num,
      color,
    });
    label(g, f, pick(block.text, r.name), [48, 70], p.soft);
  };
}

type Ring = { text: string; value: number; color: string };

function ringsOf(data: Data, p: Palette, tone: string): Ring[] {
  const list: Ring[] = [];
  const week = cohort(data, 7);
  const month = cohort(data, 30);
  const winning = wins(data);
  if (week !== null) {
    list.push({ text: '7d alive', value: week, color: tone });
  }
  if (month !== null) {
    list.push({ text: '30d alive', value: month, color: p.up });
  }
  if (winning !== null) {
    list.push({ text: 'winning days', value: winning, color: '#FFC83D' });
  }
  return list.length
    ? list
    : [
        { text: 'sample', value: 64, color: tone },
        { text: 'sample', value: 42, color: p.up },
        { text: 'sample', value: 81, color: '#FFC83D' },
      ];
}

export function rings(block: Of<'rings'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'rings');
    const list = ringsOf(ctx.data, p, shade(block.tone, p, 'brand')).slice(0, block.count ?? 3);
    g.lineCap = block.kind === 'flat' ? 'butt' : 'round';
    list.forEach((ring, k) => {
      const r = 34 - k * 10;
      g.lineWidth = 6;
      g.strokeStyle = pale(p, ring.color);
      g.beginPath();
      g.arc(50, 64, r, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = ring.color;
      g.beginPath();
      g.arc(50, 64, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * ring.value) / 100);
      g.stroke();
      g.fillStyle = ring.color;
      g.beginPath();
      g.arc(14 + k * 28, 112, 1.6, 0, Math.PI * 2);
      g.fill();
      label(g, f, `${ring.text} ${ring.value}%`, [18 + k * 28, 113], p.soft);
    });
    g.lineCap = 'butt';
    write(g, pick(block.text, `${list[0]?.value ?? 0}%`), 50, 68, {
      size: 14,
      family: f.num,
      color: p.b,
      align: 'center',
    });
  };
}

function board(data: Data): [string, string][] {
  const group = data.survival?.cohorts.find((item) => item.total > 0)?.groups ?? [];
  const rows = group
    .filter((item) => item.total >= 5)
    .slice(0, 6)
    .map((item): [string, string] => [
      item.dex,
      String(Math.round((item.alive / item.total) * 100)),
    ]);
  if (rows.length) {
    return rows;
  }
  return data.week
    ? steps(data.week).map((step, k): [string, string] => [
        weekday(k),
        String(Math.abs(Math.round(step * 10) / 10)),
      ])
    : [
        ['alpha', '82'],
        ['beta', '64'],
        ['gamma', '51'],
        ['delta', '33'],
      ];
}

function medal(
  g: Pen,
  f: Fonts,
  spec: { rank: number; y: number; color: string; ink: string },
): void {
  g.fillStyle = spec.rank === 0 ? spec.color : mix(spec.color, '#ffffff', 0.7);
  g.beginPath();
  g.arc(14, spec.y - 1.4, 3.6, 0, Math.PI * 2);
  g.fill();
  write(g, String(spec.rank + 1), 14, spec.y, {
    size: 4.6,
    family: f.num,
    color: spec.ink,
    align: 'center',
  });
}

export function leaderboard(block: Of<'leaderboard'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'leaderboard');
    const color = shade(block.tone, p, 'brand');
    const rows = pairs(block.items, board(ctx.data))
      .map(([name, raw]): [string, number] => [name, Number.parseFloat(raw) || 0])
      .toSorted((a, b) => b[1] - a[1])
      .slice(0, 7);
    const top = Math.max(...rows.map((row) => row[1]), 1);
    write(g, pick(block.text, 'leaderboard'), 10, 30, { size: 9, family: f.num, color: p.b });
    rows.forEach(([name, value], k) => {
      const y = 46 + k * 11.5;
      medal(g, f, { rank: k, y, color, ink: k === 0 ? p.a : p.b });
      write(g, name, 21, y, { size: 4.2, family: f.sans, color: p.b });
      if (block.kind === 'dots') {
        for (let d = 0; d < 10; d += 1) {
          g.fillStyle = d < Math.round((value / top) * 10) ? color : pale(p, color);
          g.beginPath();
          g.arc(52 + d * 3.8, y - 1.4, 1.3, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        g.fillStyle = pale(p, color);
        rounded(g, [52, y - 3, 34, 3], 1.5);
        g.fill();
        g.fillStyle = color;
        rounded(g, [52, y - 3, Math.max(3, (value / top) * 34), 3], 1.5);
        g.fill();
      }
      write(g, String(value), 92, y, { size: 3.4, family: f.mono, color: p.soft, align: 'right' });
    });
  };
}

function cell(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { x: number; y: number; size: number; text: string; value: number | null },
): void {
  const color =
    spec.value === null
      ? mix(p.b, p.a, 0.12)
      : mix(hue(p, spec.value), p.a, 1 - Math.min(Math.abs(spec.value) / 6 + 0.35, 1));
  g.fillStyle = color;
  rounded(g, [spec.x, spec.y, spec.size, spec.size], 2);
  g.fill();
  write(g, spec.text, spec.x + spec.size / 2, spec.y + spec.size * 0.62, {
    size: 3.4,
    family: f.mono,
    color: spec.value === null ? p.soft : p.b,
    align: 'center',
  });
}

export function calendar(block: Of<'calendar'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'calendar');
    const month = block.kind === 'month';
    const now = new Date();
    write(g, pick(block.text, now.toLocaleDateString('en-US', { month: 'long' })), 10, 30, {
      size: 10,
      family: f.num,
      color: p.b,
    });
    const moves = ctx.data.week ? steps(ctx.data.week) : [];
    const days = month ? 28 : 7;
    const size = month ? 11 : 11;
    Array.from({ length: days }, (_, k) => {
      const back = days - 1 - k;
      const slot = k - (days - 7);
      const date = new Date(now.getTime() - back * 86_400_000);
      cell(g, p, f, {
        x: 9 + (k % 7) * 12.3,
        y: 44 + Math.floor(k / 7) * 12.6,
        size,
        text: String(date.getDate()),
        value: slot >= 0 ? (moves[slot] ?? null) : null,
      });
      return k;
    });
    label(
      g,
      f,
      pick(block.sub, 'green up, red down'),
      [10, 44 + Math.ceil(days / 7) * 12.6 + 8],
      p.soft,
    );
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((day, k) =>
      label(g, f, day, [14 + k * 12.3, 41], p.soft),
    );
  };
}

function trace(
  g: Pen,
  spec: { values: number[]; y: (value: number) => number; kind: string | undefined },
): void {
  const { values, y } = spec;
  g.beginPath();
  values.forEach((value, k) => {
    const x = 10 + (k / (values.length - 1)) * 80;
    if (spec.kind === 'steps' && k > 0) {
      g.lineTo(x, y(values[k - 1] ?? 0));
    }
    g.lineTo(x, y(value));
  });
}

export function sparkline(block: Of<'sparkline'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'sparkline');
    const data = series(ctx.data, block.source ?? (ctx.data.week ? 'wallet' : 'launch'));
    if (!data || data.values.length < 2) {
      write(g, 'no data', 50, 60, { size: 6, family: f.num, color: p.soft, align: 'center' });
      return;
    }
    const color = shade(block.tone, p, 'brand');
    const spec = { values: data.values, y: plot(data, [10, 44, 80, 50]), kind: block.kind };
    trace(g, spec);
    g.lineTo(90, 94);
    g.lineTo(10, 94);
    g.closePath();
    g.fillStyle = pale(p, color);
    g.fill();
    trace(g, spec);
    g.strokeStyle = color;
    g.lineWidth = 1.2;
    g.lineJoin = 'round';
    g.stroke();
    const last = data.values.at(-1) ?? 0;
    g.fillStyle = color;
    g.beginPath();
    g.arc(90, spec.y(last), 1.8, 0, Math.PI * 2);
    g.fill();
    write(g, sign(last), 10, 34, { size: 16, family: f.num, color });
    label(
      g,
      f,
      pick(block.text, data.signed ? 'weekly path' : 'launch survival'),
      [10, 40],
      p.soft,
    );
    label(g, f, `low ${sign(Math.min(...data.values))}`, [10, 102], p.soft);
    label(g, f, `high ${sign(Math.max(...data.values))}`, [90, 102, 'right'], p.soft);
  };
}

function tiles(
  g: Pen,
  f: Fonts,
  spec: { text: string; x: number; color: string; ink: string },
): void {
  const chars = Array.from(spec.text);
  const w = Math.min(9, 30 / Math.max(chars.length, 1));
  chars.forEach((char, k) => {
    const x = spec.x - (chars.length * (w + 1)) / 2 + k * (w + 1);
    g.fillStyle = spec.color;
    rounded(g, [x, 52, w, 16], 1.4);
    g.fill();
    g.fillStyle = 'rgb(0 0 0 / 0.25)';
    g.fillRect(x, 59.8, w, 0.4);
    write(g, char, x + w / 2, 64.4, {
      size: w * 1.5,
      family: f.num,
      color: spec.ink,
      align: 'center',
    });
  });
}

function scores(week: Data['week']): [number, number] {
  return [week?.me ?? 0, week?.sol ?? 0];
}

function verdict(week: Data['week']): string {
  if (!week) {
    return 'paste a wallet to play';
  }
  const gap = Math.abs(Math.round((week.me - week.sol) * 10) / 10);
  return `${week.me >= week.sol ? 'you beat SOL' : 'SOL beat you'} by ${gap} points`;
}

export function scoreboard(block: Of<'scoreboard'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'scoreboard');
    const { week } = ctx.data;
    const [left = 'you', right = 'SOL'] = block.items ?? [];
    const [mine, theirs] = scores(week);
    const plain = block.kind === 'plain';
    tiles(g, f, {
      text: sign(mine),
      x: 27,
      color: plain ? p.lip : ink,
      ink: mine >= theirs ? p.up : '#ffffff',
    });
    tiles(g, f, {
      text: sign(theirs),
      x: 73,
      color: plain ? p.lip : ink,
      ink: mine >= theirs ? '#ffffff' : p.up,
    });
    write(g, 'VS', 50, 64, {
      size: 8,
      family: f.num,
      color: shade(block.tone, p, 'brand'),
      align: 'center',
    });
    label(g, f, left, [27, 46, 'center'], p.soft);
    label(g, f, right, [73, 46, 'center'], p.soft);
    write(g, pick(block.text, verdict(week)), 50, 84, {
      size: 4.6,
      family: f.sans,
      color: p.b,
      align: 'center',
    });
  };
}

type Square = { x: number; y: number; s: number };

function field(g: Pen, p: Palette, spec: { box: Square; color: string; seed: number }): void {
  const { box } = spec;
  g.fillStyle = mix(p.b, p.a, 0.08);
  rounded(g, [box.x, box.y, box.s, box.s], 3);
  g.fill();
  g.fillStyle = pale(p, spec.color);
  g.fillRect(box.x + box.s / 2, box.y, box.s / 2, box.s / 2);
  g.fillStyle = mix(p.b, p.a, 0.2);
  g.fillRect(box.x + box.s / 2, box.y, 0.4, box.s);
  g.fillRect(box.x, box.y + box.s / 2, box.s, 0.4);
  const roll = seeded(`matrix${spec.seed}`);
  for (let k = 0; k < 10; k += 1) {
    g.fillStyle = mix(p.b, p.a, 0.4);
    g.beginPath();
    g.arc(box.x + 6 + roll(k) * 60, box.y + 6 + roll(k + 40) * 60, 1.2, 0, Math.PI * 2);
    g.fill();
  }
}

function dot(
  g: Pen,
  f: Fonts,
  spec: { at: [number, number]; color: string; paper: string; ink: string },
): void {
  const [x, y] = spec.at;
  g.fillStyle = mix(spec.color, spec.paper, 0.5);
  g.beginPath();
  g.arc(x, y, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = spec.color;
  g.beginPath();
  g.arc(x, y, 2.6, 0, Math.PI * 2);
  g.fill();
  label(g, f, 'you', [x + 5, y + 1], spec.ink);
}

function spot(data: Data, box: Square): [number, number] {
  const trades = Math.min((data.week?.trades ?? 50) / 100, 1);
  const result = Math.min(Math.max(data.week?.me ?? 0, -20), 20) / 40 + 0.5;
  return [box.x + trades * (box.s - 8) + 4, box.y + (1 - result) * (box.s - 8) + 4];
}

function axes(items: string[] | undefined): [string, string, string, string] {
  const [xLow = 'calm', xHigh = 'wild', yLow = 'losing', yHigh = 'winning'] = items ?? [];
  return [xLow, xHigh, yLow, yHigh];
}

export function matrix(block: Of<'matrix'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    paper(g, p);
    corner(g, p, f, 'matrix');
    const [xLow, xHigh, yLow, yHigh] = axes(block.items);
    const color = shade(block.tone, p, 'brand');
    const box = { x: 14, y: 30, s: 72 };
    field(g, p, { box, color, seed: block.seed ?? 1 });
    dot(g, f, { at: spot(ctx.data, box), color, paper: p.a, ink: p.b });
    label(g, f, xLow, [box.x, box.y + box.s + 6], p.soft);
    label(g, f, xHigh, [box.x + box.s, box.y + box.s + 6, 'right'], p.soft);
    label(g, f, yHigh, [box.x + 2, box.y + 5], p.soft);
    label(g, f, yLow, [box.x + 2, box.y + box.s - 2], p.soft);
    write(g, pick(block.text, 'where you landed'), 50, tall - 12, {
      size: 5,
      family: f.num,
      color: p.b,
      align: 'center',
    });
  };
}
