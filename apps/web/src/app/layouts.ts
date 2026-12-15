import { pick, seeded, shade, type Ctx, type Of, type Paint } from './blocks';
import {
  empty,
  hue,
  label,
  cascade,
  phase,
  pop,
  rounded,
  sign,
  steps,
  weekday,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';
import type { Data } from './recipe';

type Row = { name: string; note: string; value: number | null };

function split(item: string): string[] {
  return item.split('|').map((part) => part.trim());
}

function rowsOf(items: string[] | undefined, data: Data): Row[] {
  if (items?.length) {
    return items.map((item) => ({
      name: split(item)[0] ?? '',
      note: split(item)[1] ?? '',
      value: null,
    }));
  }
  return data.week
    ? steps(data.week).map((step, k) => ({
        name: weekday(k),
        note: `${sign(step)} pts`,
        value: step,
      }))
    : [];
}

export function timeline(block: Of<'timeline'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const rows = rowsOf(block.items, ctx.data);
    if (rows.length === 0) {
      empty(g, p, f, 'The timeline needs data or lines.');
      return;
    }
    write(g, pick(block.text, 'your week'), 50, 26, {
      size: 6,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
    });
    const gap = Math.min(15, 84 / rows.length);
    const top = 133 / 2 - ((rows.length - 1) * gap) / 2 + 4;
    g.strokeStyle = p.soft;
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(22, top);
    g.lineTo(22, top + (rows.length - 1) * gap * phase(t, 0, 0.8));
    g.stroke();
    rows.forEach((row, k) => {
      const e = cascade(t, k, rows.length);
      g.save();
      g.globalAlpha = e;
      g.translate((1 - e) * 8, 0);
      dot(g, p, f, {
        row,
        y: top + k * gap,
        color: row.value === null ? shade(block.tone, p, 'brand') : hue(p, row.value),
      });
      g.restore();
    });
  };
}

function dot(g: Pen, p: Palette, f: Fonts, spec: { row: Row; y: number; color: string }): void {
  const { row, y, color } = spec;
  g.fillStyle = color;
  g.beginPath();
  g.arc(22, y, 3, 0, Math.PI * 2);
  g.fill();
  write(g, row.name, 31, y + 1.6, { size: 5.2, family: f.sans, weight: 800, color: p.b });
  write(g, row.note, 92, y + 1.6, { size: 4.4, family: f.mono, color: p.soft, align: 'right' });
}

function stopsOf(items: string[] | undefined, data: Data): string[] {
  if (items && items.length >= 2) {
    return items;
  }
  const first = data.survival?.cohorts.find((item) => item.total > 0);
  const names = (first?.groups ?? []).slice(0, 5).map((group) => group.dex);
  return names.length >= 2 ? names : ['start', 'trade', 'weekend'];
}

function curve(g: Pen, points: { x: number; y: number }[], dotted: boolean): void {
  g.setLineDash(dotted ? [1.4, 1.8] : []);
  g.lineWidth = 0.9;
  g.beginPath();
  points.forEach((point, k) => {
    const before = points[k - 1];
    if (!before) {
      g.moveTo(point.x, point.y);
      return;
    }
    g.quadraticCurveTo(
      (before.x + point.x) / 2,
      Math.min(before.y, point.y) - 10,
      point.x,
      point.y,
    );
  });
  g.stroke();
  g.setLineDash([]);
}

export function route(block: Of<'route'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const names = stopsOf(block.items, ctx.data);
    const color = shade(block.tone, p, 'brand');
    const points = names.map((name, k) => ({
      name,
      x: 16 + (68 * k) / (names.length - 1),
      y: 54 + (k % 2) * 46 + k * 5,
    }));
    write(g, pick(block.text, 'route'), 50, 26, {
      size: 6,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
    });
    g.strokeStyle = color;
    g.save();
    g.beginPath();
    g.rect(0, 0, 14 + 74 * phase(t, 0, 0.85), 200);
    g.clip();
    curve(g, points, block.kind !== 'solid');
    g.restore();
    points.forEach((point, k) => {
      const e = cascade(t, k, points.length, 0.2);
      pop(g, { x: point.x, y: point.y, e }, () => marker(g, p, f, { point, k, color }));
    });
  };
}

function marker(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { point: { x: number; y: number; name: string }; k: number; color: string },
): void {
  const { point, k, color } = spec;
  g.fillStyle = color;
  g.beginPath();
  g.arc(point.x, point.y, 5, 0, Math.PI * 2);
  g.fill();
  write(g, String(k + 1), point.x, point.y + 1.9, {
    size: 5.2,
    family: f.num,
    color: p.a,
    align: 'center',
  });
  label(g, f, point.name.slice(0, 12), [point.x, point.y + (k % 2 ? 14 : -9), 'center'], p.b);
}

function numberOf(text: string | undefined): number | null {
  const value = Number.parseFloat((text ?? '').replace(',', '.').replace(/[^0-9.+-]/g, ''));
  return Number.isNaN(value) ? null : value;
}

function tableOf(items: string[] | undefined, data: Data): string[][] {
  if (items?.length) {
    return items.map(split);
  }
  const { week } = data;
  return week
    ? [
        ['return %', sign(week.me), sign(week.sol)],
        ['trades', String(week.trades), '—'],
        ['best day', weekday(week.best), '—'],
      ]
    : [];
}

function cellColor(p: Palette, mine: string | undefined, other: string | undefined): string {
  const a = numberOf(mine);
  const b = numberOf(other);
  return a !== null && b !== null && a > b ? p.up : p.b;
}

export function compare(block: Of<'compare'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const table = tableOf(block.items, ctx.data);
    if (table.length === 0) {
      empty(g, p, f, 'The comparison needs data or lines.');
      return;
    }
    const [left = 'you', right = 'SOL'] = split(pick(block.sub, 'you | SOL'));
    write(g, pick(block.text, 'comparison'), 50, 26, {
      size: 6,
      family: f.sans,
      weight: 900,
      color: p.b,
      align: 'center',
    });
    const shown = table.slice(0, 6);
    const top = 133 / 2 - (shown.length * 17) / 2 + 8;
    label(g, f, left, [66, top - 3, 'right'], p.soft);
    label(g, f, right, [88, top - 3, 'right'], p.soft);
    shown.forEach((row, k) => {
      const e = cascade(t, k, shown.length);
      g.save();
      g.globalAlpha = e;
      g.translate((1 - e) * -8, 0);
      line(g, p, f, { row, y: top + k * 17, tone: shade(block.tone, p, 'brand') });
      g.restore();
    });
  };
}

function line(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { row: string[]; y: number; tone: string },
): void {
  const { row, y, tone } = spec;
  g.fillStyle = tone;
  g.globalAlpha = 0.08;
  rounded(g, [8, y, 84, 14], 2.4);
  g.fill();
  g.globalAlpha = 1;
  write(g, row[0] ?? '', 12, y + 9, { size: 4.8, family: f.sans, weight: 800, color: p.b });
  write(g, row[1] ?? '', 66, y + 9.6, {
    size: 6.6,
    family: f.num,
    color: cellColor(p, row[1], row[2]),
    align: 'right',
  });
  write(g, row[2] ?? '', 88, y + 9.6, {
    size: 6.6,
    family: f.num,
    color: cellColor(p, row[2], row[1]),
    align: 'right',
  });
}

type Spot = { x: number; y: number; r: number };
type Roll = (k: number) => number;

function wobble(g: Pen, at: Spot, roll: Roll, turns: number): void {
  g.beginPath();
  for (let k = 0; k <= 40; k += 1) {
    const angle = (k / 40) * Math.PI * 2 * turns;
    const reach = at.r * (1 + 0.05 * Math.sin(k * 0.9) + roll(k) * 0.05) + k * 0.04;
    g.lineTo(at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach * 0.8);
  }
  g.stroke();
}

function star(g: Pen, at: Spot, roll: Roll): void {
  g.beginPath();
  for (let k = 0; k <= 10; k += 1) {
    const angle = (k / 5) * Math.PI * 2 * 0.5 * 2 - Math.PI / 2;
    const reach = (k % 2 ? 0.4 : 1) * at.r * (0.95 + roll(k) * 0.1);
    g.lineTo(at.x + Math.cos(angle * 1) * reach, at.y + Math.sin(angle) * reach);
  }
  g.stroke();
}

function squiggle(g: Pen, at: Spot): void {
  g.beginPath();
  for (let k = 0; k <= 30; k += 1) {
    g.lineTo(at.x - at.r + (k / 30) * at.r * 2, at.y + Math.sin(k * 0.9) * at.r * 0.28);
  }
  g.stroke();
}

function spiral(g: Pen, at: Spot): void {
  g.beginPath();
  for (let k = 0; k <= 60; k += 1) {
    const reach = (k / 60) * at.r;
    g.lineTo(at.x + Math.cos(k * 0.34) * reach, at.y + Math.sin(k * 0.34) * reach);
  }
  g.stroke();
}

function heart(g: Pen, at: Spot): void {
  g.beginPath();
  g.moveTo(at.x, at.y + at.r * 0.8);
  g.bezierCurveTo(
    at.x - at.r * 1.4,
    at.y - at.r * 0.2,
    at.x - at.r * 0.5,
    at.y - at.r * 1.1,
    at.x,
    at.y - at.r * 0.3,
  );
  g.bezierCurveTo(
    at.x + at.r * 0.5,
    at.y - at.r * 1.1,
    at.x + at.r * 1.4,
    at.y - at.r * 0.2,
    at.x,
    at.y + at.r * 0.8,
  );
  g.stroke();
}

function arrow(g: Pen, at: Spot, roll: Roll): void {
  const tip = { x: at.x + at.r, y: at.y - at.r * 0.3 };
  g.beginPath();
  g.moveTo(at.x - at.r, at.y + at.r * 0.5);
  g.quadraticCurveTo(at.x, at.y - at.r * (0.5 + roll(1) * 0.6), tip.x, tip.y);
  g.moveTo(tip.x - 3.4, tip.y - 2.4);
  g.lineTo(tip.x, tip.y);
  g.lineTo(tip.x - 3.8, tip.y + 1.8);
  g.stroke();
}

function cross(g: Pen, at: Spot): void {
  g.beginPath();
  g.moveTo(at.x - at.r * 0.6, at.y - at.r * 0.6);
  g.lineTo(at.x + at.r * 0.6, at.y + at.r * 0.6);
  g.moveTo(at.x + at.r * 0.6, at.y - at.r * 0.6);
  g.lineTo(at.x - at.r * 0.6, at.y + at.r * 0.6);
  g.stroke();
}

function draw(g: Pen, shape: string, at: Spot, roll: Roll): void {
  const table: Record<string, () => void> = {
    arrow: () => arrow(g, at, roll),
    circle: () => wobble(g, at, roll, 1.12),
    star: () => star(g, at, roll),
    squiggle: () => squiggle(g, at),
    spiral: () => spiral(g, at),
    heart: () => heart(g, at),
    cross: () => cross(g, at),
  };
  (table[shape] ?? table['squiggle'])?.();
}

export function doodle(block: Of<'doodle'>, ctx: Ctx): Paint {
  return (g, p) => {
    const shapes = block.items?.length
      ? block.items
      : ['arrow', 'circle', 'star', 'squiggle', 'spiral', 'heart'];
    const roll = seeded(`${ctx.code}${block.seed ?? 0}`);
    g.strokeStyle = shade(block.tone, p, 'brand');
    g.lineWidth = 1;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    shapes.slice(0, 8).forEach((shape, k) => {
      const at = {
        x: 28 + (k % 2) * 44 + (roll(k) - 0.5) * 8,
        y: 38 + Math.floor(k / 2) * 26 + (roll(k + 40) - 0.5) * 6,
        r: 10 + roll(k + 80) * 4,
      };
      draw(g, shape.trim().toLowerCase(), at, (n) => roll(n + k * 7));
    });
    g.lineCap = 'butt';
  };
}
