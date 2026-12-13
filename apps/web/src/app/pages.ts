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

function painter(block: Block, ctx: Ctx): Paint | null {
  for (const make of makers) {
    const paint = make(block, ctx);
    if (paint) {
      return paint;
    }
  }
  return null;
}

const pageNames: Record<string, string> = {
  cover: 'cover',
  passport: 'passport',
  stamps: 'stamps',
  'survival-page': 'launches',
  title: 'title',
  stats: 'number',
  chart: 'chart',
  timeline: 'timeline',
  note: 'notes',
  ticket: 'ticket',
  polaroid: 'photo',
  badge: 'badge',
  quote: 'quote',
  route: 'route',
  counter: 'counter',
  compare: 'table',
  code: 'code',
  doodle: 'doodle',
  stamp: 'seal',
  marquee: 'marquee',
  progress: 'progress',
  gauge: 'gauge',
  receipt: 'receipt',
  leaderboard: 'leaders',
  calendar: 'calendar',
  sparkline: 'sparkline',
  pattern: 'pattern',
  checklist: 'checklist',
  wordcloud: 'words',
  visas: 'visas',
  tally: 'tally',
  halftone: 'halftone',
  scoreboard: 'score',
  postcard: 'postcard',
  thermometer: 'thermo',
  matrix: 'matrix',
  rings: 'rings',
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
