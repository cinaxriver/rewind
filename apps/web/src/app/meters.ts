import { pick, seeded, shade, type Ctx, type Of, type Paint } from './blocks';
import { cohort, plot, reading, series } from './charts';
import { pairs } from './extras';
import {
  counted,
  hue,
  label,
  mix,
  cascade,
  phase,
  pop,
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
  return mix(color, p.a, 0.2);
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
      rounded(g, [10 + k * 8.2, y, 7, 8], 1.6);
      g.fill();
    }
    return;
  }
  const h = kind === 'pill' ? 9 : 4;
  g.fillStyle = pale(p, color);
  rounded(g, [10, y, 80, h], h / 2);
  g.fill();
  g.fillStyle = color;
  rounded(g, [10, y, Math.max(h, 80 * ratio), h], h / 2);
  g.fill();
}

export function progress(block: Of<'progress'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const rows = pairs(block.items, defaults(ctx.data)).slice(0, 6);
    const gap = Math.min(26, 84 / rows.length);
    const top = 70 - ((rows.length - 1) * gap) / 2;
    if (block.text) {
      write(g, block.text, 50, 30, {
        size: 6,
        family: f.num,
        color: p.b,
        align: 'center',
      });
    }
    rows.forEach(([name, raw], k) => {
      const value = Math.min(100, Math.max(0, Number.parseFloat(raw) || 0));
      const y = top + k * gap;
      const e = cascade(t, k, rows.length, 0.4);
      label(g, f, name, [10, y], p.soft);
      write(g, `${Math.round(value * e)}%`, 90, y + 1, {
        size: 7,
        family: f.num,
        color: p.b,
        align: 'right',
      });
      track(g, p, {
        kind: block.kind ?? 'bar',
        y: y + 5,
        ratio: (value / 100) * e,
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

function missing(g: CanvasRenderingContext2D, p: Palette, f: Fonts): void {
  write(g, 'no data', 50, 60, { size: 6, family: f.num, color: p.soft, align: 'center' });
}

function dial(
  g: CanvasRenderingContext2D,
  p: Palette,
  look: { arc: boolean; color: string; turn: number },
): void {
  const center: [number, number] = [50, 74];
  const end = Math.PI + Math.PI * look.turn;
  g.lineCap = 'round';
  g.lineWidth = look.arc ? 9 : 4;
  g.strokeStyle = pale(p, look.color);
  g.beginPath();
  g.arc(center[0], center[1], 34, Math.PI, Math.PI * 2);
  g.stroke();
  if (look.arc) {
    const sweep = g.createLinearGradient(16, 0, 84, 0);
    sweep.addColorStop(0, look.color);
    sweep.addColorStop(1, p.alt);
    g.strokeStyle = sweep;
    g.beginPath();
    g.arc(center[0], center[1], 34, Math.PI, end);
    g.stroke();
  } else {
    ticks(g, p, center, 34);
    needle(g, look.color, center, end);
  }
  g.lineCap = 'butt';
}

export function gauge(block: Of<'gauge'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const metric = block.metric ?? defaultMetric(ctx.data);
    const value = level(ctx.data, metric);
    const r = reading(ctx.data, metric);
    if (value === null || !r) {
      missing(g, p, f);
      return;
    }
    const color = shade(block.tone, p, 'brand');
    const e = phase(t, 0, 0.8);
    dial(g, p, { arc: block.kind === 'arc', color, turn: value * e });
    write(g, `${counted(r.text, e)}${block.unit ?? r.unit}`, 50, 100, {
      size: 20,
      family: f.num,
      color,
      align: 'center',
    });
    label(g, f, pick(block.text, r.name), [50, 108, 'center'], p.soft);
  };
}

function tube(g: CanvasRenderingContext2D, p: Palette, color: string, share: number): void {
  g.fillStyle = pale(p, color);
  rounded(g, [20, 22, 9, 82], 4.5);
  g.fill();
  g.beginPath();
  g.arc(24.5, 108, 9, 0, Math.PI * 2);
  g.fill();
  const top = 100 - share * 72;
  const fill = g.createLinearGradient(0, 108, 0, top);
  fill.addColorStop(0, color);
  fill.addColorStop(1, p.alt);
  g.fillStyle = fill;
  rounded(g, [22.5, top, 4, 108 - top], 2);
  g.fill();
  g.beginPath();
  g.arc(24.5, 108, 6.5, 0, Math.PI * 2);
  g.fill();
  for (let k = 0; k <= 10; k += 1) {
    g.fillStyle = mix(p.b, p.a, 0.5);
    g.fillRect(31, 28 + k * 7.2, k % 5 ? 3 : 6, 0.5);
  }
}

export function thermometer(block: Of<'thermometer'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const metric = block.metric ?? defaultMetric(ctx.data);
    const value = level(ctx.data, metric);
    const r = reading(ctx.data, metric);
    if (value === null || !r) {
      missing(g, p, f);
      return;
    }
    const color = shade(block.tone, p, 'down');
    const e = phase(t, 0, 0.8);
    tube(g, p, color, value * e);
    write(g, `${counted(r.text, e)}${block.unit ?? r.unit}`, 66, 66, {
      size: block.size === 'xl' ? 22 : 18,
      family: f.num,
      color,
      align: 'center',
    });
    label(g, f, pick(block.text, r.name), [66, 74, 'center'], p.soft);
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

function legend(
  g: Pen,
  f: Fonts,
  spec: {
    ring: { color: string; text: string; value: number };
    x: number;
    soft: string;
  },
): void {
  g.fillStyle = spec.ring.color;
  g.beginPath();
  g.arc(spec.x, 109, 1.8, 0, Math.PI * 2);
  g.fill();
  label(g, f, `${spec.ring.text} ${spec.ring.value}%`, [spec.x, 116, 'center'], spec.soft);
}

export function rings(block: Of<'rings'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const list = ringsOf(ctx.data, p, shade(block.tone, p, 'brand')).slice(0, block.count ?? 3);
    g.lineCap = block.kind === 'flat' ? 'butt' : 'round';
    list.forEach((ring, k) => {
      const r = 33 - k * 9;
      const e = cascade(t, k, list.length, 0.45);
      g.lineWidth = 5;
      g.strokeStyle = pale(p, ring.color);
      g.beginPath();
      g.arc(50, 64, r, 0, Math.PI * 2);
      g.stroke();
      const sweep = g.createLinearGradient(50 - r, 64 - r, 50 + r, 64 + r);
      sweep.addColorStop(0, ring.color);
      sweep.addColorStop(1, p.alt);
      g.strokeStyle = sweep;
      g.beginPath();
      g.arc(50, 64, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * ring.value * e) / 100);
      g.stroke();
      legend(g, f, {
        ring,
        x: 50 + (k - (list.length - 1) / 2) * 30,
        soft: p.soft,
      });
    });
    g.lineCap = 'butt';
    write(
      g,
      pick(block.text, `${Math.round((list[0]?.value ?? 0) * phase(t, 0, 0.7))}%`),
      50,
      67.5,
      {
        size: 9,
        family: f.num,
        color: p.b,
        align: 'center',
      },
    );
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

type Row = {
  name: string;
  value: number;
  k: number;
  top: number;
  e: number;
  n: number;
};

function bar(
  g: Pen,
  p: Palette,
  spec: { row: Row; y: number; color: string; dots: boolean },
): void {
  const { row, y, color } = spec;
  if (spec.dots) {
    for (let d = 0; d < 10; d += 1) {
      g.fillStyle = d < Math.round((row.value / row.top) * 10 * row.e) ? color : pale(p, color);
      g.beginPath();
      g.arc(51 + d * 3.4, y - 0.4, 1.3, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  g.fillStyle = pale(p, color);
  rounded(g, [50, y - 2.4, 30, 4], 2);
  g.fill();
  g.fillStyle = color;
  rounded(g, [50, y - 2.4, Math.max(4, (row.value / row.top) * 30 * row.e), 4], 2);
  g.fill();
}

function entry(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { row: Row; color: string; dots: boolean },
): void {
  const { row, color } = spec;
  const gap = Math.min(15, 80 / row.n);
  const y = 133 / 2 - ((row.n - 1) * gap) / 2 + 8 + row.k * gap;
  pop(g, { x: 14, y, e: row.e }, () =>
    medal(g, f, { rank: row.k, y, color, ink: row.k === 0 ? p.a : p.b }),
  );
  g.globalAlpha = row.e;
  write(g, row.name, 22, y + 1.4, {
    size: 5.2,
    family: f.sans,
    weight: 700,
    color: p.b,
  });
  bar(g, p, { row, y, color, dots: spec.dots });
  write(g, String(Math.round(row.value * row.e)), 92, y + 1.4, {
    size: 4.4,
    family: f.mono,
    color: p.soft,
    align: 'right',
  });
}

export function leaderboard(block: Of<'leaderboard'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const color = shade(block.tone, p, 'brand');
    const rows = pairs(block.items, board(ctx.data))
      .map(([name, raw]): [string, number] => [name, Number.parseFloat(raw) || 0])
      .toSorted((a, b) => b[1] - a[1])
      .slice(0, 7);
    const top = Math.max(...rows.map((row) => row[1]), 1);
    write(g, pick(block.text, 'leaderboard'), 50, 32, {
      size: 8,
      family: f.num,
      color: p.b,
      align: 'center',
      max: 90,
    });
    rows.forEach(([name, value], k) => {
      const e = cascade(t, k, rows.length, 0.35);
      entry(g, p, f, {
        row: { name, value, k, top, e, n: rows.length },
        color,
        dots: block.kind === 'dots',
      });
    });
  };
}

function cell(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: {
    x: number;
    y: number;
    size: number;
    text: string;
    day: string;
    value: number | null;
  },
): void {
  const color =
    spec.value === null
      ? mix(p.b, p.a, 0.12)
      : mix(hue(p, spec.value), p.a, Math.min(Math.abs(spec.value) / 6 + 0.35, 1) * 0.6);
  g.fillStyle = color;
  rounded(g, [spec.x, spec.y, spec.size, spec.size], 3);
  g.fill();
  const big = spec.size > 14;
  if (big) {
    label(g, f, spec.day, [spec.x + spec.size / 2, spec.y + 5, 'center'], p.soft);
  }
  write(g, spec.text, spec.x + spec.size / 2, spec.y + spec.size * (big ? 0.78 : 0.62), {
    size: big ? 7 : 3.4,
    family: big ? f.num : f.mono,
    color: spec.value === null ? p.soft : p.b,
    align: 'center',
  });
}

function place(month: boolean, k: number, days: number): { x: number; y: number; size: number } {
  if (month) {
    return {
      x: 9 + (k % 7) * 12.3,
      y: 52 + Math.floor(k / 7) * 12.6,
      size: 11,
    };
  }
  const inRow = Math.min(4, days - Math.floor(k / 4) * 4);
  return {
    x: 8 + (4 - inRow) * 11 + (k % 4) * 22,
    y: 48 + Math.floor(k / 4) * 24,
    size: 18,
  };
}

export function calendar(block: Of<'calendar'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const month = block.kind === 'month';
    const now = new Date();
    write(g, pick(block.text, now.toLocaleDateString('en-US', { month: 'long' })), 50, 34, {
      size: 7,
      family: f.num,
      color: p.b,
      align: 'center',
      max: 90,
    });
    const moves = ctx.data.week ? steps(ctx.data.week) : [];
    const days = month ? 28 : 7;
    Array.from({ length: days }, (_, k) => {
      const back = days - 1 - k;
      const slot = k - (days - 7);
      const date = new Date(now.getTime() - back * 86_400_000);
      const spec = {
        ...place(month, k, days),
        text: String(date.getDate()),
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        value: slot >= 0 ? (moves[slot] ?? null) : null,
      };
      const e = cascade(t, k, days, month ? 0.15 : 0.3);
      pop(g, { x: spec.x + spec.size / 2, y: spec.y + spec.size / 2, e }, () =>
        cell(g, p, f, spec),
      );
      return k;
    });
    const end = month ? 52 + 4 * 12.6 + 8 : 48 + 2 * 24 + 6;
    label(g, f, pick(block.sub, 'green up, red down'), [50, end, 'center'], p.soft);
    if (month) {
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((day, k) =>
        label(g, f, day, [14 + k * 12.3, 49], p.soft),
      );
    }
  };
}

function trace(
  g: Pen,
  spec: {
    values: number[];
    y: (value: number) => number;
    kind: string | undefined;
  },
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

function shown(signed: boolean, value: number): string {
  return signed ? sign(value) : `${Math.round(value)}%`;
}

function area(
  g: Pen,
  color: string,
  spec: {
    values: number[];
    y: (value: number) => number;
    kind: string | undefined;
    e: number;
  },
): void {
  g.save();
  g.beginPath();
  g.rect(0, 0, 10 + 82 * spec.e, 200);
  g.clip();
  trace(g, spec);
  g.lineTo(90, 94);
  g.lineTo(10, 94);
  g.closePath();
  const wash = g.createLinearGradient(0, 44, 0, 94);
  wash.addColorStop(0, `${color}88`);
  wash.addColorStop(1, `${color}00`);
  g.fillStyle = wash;
  g.fill();
  trace(g, spec);
  g.strokeStyle = color;
  g.lineWidth = 1.2;
  g.lineJoin = 'round';
  g.stroke();
  g.restore();
}

export function sparkline(block: Of<'sparkline'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const data = series(ctx.data, block.source ?? (ctx.data.week ? 'wallet' : 'launch'));
    if (!data || data.values.length < 2) {
      write(g, 'no data', 50, 60, {
        size: 6,
        family: f.num,
        color: p.soft,
        align: 'center',
      });
      return;
    }
    const color = shade(block.tone, p, 'brand');
    const e = phase(t, 0, 0.85);
    const spec = {
      values: data.values,
      y: plot(data, [10, 44, 80, 50]),
      kind: block.kind,
      e,
    };
    area(g, color, spec);
    const last = data.values.at(-1) ?? 0;
    g.fillStyle = color;
    g.globalAlpha = phase(t, 0.8, 0.2);
    g.beginPath();
    g.arc(90, spec.y(last), 1.8, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    write(g, shown(data.signed, last * e), 50, 33, {
      size: 20,
      family: f.num,
      color,
      align: 'center',
    });
    const name = pick(block.text, data.signed ? 'weekly path' : 'launch survival');
    label(g, f, name, [50, 40, 'center'], p.soft);
    label(g, f, `low ${shown(data.signed, Math.min(...data.values))}`, [10, 102], p.soft);
    label(g, f, `high ${shown(data.signed, Math.max(...data.values))}`, [90, 102, 'right'], p.soft);
  };
}

function tiles(
  g: Pen,
  f: Fonts,
  spec: { text: string; x: number; color: string; ink: string },
): void {
  const chars = Array.from(spec.text);
  const w = Math.min(11, 30 / Math.max(chars.length, 1));
  const widths = chars.map((char) => (char === '.' ? w * 0.5 : w));
  const total = widths.reduce((sum, width) => sum + width + 1, -1);
  let x = spec.x - total / 2;
  chars.forEach((char, k) => {
    const width = widths[k] ?? w;
    g.fillStyle = spec.color;
    rounded(g, [x, 50, width, 24], 2);
    g.fill();
    write(g, char, x + width / 2, 67.5, {
      size: w * 1.6,
      family: f.num,
      color: spec.ink,
      align: 'center',
    });
    x += width + 1;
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
  return (g, p, f, t) => {
    const { week } = ctx.data;
    const e = phase(t, 0.1, 0.7);
    const [left = 'you', right = 'SOL'] = block.items ?? [];
    const [mine, theirs] = scores(week);
    const plain = block.kind === 'plain';
    const face = plain ? p.lip : mix(p.b, p.a, 0.12);
    const behind = plain ? p.a : p.b;
    tiles(g, f, {
      text: sign(mine * e),
      x: 25,
      color: face,
      ink: mine >= theirs ? p.up : behind,
    });
    tiles(g, f, {
      text: sign(theirs * e),
      x: 75,
      color: face,
      ink: mine >= theirs ? behind : p.up,
    });
    write(g, 'VS', 50, 66, {
      size: 6,
      family: f.num,
      color: shade(block.tone, p, 'brand'),
      align: 'center',
    });
    label(g, f, left, [25, 44, 'center'], p.soft);
    label(g, f, right, [75, 44, 'center'], p.soft);
    write(g, pick(block.text, verdict(week)), 50, 90, {
      size: 5.2,
      family: f.sans,
      color: p.b,
      align: 'center',
      max: 92,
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
  return (g, p, f, t) => {
    const [xLow, xHigh, yLow, yHigh] = axes(block.items);
    const color = shade(block.tone, p, 'brand');
    const box = { x: 14, y: 30, s: 72 };
    field(g, p, { box, color, seed: block.seed ?? 1 });
    const at = spot(ctx.data, box);
    pop(g, { x: at[0], y: at[1], e: phase(t, 0.45, 0.45) }, () =>
      dot(g, f, { at, color, paper: p.a, ink: p.b }),
    );
    label(g, f, xLow, [box.x, box.y + box.s + 6], p.soft);
    label(g, f, xHigh, [box.x + box.s, box.y + box.s + 6, 'right'], p.soft);
    label(g, f, yHigh, [box.x + 2, box.y + 5], p.soft);
    label(g, f, yLow, [box.x + 2, box.y + box.s - 2], p.soft);
    write(g, pick(block.text, 'where you landed'), 50, tall - 12, {
      size: 5,
      family: f.num,
      color: p.b,
      align: 'center',
      max: 92,
    });
  };
}
