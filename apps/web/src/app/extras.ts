import { barcode, pick, seeded, shade, strip, type Ctx, type Of, type Paint } from './blocks';
import {
  label,
  mix,
  paragraph,
  cascade,
  phase,
  pop,
  rounded,
  sign,
  tall,
  write,
  type Fonts,
  type Palette,
  type Pen,
} from './paint';

const turn = Math.PI / 180;
const ink = '#1A191C';
const sheet = '#FFFDF6';

export function pairs(
  items: string[] | undefined,
  fallback: [string, string][],
): [string, string][] {
  if (!items?.length) {
    return fallback;
  }
  return items.map((item) => {
    const [name = '', value = ''] = item.split('|').map((part) => part.trim());
    return [name, value];
  });
}

function turned(g: Pen, at: [number, number, number], draw: () => void): void {
  g.save();
  g.translate(at[0], at[1]);
  g.rotate(at[2] * turn);
  draw();
  g.restore();
}

function measure(g: Pen, text: string, style: { size: number; family: string }): number {
  g.save();
  g.globalAlpha = 0;
  write(g, text, 0, 0, { ...style, color: '#000000' });
  const width = g.measureText(text).width;
  g.restore();
  return width;
}

const thickness = { m: 11, l: 16, xl: 22 } as const;
const kinds = ['solid', 'outline', 'stripes'] as const;
type Band = {
  y: number;
  h: number;
  text: string;
  color: string;
  kind: (typeof kinds)[number];
  shift: number;
};

function fillBand(g: Pen, p: Palette, band: Band): void {
  g.save();
  g.beginPath();
  g.rect(-60, band.y, 220, band.h);
  g.clip();
  if (band.kind === 'solid') {
    g.fillStyle = band.color;
    g.fillRect(-60, band.y, 220, band.h);
  } else if (band.kind === 'outline') {
    g.strokeStyle = band.color;
    g.lineWidth = 1.4;
    g.strokeRect(-60, band.y, 220, band.h);
  } else {
    g.fillStyle = mix(band.color, p.a, 0.8);
    g.fillRect(-60, band.y, 220, band.h);
    g.strokeStyle = mix(band.color, p.a, 0.45);
    g.lineWidth = 1.6;
    for (let x = -80; x < 160; x += 4.5) {
      g.beginPath();
      g.moveTo(x, band.y + band.h);
      g.lineTo(x + band.h, band.y);
      g.stroke();
    }
  }
  g.restore();
}

function bandInk(p: Palette, band: Band): string {
  if (band.kind === 'solid') {
    return p.a;
  }
  return band.kind === 'outline' ? band.color : mix(band.color, ink, 0.55);
}

function tile(g: Pen, f: Fonts, color: string, band: Band): void {
  const size = band.h * 0.7;
  const text = `${band.text}  •  `;
  const step = Math.max(measure(g, text, { size, family: f.num }), 12);
  for (let x = band.shift - step * 2; x < 150; x += step) {
    write(g, text, x, band.y + band.h * 0.74, { size, family: f.num, color });
  }
}

export function marquee(block: Of<'marquee'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const h = thickness[block.size ?? 'l'];
    const count = block.count ?? 2;
    const phrases = [
      pick(block.text, ctx.data.week?.word ?? 'rewind').toUpperCase(),
      pick(block.sub, 'on solana').toUpperCase(),
      'this week'.toUpperCase(),
    ];
    const start = Math.max(0, kinds.indexOf(block.kind ?? 'solid'));
    turned(g, [50, tall / 2, block.angle ?? -12], () => {
      Array.from({ length: count }, (_, k) => {
        const band: Band = {
          y: (k - (count - 1) / 2) * (h + 3) - h / 2,
          h,
          text: phrases[k] ?? 'rewind',
          color: shade(block.tone, p, 'brand'),
          kind: kinds[(start + k) % 3] ?? 'solid',
          shift: k * 14,
        };
        fillBand(g, p, band);
        tile(g, f, bandInk(p, band), band);
        return band;
      });
    });
    edges(g);
  };
}

type Fill = (g: Pen, color: string, step: number) => void;

const patterns: Record<NonNullable<Of<'pattern'>['kind']>, Fill> = {
  dots: (g, color, step) => {
    g.fillStyle = color;
    for (let y = -step; y < 160; y += step) {
      for (let x = -step; x < 160; x += step) {
        g.beginPath();
        g.arc(x + (Math.round(y / step) % 2) * (step / 2), y, step * 0.18, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  stripes: (g, color, step) => {
    g.fillStyle = color;
    for (let x = -160; x < 160; x += step * 2) {
      g.fillRect(x, -60, step, 260);
    }
  },
  grid: (g, color, step) => {
    g.strokeStyle = color;
    g.lineWidth = 0.4;
    for (let x = -160; x < 160; x += step) {
      g.strokeRect(x, -60, 0, 260);
      g.strokeRect(-60, x, 260, 0);
    }
  },
  waves: (g, color, step) => {
    g.strokeStyle = color;
    g.lineWidth = 0.7;
    for (let y = -60; y < 200; y += step) {
      g.beginPath();
      for (let x = -60; x <= 160; x += 2) {
        g.lineTo(x, y + Math.sin(x / (step * 0.5)) * step * 0.25);
      }
      g.stroke();
    }
  },
  checks: (g, color, step) => {
    g.fillStyle = color;
    for (let y = -160; y < 160; y += step) {
      for (let x = -160; x < 160; x += step) {
        if ((Math.round(x / step) + Math.round(y / step)) % 2 === 0) {
          g.fillRect(x, y, step, step);
        }
      }
    }
  },
  zigzag: (g, color, step) => {
    g.strokeStyle = color;
    g.lineWidth = 0.8;
    for (let y = -60; y < 200; y += step) {
      g.beginPath();
      for (let x = -60; x <= 160; x += step / 2) {
        g.lineTo(x, y + (Math.round(x / (step / 2)) % 2 ? step * 0.3 : 0));
      }
      g.stroke();
    }
  },
};

const spacing = { m: 5, l: 8, xl: 12 } as const;

function plate(
  g: Pen,
  p: Palette,
  f: Fonts,
  spec: { text: string; sub: string; color: string },
): void {
  write(g, spec.text, 50, tall / 2 + 6, {
    size: 16,
    family: f.num,
    color: spec.color,
    align: 'center',
    max: 90,
  });
  label(g, f, spec.sub, [50, tall / 2 + 16, 'center'], p.soft);
}

function edges(g: Pen): void {
  const fade = g.createLinearGradient(0, 0, 100, 0);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.14, 'rgba(0,0,0,1)');
  fade.addColorStop(0.86, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(-60, -60, 220, tall + 120);
  g.restore();
}

function vignette(g: Pen): void {
  const glow = g.createRadialGradient(50, tall / 2, 0, 50, tall / 2, 66);
  glow.addColorStop(0, 'rgba(0,0,0,0)');
  glow.addColorStop(0.3, 'rgba(0,0,0,0)');
  glow.addColorStop(0.62, 'rgba(0,0,0,1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.shadowColor = 'transparent';
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = glow;
  g.fillRect(-60, -60, 220, tall + 120);
  g.restore();
}

export function pattern(block: Of<'pattern'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const color = shade(block.tone, p, 'brand');
    g.save();
    turned(g, [50, tall / 2, block.angle ?? 0], () => {
      g.translate(-50, -tall / 2);
      patterns[block.kind ?? 'dots'](g, mix(color, p.a, 0.7), spacing[block.size ?? 'l']);
    });
    g.restore();
    vignette(g);
    plate(g, p, f, {
      text: pick(block.text, ctx.data.week?.word ?? 'rewind').toUpperCase(),
      sub: pick(block.sub, block.kind ?? 'dots'),
      color,
    });
  };
}

function zigzag(g: Pen, box: [number, number, number, number]): void {
  const [x, y, w, h] = box;
  g.beginPath();
  g.moveTo(x, y);
  for (let k = 0; k <= w / 2; k += 1) {
    g.lineTo(x + k * 2, y + (k % 2 ? 1.6 : 0));
  }
  g.lineTo(x + w, y + h);
  for (let k = w / 2; k >= 0; k -= 1) {
    g.lineTo(x + k * 2, y + h - (k % 2 ? 1.6 : 0));
  }
  g.closePath();
}

function leader(g: Pen, f: Fonts, row: [string, string], y: number): void {
  const style = { size: 3.6, family: f.mono, color: ink };
  write(g, row[0].toUpperCase(), 3, y, style);
  write(g, row[1], 57, y, { ...style, align: 'right' });
  g.fillStyle = mix(ink, sheet, 0.7);
  for (let x = 30; x < 48; x += 1.6) {
    g.fillRect(x, y - 0.4, 0.5, 0.5);
  }
}

function groceries(data: Ctx['data']): [string, string][] {
  const { week } = data;
  if (!week) {
    return [
      ['connect wallet', '1'],
      ['paste address', '1'],
      ['open recipe', '1'],
    ];
  }
  return [
    ['sol this week', `${sign(week.sol)}%`],
    ['your wallet', `${sign(week.me)}%`],
    ['trades', `${week.trades}`],
    ['word', week.word],
  ];
}

function receiptBody(
  g: Pen,
  f: Fonts,
  spec: { rows: [string, string][]; block: Of<'receipt'> },
): void {
  write(g, pick(spec.block.text, 'REWIND MARKET').toUpperCase(), 30, 12, {
    size: 6,
    family: f.num,
    color: ink,
    align: 'center',
  });
  write(g, new Date().toLocaleDateString('en-US'), 30, 18, {
    size: 3,
    family: f.mono,
    color: mix(ink, sheet, 0.5),
    align: 'center',
  });
  spec.rows.slice(0, 7).forEach((row, k) => leader(g, f, row, 28 + k * 7));
  const y = 32 + Math.min(spec.rows.length, 7) * 7;
  g.fillStyle = ink;
  g.fillRect(3, y - 3, 54, 0.5);
  write(g, 'TOTAL', 3, y + 5, { size: 5, family: f.num, color: ink });
  write(g, `${spec.rows.length} items`, 57, y + 5, {
    size: 5,
    family: f.num,
    color: ink,
    align: 'right',
  });
  barcode(g, ink, spec.block.text ?? 'receipt', [8, y + 12, 44, 8]);
  write(g, pick(spec.block.sub, 'thank you for trading').toUpperCase(), 30, y + 27, {
    size: 2.8,
    family: f.mono,
    color: mix(ink, sheet, 0.5),
    align: 'center',
  });
}

export function receipt(block: Of<'receipt'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const rows = pairs(block.items, groceries(ctx.data));
    const h = 52 + Math.min(rows.length, 7) * 7;
    g.save();
    g.beginPath();
    g.rect(0, 0, 100, 20 + (h + 12) * phase(t, 0, 0.9));
    g.clip();
    turned(g, [20, 22, block.angle ?? 2], () => {
      g.fillStyle = 'rgb(0 0 0 / 0.14)';
      zigzag(g, [1.2, 2, 60, h]);
      g.fill();
      g.fillStyle = sheet;
      zigzag(g, [0, 0, 60, h]);
      g.fill();
      receiptBody(g, f, { rows, block });
    });
    g.translate(50, 0);
    strip(g, shade(block.tone, p, 'sun'), 22);
    g.restore();
  };
}

function stampBox(g: Pen, p: Palette, color: string, round: boolean): void {
  g.fillStyle = mix(color, p.a, 0.7);
  g.strokeStyle = color;
  g.lineWidth = 0.6;
  rounded(g, [0, 0, 14, 16], round ? 7 : 1);
  g.fill();
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.arc(7, 7, 3, 0, Math.PI * 2);
  g.fill();
  g.fillRect(3, 11.5, 8, 1.2);
}

function postmark(g: Pen, color: string): void {
  g.strokeStyle = color;
  g.lineWidth = 0.5;
  g.beginPath();
  g.arc(0, 0, 6.5, 0, Math.PI * 2);
  g.stroke();
  for (let k = 0; k < 4; k += 1) {
    g.beginPath();
    for (let x = 8; x <= 24; x += 1) {
      g.lineTo(x, -4 + k * 2.7 + Math.sin(x * 0.9) * 0.7);
    }
    g.stroke();
  }
}

function face(g: Pen, p: Palette, spec: { color: string; message: string; family: string }): void {
  g.fillStyle = 'rgb(0 0 0 / 0.14)';
  rounded(g, [0.8, 2, 84, 58], 2);
  g.fill();
  g.fillStyle = sheet;
  rounded(g, [0, 0, 84, 58], 2);
  g.fill();
  g.fillStyle = spec.color;
  for (let x = 2; x < 80; x += 7) {
    g.fillRect(x, 1.5, 4, 1.2);
    g.fillRect(x, 55.3, 4, 1.2);
  }
  g.fillStyle = mix(ink, sheet, 0.75);
  g.fillRect(42, 8, 0.4, 42);
  paragraph(g, spec.message, [6, 14, 31], {
    size: 4.2,
    family: spec.family,
    color: ink,
  });
  turned(g, [66, 8, 0], () => stampBox(g, p, spec.color, spec.family.length % 2 === 0));
  turned(g, [56, 22, 0], () => postmark(g, mix(ink, sheet, 0.4)));
}

export function postcard(block: Of<'postcard'>, ctx: Ctx): Paint {
  return (g, p, f) => {
    const lines = block.items?.length
      ? block.items
      : [pick(block.sub, 'dear reader'), 'solana', 'rewind'];
    turned(g, [8, 36, block.angle ?? -3], () => {
      face(g, p, {
        color: shade(block.tone, p, 'down'),
        message: pick(block.text, ctx.data.week?.meaning ?? 'wish you were here'),
        family: block.shape === 'circle' ? f.mono : f.hand,
      });
      lines.slice(0, 3).forEach((line, k) => {
        write(g, line, 47, 36 + k * 6, {
          size: 3.4,
          family: f.hand,
          color: ink,
        });
        g.fillRect(47, 37.5 + k * 6, 31, 0.25);
      });
    });
    if (block.tape !== false) {
      g.save();
      g.translate(50, 0);
      strip(g, shade('sun', p, 'sun'), 36);
      g.restore();
    }
  };
}

const marks = {
  check: (g: Pen) => {
    g.moveTo(-1.6, 0);
    g.lineTo(-0.4, 1.4);
    g.lineTo(2, -1.8);
  },
  cross: (g: Pen) => {
    g.moveTo(-1.6, -1.6);
    g.lineTo(1.6, 1.6);
    g.moveTo(1.6, -1.6);
    g.lineTo(-1.6, 1.6);
  },
  star: (g: Pen) => {
    for (let k = 0; k < 10; k += 1) {
      const r = k % 2 ? 0.9 : 2.2;
      g.lineTo(Math.sin((k * Math.PI) / 5) * r, -Math.cos((k * Math.PI) / 5) * r);
    }
    g.closePath();
  },
};

function todo(
  g: Pen,
  p: Palette,
  spec: {
    y: number;
    text: string;
    done: boolean;
    color: string;
    family: string;
    kind: keyof typeof marks;
  },
): void {
  g.strokeStyle = mix(p.b, p.a, 0.4);
  g.lineWidth = 0.5;
  rounded(g, [10, spec.y - 3.6, 5, 5], 1);
  g.stroke();
  if (spec.done) {
    g.save();
    g.translate(12.5, spec.y - 1.1);
    g.strokeStyle = spec.color;
    g.lineWidth = 0.9;
    g.beginPath();
    marks[spec.kind](g);
    g.stroke();
    g.restore();
  }
  write(g, spec.text, 20, spec.y, {
    size: 4.6,
    family: spec.family,
    color: spec.done ? p.soft : p.b,
  });
  if (spec.done) {
    g.fillStyle = p.soft;
    g.fillRect(20, spec.y - 1.5, spec.text.length * 2.1, 0.4);
  }
}

function chores(block: Of<'checklist'>, ctx: Ctx): string[] {
  if (block.items?.length) {
    return block.items;
  }
  const last = ctx.data.week ? 'share the recipe' : 'paste an address';
  return ['connect a wallet', 'check SOL', 'review the stamps', last];
}

export function checklist(block: Of<'checklist'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const items = chores(block, ctx);
    const shown = items.slice(0, 8);
    write(g, pick(block.text, 'to do'), 50, 34, {
      size: 6,
      family: f.num,
      color: p.b,
      align: 'center',
      max: 90,
    });
    const done = block.count ?? Math.ceil(items.length / 2);
    g.save();
    g.translate(50, 72);
    g.scale(1.25, 1.25);
    g.translate(-36, -(44 + ((shown.length - 1) * 10) / 2));
    shown.forEach((text, k) => {
      const e = cascade(t, k, shown.length, 0.25);
      g.save();
      g.globalAlpha = e;
      g.translate((1 - e) * -10, 0);
      todo(g, p, {
        y: 44 + k * 10,
        text,
        done: k < done && phase(t, 0.6 + k * 0.07, 0.2) > 0.5,
        color: shade(block.tone, p, 'up'),
        family: block.font === 'mono' ? f.mono : f.hand,
        kind: block.kind ?? 'check',
      });
      g.restore();
    });
    g.restore();
  };
}

function words(block: Of<'wordcloud'>, ctx: Ctx): string[] {
  if (block.items?.length) {
    return block.items;
  }
  const { week } = ctx.data;
  return week
    ? [week.word, 'SOL', `${week.trades} trades`, 'stamps', 'week', 'market', 'wallet', 'rewind']
    : ['rewind', 'solana', 'wallet', 'week', 'market', 'launch', 'alive', 'stamps'];
}

type Rect = [number, number, number, number];

function free(placed: Rect[], box: Rect): boolean {
  return placed.every(
    (other) =>
      box[0] + box[2] < other[0] ||
      other[0] + other[2] < box[0] ||
      box[1] + box[3] < other[1] ||
      other[1] + other[3] < box[1],
  );
}

export function wordcloud(block: Of<'wordcloud'>, ctx: Ctx): Paint {
  return (g, p, f, t) => {
    const roll = seeded(`cloud${block.seed ?? 1}`);
    const palette = [shade(block.tone, p, 'brand'), p.b, p.up, p.down, p.soft];
    const placed: Rect[] = [];
    words(block, ctx)
      .slice(0, 8)
      .forEach((text, k) => {
        const size = Math.max(5, 15 - k * 1.5);
        const w = measure(g, text, { size, family: f.num });
        for (let n = 0; n < 400; n += 1) {
          const angle = n * 0.5 + roll(k) * 6;
          const x = 50 + Math.cos(angle) * n * 0.11 - w / 2;
          const y = tall / 2 + Math.sin(angle) * n * 0.11 + size / 2;
          const box: Rect = [x, y - size, w, size * 1.15];
          if (x > 3 && x + w < 97 && y - size > 14 && y < tall - 6 && free(placed, box)) {
            placed.push(box);
            const e = phase(t, 0.05 + k * 0.09, 0.4);
            pop(g, { x: x + w / 2, y: y - size / 2, e }, () =>
              write(g, text, x, y, {
                size,
                family: f.num,
                color: palette[k % palette.length] ?? p.b,
              }),
            );
            return;
          }
        }
      });
  };
}
