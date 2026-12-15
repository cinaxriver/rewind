import {
  badge,
  code,
  note,
  polaroid,
  quote,
  stamp,
  ticket,
  title,
  type Ctx,
  type Of,
  type Paint,
} from './blocks';
import { title as capitalize } from './cards';
import { chart, counter, stats } from './charts';
import { checklist, marquee, pattern, postcard, receipt, wordcloud } from './extras';
import { compare, doodle, route, timeline } from './layouts';
import {
  calendar,
  gauge,
  leaderboard,
  matrix,
  progress,
  rings,
  scoreboard,
  sparkline,
  thermometer,
} from './meters';
import {
  cover,
  passport,
  stamps,
  survivalPage,
  sign,
  share,
  weekday,
  phase,
  pop,
  type Sheet,
  type Sticker,
} from './paint';
import { codeOf, type Block, type Data, type Recipe } from './recipe';
import { halftone, tally, visas } from './wrapped';

function tone(value: number): 'up' | 'down' {
  return value < 0 ? 'down' : 'up';
}

function stickers(data: Data): Partial<Record<Block['type'], Sticker[]>> {
  const { week, survival } = data;
  const first = survival?.cohorts.find((cohort) => cohort.total > 0);
  return {
    passport: week
      ? [
          { text: capitalize(week.word), tone: 'plain' },
          { text: `SOL ${sign(week.sol)}%`, tone: tone(week.sol) },
        ]
      : [],
    stamps:
      week && week.trades > 0
        ? [
            { text: `${weekday(week.best)} was the best day`, tone: 'up' },
            { text: `${week.trades}${week.more ? '+' : ''} trades`, tone: 'plain' },
          ]
        : [],
    'survival-page': first
      ? [
          {
            text: `${share(first.alive, first.total)}% alive`,
            tone: tone(share(first.alive, first.total) - 50),
          },
        ]
      : [],
  };
}

type Maker = (block: Block, ctx: Ctx) => Paint | null;

function isOf<T extends Block['type']>(block: Block, type: T): block is Of<T> {
  return block.type === type;
}

function when<T extends Block['type']>(type: T, make: (block: Of<T>, ctx: Ctx) => Paint): Maker {
  return (block, ctx) => (isOf(block, type) ? make(block, ctx) : null);
}

const makers: Maker[] = [
  when('cover', (_, ctx) => cover(ctx.recipe.title, ctx.wallet)),
  when('passport', (_, ctx) => passport(ctx.data.week, ctx.wallet)),
  when('stamps', (_, ctx) => stamps(ctx.data.week, ctx.wallet)),
  when('survival-page', (_, ctx) => survivalPage(ctx.data.survival)),
  when('title', title),
  when('note', note),
  when('quote', quote),
  when('doodle', doodle),
  when('ticket', ticket),
  when('polaroid', polaroid),
  when('badge', badge),
  when('code', code),
  when('stamp', stamp),
  when('stats', stats),
  when('counter', counter),
  when('chart', chart),
  when('timeline', timeline),
  when('route', route),
  when('compare', compare),
  when('marquee', marquee),
  when('pattern', pattern),
  when('receipt', receipt),
  when('postcard', postcard),
  when('checklist', checklist),
  when('visas', visas),
  when('tally', tally),
  when('halftone', halftone),
  when('wordcloud', wordcloud),
  when('progress', progress),
  when('gauge', gauge),
  when('thermometer', thermometer),
  when('rings', rings),
  when('leaderboard', leaderboard),
  when('calendar', calendar),
  when('sparkline', sparkline),
  when('scoreboard', scoreboard),
  when('matrix', matrix),
];

const objects = new Set<Block['type']>([
  'badge',
  'ticket',
  'postcard',
  'polaroid',
  'quote',
  'stamp',
]);
const texts = new Set<Block['type']>([
  'title',
  'note',
  'code',
  'marquee',
  'pattern',
  'doodle',
  'cover',
]);

function arrive(type: Block['type'], paint: Paint): Paint {
  if (objects.has(type)) {
    return (g, p, f, t) =>
      pop(g, { x: 50, y: 66, e: phase(t, 0.05, 0.55) }, () => paint(g, p, f, t));
  }
  if (texts.has(type)) {
    return (g, p, f, t) => {
      const e = phase(t, 0.05, 0.55);
      g.globalAlpha = e;
      g.translate(0, (1 - e) * 10);
      paint(g, p, f, t);
    };
  }
  return paint;
}

function painter(block: Block, ctx: Ctx): Paint | null {
  for (const make of makers) {
    const paint = make(block, ctx);
    if (paint) {
      return arrive(block.type, paint);
    }
  }
  return null;
}

const pageNames: Record<string, string> = {
  cover: '',
  passport: 'your type',
  stamps: 'day by day',
  'survival-page': 'who survived',
  title: 'the title',
  stats: 'the number',
  chart: 'the shape',
  timeline: 'the timeline',
  note: 'notes',
  ticket: 'your ticket',
  polaroid: 'a moment',
  badge: 'the badge',
  quote: 'said it',
  route: 'the route',
  counter: 'counting',
  compare: 'side by side',
  code: 'scan me',
  doodle: 'doodles',
  stamp: 'approved',
  marquee: 'breaking',
  progress: 'progress',
  gauge: 'the gauge',
  receipt: 'the receipt',
  leaderboard: 'top list',
  calendar: 'the month',
  sparkline: 'the trend',
  pattern: 'the pattern',
  checklist: 'to do',
  wordcloud: 'the words',
  visas: 'the visas',
  tally: 'the tally',
  halftone: 'the heat',
  scoreboard: 'the score',
  postcard: 'postcard',
  thermometer: 'temperature',
  matrix: 'the matrix',
  rings: 'the rings',
};

export function sheets(recipe: Recipe, data: Data, wallet: string): Sheet[] {
  const marks = recipe.blocks.some((block) => block.type === 'stickers') ? stickers(data) : {};
  const ctx = { data, wallet, recipe, code: codeOf(recipe) };
  return recipe.blocks.flatMap((block, k) => {
    const paint = painter(block, ctx);
    return paint
      ? [
          {
            id: `${block.type}-${k}`,
            name: pageNames[block.type] ?? block.type,
            paint,
            stickers: marks[block.type] ?? [],
          },
        ]
      : [];
  });
}
