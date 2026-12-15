import { pick, shade, type Ctx, type Of, type Paint } from './blocks';
import { range } from './cards';
import {
  counted,
  empty,
  hue,
  label,
  mix,
  paragraph,
  cascade,
  phase,
  rounded,
  share,
  sign,
  steps,
  weekday,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';
import type { Data } from './recipe';

type Metric = NonNullable<Of<'stats'>['metric']>;
type Reading = { text: string; value: number; name: string; unit: string; signed: boolean };
type Box = [number, number, number, number];

export function cohort(data: Data, days: number): number | null {
  const found = data.survival?.cohorts.find((item) => item.days === days && item.total > 0);
  return found ? share(found.alive, found.total) : null;
}

function alive(data: Data, days: number): Reading | null {
  const value = cohort(data, days);
  if (value === null) {
    return null;
  }
  return {
    text: `${value}`,
    value: value - 50,
    name: `launched ${days}d ago · alive`,
    unit: '%',
    signed: true,
  };
}

export function reading(data: Data, metric: Metric): Reading | null {
  if (metric === 'alive7' || metric === 'alive30') {
    return alive(data, metric === 'alive7' ? 7 : 30);
  }
  const { week } = data;
  if (!week) {
    return null;
  }
  const best = steps(week)[week.best] ?? 0;
  return {
    wallet: {
      text: sign(week.me),
      value: week.me,
      name: 'wallet · weekly',
      unit: '%',
      signed: true,
    },
    sol: { text: sign(week.sol), value: week.sol, name: 'SOL · weekly', unit: '%', signed: true },
    trades: {
      text: `${week.trades}${week.more ? '+' : ''}`,
      value: 0,
      name: 'trades · this week',
      unit: '',
      signed: false,
    },
    best: {
      text: sign(best),
      value: best,
      name: `${weekday(week.best)} · best day`,
      unit: ' p',
      signed: true,
    },
  }[metric];
}

function readingColor(p: Palette, r: Reading): string {
  return r.signed ? hue(p, r.value) : p.b;
}

function defaultMetric(data: Data): Metric {
  return data.week ? 'wallet' : 'alive7';
}

function panel(g: Pen, p: Palette, box: Box): void {
  g.fillStyle = mix(p.b, p.a, 0.22);
  rounded(g, [box[0], box[1] + 1.2, box[2], box[3]], 4);
  g.fill();
  g.fillStyle = mix(p.b, p.a, 0.1);
  rounded(g, box, 4);
  g.fill();
}

function arrow(g: Pen, at: [number, number], up: boolean, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  const dir = up ? -1 : 1;
  g.moveTo(at[0], at[1] + dir * 4);
  g.lineTo(at[0] - 4, at[1] - dir * 3);
  g.lineTo(at[0] + 4, at[1] - dir * 3);
  g.fill();
}

function compareLines(g: Pen, p: Palette, f: Fonts, mode: string, data: Data): void {
  const style = { size: 4, family: f.mono, color: p.b };
  const { week } = data;
  if (mode === 'sol' && week) {
    write(g, `SOL ${sign(week.sol)}%`, 8, 96, style);
    write(g, `gap ${sign(week.me - week.sol)} pts`, 92, 96, { ...style, align: 'right' });
  }
  if (mode === 'cohorts') {
    write(g, `7d ${cohort(data, 7) ?? '—'}%`, 8, 96, style);
    write(g, `30d ${cohort(data, 30) ?? '—'}%`, 92, 96, { ...style, align: 'right' });
  }
}

function statCard(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { block: Of<'stats'>; r: Reading; e: number },
): void {
  const { block, r } = spec;
  const color = block.tone ? shade(block.tone, p, 'brand') : readingColor(p, r);
  panel(g, p, [8, 24, 84, 58]);
  label(g, f, pick(block.text, r.name), [14, 34], p.soft);
  const text = `${counted(r.text, spec.e)}${block.unit ?? r.unit}`;
  write(g, text, 14, 68, { size: text.length > 6 ? 20 : 28, family: f.num, color });
  if (block.arrow !== false && r.signed) {
    arrow(g, [82, 38], r.value >= 0, color);
  }
}

export function stats(block: Of<'stats'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const metric = block.metric ?? defaultMetric(ctx.data);
    const r = reading(ctx.data, metric);
    if (!r) {
      empty(g, p, f, 'No data for this number. Paste your wallet.');
      return;
    }
    statCard(g, p, f, { block, r, e: phase(t, 0.1, 0.7) });
    compareLines(g, p, f, block.compare ?? (metric === 'wallet' ? 'sol' : 'none'), ctx.data);
    const sub = { size: 3.6, family: f.sans, color: p.soft, align: 'center' as const };
    paragraph(g, pick(block.sub, range()), [50, 108, 84], sub);
  };
}

const scales = { m: 1.1, l: 1.4, xl: 1.7 } as const;

export function counter(block: Of<'counter'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const r = reading(ctx.data, block.metric ?? defaultMetric(ctx.data));
    if (!r) {
      empty(g, p, f, 'No data for this counter.');
      return;
    }
    const text = r.text.replace(',', '.').replace('%', '');
    const chars = Array.from(counted(text, phase(t, 0.1, 0.8)).padStart(text.length));
    const scale = Math.min(scales[block.size ?? 'l'], (88 / chars.length - 1.6) / 13);
    const w = 13 * scale;
    const h = 22 * scale;
    const start = 50 - (chars.length * (w + 1.6) - 1.6) / 2;
    chars.forEach((char, k) => {
      g.fillStyle = mix(shade(block.tone, p, 'brand'), p.a, 0.22);
      rounded(g, [start + k * (w + 1.6), 56 - h / 2, w, h], 1.6);
      g.fill();
      write(g, char, start + k * (w + 1.6) + w / 2, 56 + h * 0.3, {
        size: 18 * scale,
        family: f.num,
        color: shade(block.tone, p, 'brand'),
        align: 'center',
      });
    });
    label(g, f, pick(block.text, r.name), [50, 56 + h / 2 + 10, 'center'], p.soft);
  };
}

export type Series = { values: number[]; daily: number[]; labels: string[]; signed: boolean };

export function series(data: Data, source: 'wallet' | 'launch'): Series | null {
  const { week } = data;
  if (source === 'wallet') {
    return week
      ? {
          values: week.days,
          daily: steps(week),
          labels: week.days.map((_, k) => weekday(k)),
          signed: true,
        }
      : null;
  }
  const first = data.survival?.cohorts.find((item) => item.total > 0);
  const groups = (first?.groups ?? []).filter((group) => group.total >= 5).slice(0, 6);
  const values = groups.map((group) => share(group.alive, group.total));
  return groups.length
    ? { values, daily: values, labels: groups.map((group) => group.dex), signed: false }
    : null;
}

export function plot(data: Series, box: Box): (value: number) => number {
  const low = Math.min(0, ...data.daily, ...data.values);
  const span = Math.max(0, ...data.daily, ...data.values) - low || 1;
  return (value) => box[1] + box[3] - ((value - low) / span) * box[3];
}

function lineChart(g: Pen, p: Palette, data: Series, spec: { color: string; t: number }): void {
  const { color } = spec;
  const box: Box = [10, 36, 80, 56];
  const y = plot(data, box);
  const x = (k: number): number => box[0] + (k / Math.max(1, data.values.length - 1)) * box[2];
  g.strokeStyle = p.soft;
  g.lineWidth = 0.3;
  g.beginPath();
  g.moveTo(box[0], y(0));
  g.lineTo(box[0] + box[2], y(0));
  g.stroke();
  g.save();
  g.beginPath();
  g.rect(0, 0, 10 + 82 * phase(spec.t, 0, 0.85), 200);
  g.clip();
  g.strokeStyle = color;
  g.lineWidth = 1.1;
  g.lineJoin = 'round';
  g.beginPath();
  data.values.forEach((value, k) =>
    k === 0 ? g.moveTo(x(k), y(value)) : g.lineTo(x(k), y(value)),
  );
  g.stroke();
  g.restore();
  const end = data.values.length - 1;
  g.globalAlpha = phase(spec.t, 0.8, 0.2);
  g.fillStyle = color;
  g.beginPath();
  g.arc(x(end), y(data.values[end] ?? 0), 1.8, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
}

function barChart(g: Pen, p: Palette, data: Series, spec: { color: string; t: number }): void {
  const { color } = spec;
  const box: Box = [10, 36, 80, 56];
  const y = plot(data, box);
  const slot = box[2] / data.daily.length;
  data.daily.forEach((value, k) => {
    g.fillStyle = data.signed ? hue(p, value) : color;
    const grown = Math.max(0.8, Math.abs(y(value) - y(0)) * cascade(spec.t, k, data.daily.length));
    const top = y(value) < y(0) ? y(0) - grown : y(0);
    rounded(g, [box[0] + k * slot + slot * 0.15, top, slot * 0.7, grown], 1);
    g.fill();
  });
}

function donut(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { ratio: number; color: string; t: number },
): void {
  const { color } = spec;
  const ratio = spec.ratio * phase(spec.t, 0, 0.8);
  g.lineWidth = 8;
  g.strokeStyle = mix(p.b, p.a, 0.15);
  g.beginPath();
  g.arc(50, 66, 24, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(50, 66, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  g.stroke();
  g.lineCap = 'butt';
  write(g, `${Math.round(ratio * 100)}%`, 50, 74, {
    size: 20,
    family: f.num,
    color,
    align: 'center',
  });
}

function heat(g: Pen, p: Palette, data: Series, spec: { color: string; t: number }): void {
  const { color } = spec;
  const slot = 80 / data.daily.length;
  const top = Math.max(...data.daily.map((value) => Math.abs(value)), 0.0001);
  data.daily.forEach((value, k) => {
    g.globalAlpha =
      (0.2 + 0.8 * (Math.abs(value) / top)) * cascade(spec.t, k, data.daily.length, 0.2);
    g.fillStyle = data.signed ? hue(p, value) : color;
    rounded(g, [10 + k * slot + 0.6, 40, slot - 1.2, 40], 1.6);
    g.fill();
  });
  g.globalAlpha = 1;
}

function drawChart(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { kind: string; data: Series; color: string; t: number },
): void {
  const { kind, data, color, t } = spec;
  if (kind === 'line') {
    lineChart(g, p, data, { color, t });
  } else if (kind === 'donut') {
    const ratio = data.signed
      ? data.daily.filter((value) => value > 0).length / data.daily.length
      : (data.values[0] ?? 0) / 100;
    donut(g, p, f, { ratio, color, t });
  } else if (kind === 'heat') {
    heat(g, p, data, { color, t });
  } else {
    barChart(g, p, data, { color, t });
  }
}

export function chart(block: Of<'chart'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const source = block.source ?? (ctx.data.week ? 'wallet' : 'launch');
    const data = series(ctx.data, source);
    if (!data) {
      empty(g, p, f, 'No data for this chart.');
      return;
    }
    const color = shade(block.tone, p, 'brand');
    write(g, pick(block.text, source === 'wallet' ? 'weekly path' : 'launches'), 50, 26, {
      size: 6,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
    });
    drawChart(g, p, f, { kind: block.kind ?? 'line', data, color, t });
    const names = block.kind === 'donut' ? [] : data.labels;
    names.forEach((name, k) => {
      const slot = 80 / data.labels.length;
      label(g, f, name.slice(0, 6), [10 + k * slot + slot / 2, 100, 'center'], p.soft);
    });
    paragraph(g, pick(block.sub, range()), [50, 112, 84], {
      size: 3.4,
      family: f.sans,
      color: p.soft,
      align: 'center',
    });
  };
}
