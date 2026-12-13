import { z } from 'zod';

import { Block } from './block';
import type { Texture } from './paint';
import type { Week } from './week';

export type Survival = {
  min: number;
  cohorts: {
    days: number;
    total: number;
    alive: number;
    groups: { dex: string; total: number; alive: number }[];
  }[];
};

export type Data = { week?: Week; survival?: Survival };

const dataTypes = ['week', 'survival'] as const;
export type { Block };

export const skinIds = [
  'candy',
  'pistachio',
  'ice',
  'sunset',
  'lavender',
  'mint',
  'kraft',
  'midnight',
  'cherry',
  'graphite',
  'sand',
  'ocean',
  'neon',
  'lemon',
  'coral',
  'marigold',
  'cobalt',
  'parchment',
] as const;
export type SkinId = (typeof skinIds)[number];

export type Skin = {
  name: string;
  a: string;
  b: string;
  night: [string, string];
  texture: Texture;
};

export const skins: Record<SkinId, Skin> = {
  candy: {
    name: 'candy',
    a: '#FFF0DC',
    b: '#FF5C93',
    night: ['#2B1520', '#FF8FB4'],
    texture: 'dots',
  },
  pistachio: {
    name: 'pistachio',
    a: '#DDF5B8',
    b: '#2F6B1F',
    night: ['#14210F', '#B5E27A'],
    texture: 'grid',
  },
  ice: { name: 'ice', a: '#D6F1FF', b: '#1F5FD6', night: ['#0E1A2E', '#8FC4FF'], texture: 'lined' },
  sunset: {
    name: 'sunset',
    a: '#FFE3C7',
    b: '#D9480F',
    night: ['#2B1308', '#FF9A5C'],
    texture: 'lined',
  },
  lavender: {
    name: 'lavender',
    a: '#EADFFF',
    b: '#5B2FB8',
    night: ['#1B1330', '#C4A8FF'],
    texture: 'dots',
  },
  mint: {
    name: 'mint',
    a: '#DCF7EC',
    b: '#0B7A5A',
    night: ['#0B1F1A', '#6FE3BE'],
    texture: 'grid',
  },
  kraft: {
    name: 'kraft',
    a: '#D9B98A',
    b: '#3B2412',
    night: ['#231A10', '#E3C08C'],
    texture: 'kraft',
  },
  midnight: {
    name: 'midnight',
    a: '#101A3A',
    b: '#F2C14E',
    night: ['#080D1F', '#F2C14E'],
    texture: 'grid',
  },
  cherry: {
    name: 'cherry',
    a: '#FBE3E4',
    b: '#A3112B',
    night: ['#2A0A10', '#FF6B80'],
    texture: 'linen',
  },
  graphite: {
    name: 'graphite',
    a: '#E8E8E6',
    b: '#1B1B1B',
    night: ['#161616', '#EDEDED'],
    texture: 'plain',
  },
  sand: {
    name: 'sand',
    a: '#F3E6CC',
    b: '#7A4A1D',
    night: ['#251C12', '#E9C58F'],
    texture: 'linen',
  },
  ocean: {
    name: 'ocean',
    a: '#CFEFF2',
    b: '#0B5563',
    night: ['#07242A', '#5FD6E6'],
    texture: 'lined',
  },
  neon: {
    name: 'neon',
    a: '#1A0B2E',
    b: '#39FF9F',
    night: ['#12071F', '#39FF9F'],
    texture: 'dots',
  },
  lemon: {
    name: 'lemon',
    a: '#FFF6B8',
    b: '#5C5400',
    night: ['#221F05', '#F5E663'],
    texture: 'grid',
  },
  coral: {
    name: 'coral',
    a: '#EE7F7D',
    b: '#26221C',
    night: ['#2B1514', '#F29A98'],
    texture: 'linen',
  },
  marigold: {
    name: 'marigold',
    a: '#F2D56B',
    b: '#26221C',
    night: ['#262006', '#F2D56B'],
    texture: 'grid',
  },
  cobalt: {
    name: 'cobalt',
    a: '#5B67E8',
    b: '#F7F2E4',
    night: ['#0F1233', '#8F99FF'],
    texture: 'dots',
  },
  parchment: {
    name: 'parchment',
    a: '#F4F0E6',
    b: '#1E3A8A',
    night: ['#1B1A17', '#C9D3FF'],
    texture: 'lined',
  },
};

const legacy: Record<string, string> = { lokum: 'candy', fistik: 'pistachio', buz: 'ice' };

const Recipe = z.object({
  title: z.string().min(1).max(80),
  container: z.literal('notebook'),
  skin: z.preprocess(
    (value) => (typeof value === 'string' ? (legacy[value] ?? value) : value),
    z.enum(skinIds).default('candy'),
  ),
  blocks: z.array(Block).min(1).max(12),
});

export function blocksOf(types: string[]): Recipe['blocks'] {
  return types.flatMap((type) => {
    const parsed = Block.safeParse({ type });
    return parsed.success ? [parsed.data] : [];
  });
}

export type Recipe = z.infer<typeof Recipe>;

export const names: Record<Block['type'], string> = {
  week: 'weekly wallet',
  survival: 'launch survival',
  cover: 'cover',
  passport: 'passport page',
  stamps: 'stamps page',
  'survival-page': 'survival page',
  stickers: 'stickers',
  title: 'big title',
  stats: 'number card',
  chart: 'chart',
  timeline: 'timeline',
  note: 'sticky note',
  ticket: 'ticket',
  polaroid: 'polaroid',
  badge: 'badge',
  quote: 'quote',
  route: 'route',
  counter: 'counter',
  compare: 'comparison',
  code: 'code tag',
  doodle: 'doodle',
  stamp: 'stamp',
  marquee: 'marquee',
  progress: 'progress bars',
  gauge: 'gauge',
  receipt: 'receipt',
  leaderboard: 'leaderboard',
  calendar: 'calendar',
  sparkline: 'sparkline',
  pattern: 'pattern',
  checklist: 'checklist',
  wordcloud: 'word cloud',
  visas: 'visa stamps',
  tally: 'tally',
  halftone: 'halftone art',
  scoreboard: 'scoreboard',
  postcard: 'postcard',
  thermometer: 'thermometer',
  matrix: 'matrix',
  rings: 'rings',
};

function make(title: string, types: (Block | string)[], skin: SkinId = 'candy'): Recipe {
  const blocks = types.flatMap((type) => (typeof type === 'string' ? blocksOf([type]) : [type]));
  return { title, container: 'notebook', skin, blocks };
}

export const starter = make('My Solana week', [
  'week',
  'survival',
  'cover',
  'passport',
  'stamps',
  'survival-page',
  'stickers',
]);

export type View = 'me' | 'sol' | 'trades' | 'alive7' | 'alive30';
export type Tag = 'wallet' | 'launches' | 'memecoin' | 'weekly' | 'trending';
export type Entry = { by: string; view: View; tags: Tag[]; recipe: Recipe };

type Item = Block | string;

const walletTypes = ['week', 'cover', 'passport', 'stamps', 'stickers'];
const launchTypes = ['survival', 'cover', 'survival-page', 'stickers'];

function entry(title: string, skin: SkinId, view: View, tags: Tag[], blocks: Item[]): Entry {
  return { by: 'rewind', view, tags, recipe: make(title, blocks, skin) };
}

export const featured: Entry[] = [
  { by: 'rewind', view: 'me', tags: ['wallet', 'weekly', 'trending'], recipe: starter },
  entry(
    'Launch report',
    'ice',
    'alive7',
    ['launches', 'memecoin', 'trending'],
    [
      ...launchTypes,
      { type: 'rings', count: 3, tone: 'sky' },
      { type: 'gauge', metric: 'alive7', kind: 'arc', tone: 'up' },
      { type: 'badge', text: 'ALIVE', sub: 'launch report', shape: 'shield', tone: 'sky' },
    ],
  ),
  entry(
    'Stamp book',
    'pistachio',
    'trades',
    ['wallet', 'weekly'],
    [
      ...walletTypes,
      { type: 'stamp', shape: 'circle', text: 'week', count: 2, wear: 0.4 },
      { type: 'note', items: ['best day was friday', 'thursday hurt'], tape: true, tone: 'sun' },
    ],
  ),
];

const books: Entry[] = [
  entry(
    'Sunday review',
    'sunset',
    'me',
    ['wallet', 'weekly'],
    [
      'week',
      'cover',
      'passport',
      { type: 'scoreboard', kind: 'flip', tone: 'sun' },
      { type: 'calendar', text: 'this week, day by day' },
      {
        type: 'checklist',
        text: 'before monday',
        items: ['review the trades', 'set one goal', 'close the tabs'],
        count: 1,
      },
      { type: 'postcard', text: 'see you next sunday', sub: 'rewind' },
    ],
  ),
  entry(
    'Rug radar',
    'midnight',
    'alive7',
    ['launches', 'memecoin', 'trending'],
    [
      'survival',
      'cover',
      'survival-page',
      { type: 'gauge', metric: 'alive7', kind: 'arc', tone: 'up' },
      { type: 'thermometer', metric: 'alive30', tone: 'sun' },
      { type: 'matrix', text: 'where launches land' },
      {
        type: 'visas',
        text: 'Rug radar stamps',
        items: ['alive | 7 days', 'rugged | day one', 'pools | tracked', 'lp | locked'],
        tone: 'sun',
      },
      { type: 'marquee', text: 'check the liquidity', kind: 'stripes', tone: 'down', count: 2 },
    ],
  ),
  entry(
    'Trader receipt',
    'kraft',
    'trades',
    ['wallet', 'weekly'],
    [
      'week',
      'cover',
      { type: 'receipt', text: 'rewind market' },
      { type: 'counter', metric: 'trades', size: 'xl', text: 'trades this week' },
      { type: 'stamp', shape: 'rect', text: 'paid', count: 1, wear: 0.5 },
      { type: 'halftone', kind: 'orb', text: 'paid in full', sub: 'receipt art', tone: 'down' },
      { type: 'pattern', text: 'sniper', kind: 'dots' },
    ],
  ),
  entry(
    'Day one to day thirty',
    'mint',
    'alive30',
    ['launches', 'weekly'],
    [
      'survival',
      'cover',
      'survival-page',
      { type: 'rings', count: 3, tone: 'up' },
      { type: 'progress', kind: 'segments', tone: 'up' },
      { type: 'sparkline', source: 'launch' },
      {
        type: 'quote',
        text: 'Most tokens do not make it to day thirty.',
        sub: 'rewind',
        align: 'left',
      },
    ],
  ),
  entry(
    'Beat the market',
    'graphite',
    'sol',
    ['wallet', 'weekly', 'trending'],
    [
      'week',
      { type: 'title', text: 'Did I beat SOL?', sub: 'one week, one answer', size: 'xl' },
      { type: 'scoreboard', kind: 'plain' },
      { type: 'sparkline', source: 'wallet' },
      { type: 'badge', text: 'WIN', sub: 'beat sol this week', shape: 'shield', tone: 'up' },
      { type: 'note', items: ['patience paid', 'fees did not'], tone: 'sun', tape: true },
    ],
  ),
  entry(
    'Pump.fun field guide',
    'lemon',
    'alive7',
    ['launches', 'memecoin'],
    [
      'survival',
      'cover',
      'survival-page',
      { type: 'leaderboard', text: 'who survives', kind: 'bars' },
      { type: 'wordcloud', items: ['pump', 'rug', 'bond', 'migrate', 'moon', 'dead'], seed: 4 },
      { type: 'doodle', items: ['arrow', 'star', 'squiggle', 'heart'], seed: 5 },
      'stickers',
    ],
  ),
  entry(
    'Wallet diary',
    'lavender',
    'me',
    ['wallet', 'weekly'],
    [
      'week',
      'cover',
      { type: 'tally', text: 'The week in three numbers.' },
      { type: 'timeline', text: 'your week' },
      {
        type: 'note',
        items: ['monday felt slow', 'friday made the week'],
        tone: 'lav',
        tape: true,
      },
      { type: 'polaroid', text: 'friday night' },
      { type: 'ticket', text: 'my diary', sub: 'one week of trades' },
      { type: 'calendar', text: 'green and red days' },
    ],
  ),
  entry(
    'Diamond hands test',
    'neon',
    'trades',
    ['wallet', 'weekly'],
    [
      'week',
      'cover',
      { type: 'gauge', metric: 'wallet', kind: 'arc', tone: 'up' },
      { type: 'thermometer', metric: 'trades', tone: 'sun' },
      { type: 'halftone', kind: 'bars', text: 'hands of steel', tone: 'up' },
      { type: 'badge', text: 'HODL', sub: 'hands of steel', shape: 'shield', tone: 'up' },
      { type: 'marquee', text: 'diamond hands', kind: 'outline', tone: 'up', count: 2 },
    ],
  ),
  entry(
    'Postcards from Solana',
    'ocean',
    'me',
    ['wallet', 'trending'],
    [
      'week',
      'cover',
      { type: 'postcard', text: 'wish you were here', sub: 'greetings from the chain' },
      {
        type: 'visas',
        text: 'Postcard visas',
        items: ['swap | done', 'dip | bought', 'hold | still'],
        tone: 'sky',
      },
      { type: 'route', text: 'where I traded' },
      { type: 'polaroid', text: 'the dip', tone: 'sky' },
      { type: 'code', text: 'scan my week' },
      { type: 'wordcloud', items: ['solana', 'pump', 'swap', 'dip', 'hold'], seed: 9 },
    ],
  ),
  entry(
    'Launch hunter log',
    'cherry',
    'alive30',
    ['launches', 'memecoin', 'weekly'],
    [
      'survival',
      'cover',
      'survival-page',
      { type: 'leaderboard', text: 'best exchanges', kind: 'dots' },
      {
        type: 'checklist',
        text: 'before I ape in',
        items: ['liquidity locked', 'holders spread', 'not a copy'],
        count: 2,
      },
      { type: 'matrix', text: 'age versus survival' },
      { type: 'rings', count: 2, tone: 'down' },
    ],
  ),
];

export const gallery: Entry[] = [
  ...books,
  entry(
    'Memecoin death counter',
    'pistachio',
    'alive7',
    ['memecoin', 'launches'],
    [
      ...launchTypes,
      { type: 'counter', metric: 'alive7', size: 'xl', text: 'launches alive' },
      { type: 'marquee', text: 'stay alive', kind: 'stripes', tone: 'down', count: 2 },
      { type: 'doodle', items: ['arrow', 'cross', 'squiggle'], seed: 12, tone: 'down' },
    ],
  ),
  entry(
    '30 day survival',
    'ice',
    'alive30',
    ['launches', 'weekly'],
    [
      'survival',
      'cover',
      'survival-page',
      { type: 'progress', kind: 'segments', tone: 'sky' },
      { type: 'leaderboard', text: 'best exchanges', kind: 'bars' },
      {
        type: 'quote',
        text: 'A token that lasts a month is not a token that lasts a week.',
        sub: 'rewind',
        align: 'right',
      },
    ],
  ),
  entry(
    'Me versus SOL',
    'candy',
    'sol',
    ['wallet', 'weekly'],
    [
      'week',
      { type: 'title', text: 'Me versus SOL', sub: 'a one week duel', size: 'xl' },
      { type: 'scoreboard', kind: 'flip' },
      { type: 'sparkline', source: 'wallet' },
      { type: 'note', items: ['did I beat the market?'], tone: 'lav', angle: -6, tape: true },
    ],
  ),
  entry(
    'Trade machine',
    'pistachio',
    'trades',
    ['wallet', 'trending'],
    [
      ...walletTypes,
      { type: 'counter', metric: 'trades', text: 'trades', size: 'l' },
      { type: 'calendar', kind: 'month' },
      { type: 'receipt', text: 'trade machine', sub: 'thank you for trading' },
    ],
  ),
  entry(
    'Pump.fun diary',
    'candy',
    'alive7',
    ['memecoin', 'launches', 'trending'],
    [
      'survival',
      { type: 'title', text: 'Pump.fun diary', align: 'center', size: 'l', underline: true },
      {
        type: 'route',
        items: ['pump.fun', 'raydium', 'meteora', 'orca'],
        kind: 'dotted',
        text: 'launch route',
      },
      { type: 'postcard', text: 'greetings from the bonding curve', tone: 'sky' },
      { type: 'thermometer', metric: 'alive7', tone: 'down' },
    ],
  ),
  entry(
    'Weekend notebook',
    'ice',
    'me',
    ['wallet', 'weekly'],
    [
      ...walletTypes,
      { type: 'polaroid', text: 'saturday', shape: 'circle', angle: 5, tone: 'lav' },
      { type: 'chart', kind: 'heat', source: 'wallet', tone: 'sky' },
      {
        type: 'checklist',
        text: 'weekend plan',
        items: ['check SOL', 'close the laptop', 'touch grass'],
        count: 2,
      },
    ],
  ),
  entry(
    'Launch hunter',
    'pistachio',
    'alive30',
    ['launches', 'memecoin'],
    [
      ...launchTypes,
      { type: 'gauge', metric: 'alive30', kind: 'needle', tone: 'brand' },
      { type: 'code', kind: 'qr', text: 'hunter code', sub: 'share the recipe' },
      { type: 'stamp', shape: 'ticket', text: 'hunter', angle: -6, count: 1 },
    ],
  ),
  entry(
    'Wallet report card',
    'candy',
    'me',
    ['wallet', 'trending'],
    [
      ...walletTypes,
      { type: 'badge', text: 'REPORT', sub: 'grade of the week', shape: 'star', tone: 'sun' },
      { type: 'matrix', text: 'where you landed' },
      { type: 'wordcloud', seed: 3 },
      { type: 'pattern', kind: 'waves', text: 'see you next week', tone: 'sky' },
    ],
  ),
  entry(
    'Meteora report',
    'ice',
    'alive7',
    ['launches'],
    [
      ...launchTypes,
      { type: 'route', kind: 'solid', text: 'exchange route' },
      { type: 'stats', metric: 'alive7', compare: 'cohorts' },
      { type: 'doodle', items: ['spiral', 'heart', 'star'], seed: 5 },
    ],
  ),
];

export function codeOf(recipe: Recipe): string {
  const text = encode(recipe);
  const sum = Array.from(text).reduce(
    (total, char) => (total * 31 + (char.codePointAt(0) ?? 0)) % 10000,
    7,
  );
  return `RWDx${String(sum).padStart(4, '0')}`;
}

export function isData(type: Block['type']): boolean {
  return (dataTypes as readonly string[]).includes(type);
}

export function encode(recipe: Recipe): string {
  const bytes = new TextEncoder().encode(JSON.stringify(recipe));
  const text = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function decode(code: string): Recipe | null {
  try {
    const text = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const json = new TextDecoder().decode(
      Uint8Array.from(text, (char) => char.codePointAt(0) ?? 0),
    );
    const parsed = Recipe.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const savedKey = 'rewind.recipes';

export function parseSaved(raw: string): Recipe[] {
  try {
    const parsed = z.array(Recipe).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function save(recipe: Recipe): void {
  const rest = parseSaved(localStorage.getItem(savedKey) ?? '[]').filter(
    (item) => encode(item) !== encode(recipe),
  );
  localStorage.setItem(savedKey, JSON.stringify([recipe, ...rest].slice(0, 24)));
  window.dispatchEvent(new Event('storage'));
}

type Reply = {
  results: ({ type: 'week'; data?: Week } | { type: 'survival'; data?: Survival })[];
};

export async function run(recipe: Recipe, wallet: string): Promise<Data> {
  const response = await fetch('/api/recipes/run', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ recipe, wallet: wallet || undefined }),
  });
  if (!response.ok) {
    throw new Error(`${response.status}`);
  }
  const body: Reply = await response.json();
  const weeks = body.results.flatMap((item) =>
    item.type === 'week' && item.data ? [item.data] : [],
  );
  const found = body.results.flatMap((item) =>
    item.type === 'survival' && item.data ? [item.data] : [],
  );
  return { week: weeks[0], survival: found[0] };
}

const Failure = z.object({ message: z.string() });

export async function draft(prompt: string, current?: Recipe): Promise<Recipe> {
  const response = await fetch('/api/recipes/draft', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, current }),
  }).catch(() => {
    throw new Error('Could not reach the server.');
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = Failure.safeParse(body);
    throw new Error(failure.success ? failure.data.message : 'The request failed.');
  }
  const parsed = z.object({ recipe: Recipe }).safeParse(body);
  if (!parsed.success) {
    throw new Error('Could not read the answer. Try again.');
  }
  return parsed.data.recipe;
}

export const demoWallet = 'AoEBv9DXXaRvWnE43AMCmc4eVu9Zpu6q9bYqvSBwgbaG';

let shared: Promise<Data> | undefined;

export function demo(): Promise<Data> {
  shared ??= run(make('demo', ['week', 'survival']), demoWallet).catch((failure: unknown) => {
    shared = undefined;
    throw failure;
  });
  return shared;
}
