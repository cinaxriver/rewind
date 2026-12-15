import { tones } from './block';
import type { Block } from './recipe';

export type Control =
  | { key: string; kind: 'pick'; options: readonly string[] }
  | { key: string; kind: 'flag' }
  | { key: string; kind: 'text' }
  | { key: string; kind: 'list' }
  | { key: string; kind: 'range'; min: number; max: number; step: number };

export type Params = Record<string, string | number | boolean | string[]>;

export type Spec = {
  type: Block['type'];
  name: string;
  about: string;
  controls: Control[];
  presets: Params[];
};

const text: Control = { key: 'text', kind: 'text' };
const sub: Control = { key: 'sub', kind: 'text' };
const tone: Control = { key: 'tone', kind: 'pick', options: tones };
const common = [text, sub, tone];
const pick = (key: string, options: readonly string[]): Control => ({ key, kind: 'pick', options });
const flag = (key: string): Control => ({ key, kind: 'flag' });
const list = (key: string): Control => ({ key, kind: 'list' });
const metrics = ['wallet', 'sol', 'trades', 'best', 'alive7', 'alive30'];

export const specs: Spec[] = [
  {
    type: 'cover',
    name: 'intro',
    about: 'Opening frame with the title. No parameters.',
    controls: [],
    presets: [{}],
  },
  {
    type: 'passport',
    name: 'passport',
    about: 'Wallet identity. No parameters, needs week data.',
    controls: [],
    presets: [{}],
  },
  {
    type: 'stamps',
    name: 'stamps',
    about: 'Daily stamps. No parameters, needs week data.',
    controls: [],
    presets: [{}],
  },
  {
    type: 'survival-page',
    name: 'launches',
    about: 'Launch survival. No parameters, needs survival data.',
    controls: [],
    presets: [{}],
  },
  {
    type: 'title',
    name: 'big title',
    about: 'Big title and subtitle.',
    controls: [
      ...common,
      pick('align', ['left', 'center', 'right']),
      pick('size', ['m', 'l', 'xl']),
      flag('underline'),
    ],
    presets: [
      { text: 'The story of the week', size: 'xl' },
      { text: 'Centered title', align: 'center', tone: 'up' },
      { text: 'On the right', align: 'right', size: 'm', underline: false, tone: 'sky' },
    ],
  },
  {
    type: 'stats',
    name: 'number card',
    about: 'One big number, a comparison and a trend arrow.',
    controls: [
      ...common,
      pick('metric', metrics),
      pick('compare', ['none', 'sol', 'cohorts']),
      flag('arrow'),
      { key: 'unit', kind: 'text' },
    ],
    presets: [
      { metric: 'wallet', compare: 'sol' },
      { metric: 'trades', tone: 'ink' },
      { metric: 'alive7', compare: 'cohorts', arrow: false },
    ],
  },
  {
    type: 'chart',
    name: 'chart',
    about: 'Line, bar, donut or heat map.',
    controls: [
      text,
      sub,
      tone,
      pick('kind', ['line', 'bar', 'donut', 'heat']),
      pick('source', ['wallet', 'launch']),
    ],
    presets: [
      { kind: 'line' },
      { kind: 'bar', source: 'wallet' },
      { kind: 'donut', source: 'launch', tone: 'sky' },
      { kind: 'heat', tone: 'lav' },
    ],
  },
  {
    type: 'timeline',
    name: 'timeline',
    about: 'Days of the week or your own rows ("label | note").',
    controls: [text, tone, list('items')],
    presets: [
      {},
      {
        text: 'my plan',
        items: ['monday | start', 'wednesday | check', 'friday | wrap up'],
        tone: 'sky',
      },
    ],
  },
  {
    type: 'note',
    name: 'sticky note',
    about: 'Taped sticky notes, up to 3.',
    controls: [
      list('items'),
      tone,
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
      flag('tape'),
      pick('font', ['hand', 'mono']),
    ],
    presets: [
      { items: ['beat SOL this week', 'monday went wrong', 'friday recovered'], tape: true },
      { items: ['remember: friday close'], tone: 'lav', angle: 8, font: 'mono' },
      { items: ['quick note'], tone: 'sky', tape: false },
    ],
  },
  {
    type: 'ticket',
    name: 'ticket',
    about: 'Ticket with a barcode.',
    controls: [...common, list('items')],
    presets: [
      { text: 'My Solana week', items: ['wallet', 'market'], tone: 'sky' },
      { text: 'Launch tour', items: ['pump.fun', 'raydium'], tone: 'down' },
    ],
  },
  {
    type: 'polaroid',
    name: 'polaroid',
    about: 'Polaroid frame.',
    controls: [
      text,
      tone,
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
      pick('shape', ['square', 'circle']),
      flag('tape'),
    ],
    presets: [
      { text: 'friday night', shape: 'circle', angle: 6 },
      { text: 'saturday', shape: 'square', angle: -8, tone: 'lav' },
      { text: 'no tape', tape: false, tone: 'sun' },
    ],
  },
  {
    type: 'badge',
    name: 'badge',
    about: 'Badge and medal.',
    controls: [...common, pick('shape', ['star', 'circle', 'shield']), flag('ribbon')],
    presets: [
      { text: 'BEST', sub: 'champion of the week', shape: 'star', tone: 'sun' },
      { text: 'SHIELD', shape: 'shield', tone: 'sky' },
      { text: 'ROUND', shape: 'circle', ribbon: false, tone: 'up' },
    ],
  },
  {
    type: 'quote',
    name: 'quote',
    about: 'Speech bubble.',
    controls: [...common, pick('align', ['left', 'right'])],
    presets: [
      { text: 'The market is noise, the notebook is memory.', sub: 'rewind' },
      { text: 'A bubble that talks from the right.', align: 'right', tone: 'ink' },
    ],
  },
  {
    type: 'route',
    name: 'route',
    about: 'Route between stops.',
    controls: [text, tone, pick('kind', ['dotted', 'solid']), list('items')],
    presets: [
      { items: ['pump.fun', 'raydium', 'meteora', 'orca'], kind: 'dotted' },
      { items: ['start', 'trade', 'weekend'], kind: 'solid', tone: 'down' },
    ],
  },
  {
    type: 'counter',
    name: 'counter',
    about: 'Odometer counter.',
    controls: [text, tone, pick('metric', metrics), pick('size', ['m', 'l', 'xl'])],
    presets: [
      { metric: 'trades', size: 'xl' },
      { metric: 'alive7', size: 'l', tone: 'brand' },
      { metric: 'best', size: 'm' },
    ],
  },
  {
    type: 'compare',
    name: 'comparison',
    about: 'Table: "label | you | SOL".',
    controls: [...common, list('items')],
    presets: [
      {},
      {
        text: 'two weeks',
        sub: 'this | last',
        items: ['return | 4 | 2', 'trades | 30 | 55'],
        tone: 'sky',
      },
    ],
  },
  {
    type: 'code',
    name: 'code tag',
    about: 'QR or barcode made from the recipe code.',
    controls: [...common, pick('kind', ['qr', 'bars'])],
    presets: [{ kind: 'qr' }, { kind: 'bars', tone: 'ink' }],
  },
  {
    type: 'doodle',
    name: 'doodle',
    about: 'Hand-drawn shapes.',
    controls: [tone, list('items'), { key: 'seed', kind: 'range', min: 0, max: 99, step: 1 }],
    presets: [{ seed: 7 }, { items: ['spiral', 'heart', 'star', 'cross'], tone: 'down', seed: 3 }],
  },
  {
    type: 'stamp',
    name: 'stamp',
    about: 'Big stamp with adjustable wear.',
    controls: [
      text,
      sub,
      tone,
      pick('shape', ['circle', 'rect', 'star', 'ticket']),
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
      { key: 'wear', kind: 'range', min: 0, max: 1, step: 0.1 },
      { key: 'count', kind: 'range', min: 1, max: 3, step: 1 },
    ],
    presets: [
      { shape: 'circle', text: 'week', count: 2, wear: 0.3 },
      { shape: 'rect', text: 'dead on arrival', tone: 'down', wear: 0.7 },
      { shape: 'ticket', text: 'hunter', angle: -6 },
      { shape: 'star', text: 'alive', wear: 0 },
    ],
  },
  {
    type: 'marquee',
    name: 'marquee',
    about: 'Diagonal repeating text bands.',
    controls: [
      ...common,
      pick('kind', ['solid', 'outline', 'stripes']),
      pick('size', ['m', 'l', 'xl']),
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
      { key: 'count', kind: 'range', min: 1, max: 3, step: 1 },
    ],
    presets: [
      { text: 'big week', kind: 'solid', count: 2 },
      {
        text: 'stay alive',
        sub: 'launch season',
        kind: 'stripes',
        tone: 'down',
        angle: 10,
        count: 3,
      },
      { kind: 'outline', size: 'xl', count: 1, tone: 'sky' },
    ],
  },
  {
    type: 'progress',
    name: 'progress bars',
    about: 'Bars from real data or your own rows ("label | 0-100").',
    controls: [text, tone, pick('kind', ['bar', 'pill', 'segments']), list('items')],
    presets: [
      {},
      { kind: 'pill', tone: 'sky' },
      { kind: 'segments', items: ['sleep | 70', 'focus | 40', 'trades | 90'], tone: 'lav' },
    ],
  },
  {
    type: 'gauge',
    name: 'gauge',
    about: 'Speedometer for a metric.',
    controls: [
      text,
      tone,
      pick('metric', metrics),
      pick('kind', ['needle', 'arc']),
      { key: 'unit', kind: 'text' },
    ],
    presets: [
      { metric: 'wallet' },
      { metric: 'alive7', kind: 'arc', tone: 'up' },
      { metric: 'trades', tone: 'sky' },
    ],
  },
  {
    type: 'receipt',
    name: 'receipt',
    about: 'Shop receipt with a total and a barcode.',
    controls: [
      text,
      sub,
      tone,
      list('items'),
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
    ],
    presets: [
      {},
      {
        text: 'corner coffee',
        items: ['latte | 4.50', 'croissant | 3.20', 'tip | 1.00'],
        sub: 'see you tomorrow',
        angle: -4,
      },
    ],
  },
  {
    type: 'leaderboard',
    name: 'leaderboard',
    about: 'Ranked list with bars or dots.',
    controls: [text, tone, pick('kind', ['bars', 'dots']), list('items')],
    presets: [
      {},
      { kind: 'dots', tone: 'sky' },
      { text: 'top coffees', items: ['latte | 9', 'mocha | 7', 'flat white | 4'], tone: 'down' },
    ],
  },
  {
    type: 'calendar',
    name: 'calendar',
    about: 'Week or month, daily moves in color.',
    controls: [text, sub, tone, pick('kind', ['week', 'month'])],
    presets: [{ kind: 'week' }, { kind: 'month', text: 'this month' }],
  },
  {
    type: 'sparkline',
    name: 'sparkline',
    about: 'Big line with low and high.',
    controls: [text, tone, pick('source', ['wallet', 'launch']), pick('kind', ['smooth', 'steps'])],
    presets: [{}, { kind: 'steps', tone: 'sky' }, { source: 'launch', tone: 'down' }],
  },
  {
    type: 'pattern',
    name: 'pattern',
    about: 'Full page pattern with a label plate.',
    controls: [
      text,
      sub,
      tone,
      pick('kind', ['dots', 'stripes', 'grid', 'waves', 'checks', 'zigzag']),
      pick('size', ['m', 'l', 'xl']),
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
    ],
    presets: [
      { kind: 'dots' },
      { kind: 'waves', tone: 'sky', text: 'calm seas' },
      { kind: 'checks', tone: 'lav', size: 'xl', angle: 12 },
      { kind: 'zigzag', tone: 'down' },
    ],
  },
  {
    type: 'checklist',
    name: 'checklist',
    about: 'Checkbox list with done items struck through.',
    controls: [
      text,
      tone,
      list('items'),
      pick('kind', ['check', 'cross', 'star']),
      pick('font', ['hand', 'mono']),
      { key: 'count', kind: 'range', min: 0, max: 8, step: 1 },
    ],
    presets: [
      {},
      {
        text: 'launch day',
        items: ['write recipe', 'pick skin', 'share link'],
        count: 2,
        kind: 'star',
        font: 'mono',
      },
    ],
  },
  {
    type: 'visas',
    name: 'visa stamps',
    about: 'Perforated stamp tiles ("title | note").',
    controls: [text, tone, list('items'), { key: 'sub', kind: 'text' }],
    presets: [{}, { items: ['pump | launched', 'swap | traded'], tone: 'sky' }],
  },
  {
    type: 'tally',
    name: 'tally',
    about: 'Three huge numbers with colored labels ("number | label").',
    controls: [text, tone, list('items')],
    presets: [{}, { items: ['12 | wins', '5 | losses', '3 | draws'], text: 'Season so far.' }],
  },
  {
    type: 'halftone',
    name: 'halftone art',
    about: 'Dot-matrix picture with a caption.',
    controls: [
      text,
      tone,
      pick('kind', ['orb', 'wave', 'bars']),
      { key: 'seed', kind: 'range', min: 0, max: 99, step: 1 },
    ],
    presets: [{}, { kind: 'wave', tone: 'sky' }, { kind: 'bars', tone: 'down' }],
  },
  {
    type: 'wordcloud',
    name: 'word cloud',
    about: 'Words sized by order.',
    controls: [tone, list('items'), { key: 'seed', kind: 'range', min: 0, max: 99, step: 1 }],
    presets: [
      {},
      {
        items: ['solana', 'alive', 'week', 'pump', 'stamp', 'sol', 'memes'],
        seed: 4,
        tone: 'down',
      },
    ],
  },
  {
    type: 'scoreboard',
    name: 'scoreboard',
    about: 'You versus SOL on flip tiles.',
    controls: [text, tone, list('items'), pick('kind', ['flip', 'plain'])],
    presets: [{}, { kind: 'plain', items: ['me', 'the market'], tone: 'sky' }],
  },
  {
    type: 'postcard',
    name: 'postcard',
    about: 'Postcard with a stamp and a postmark.',
    controls: [
      text,
      sub,
      tone,
      list('items'),
      { key: 'angle', kind: 'range', min: -25, max: 25, step: 1 },
      pick('shape', ['square', 'circle']),
      flag('tape'),
    ],
    presets: [
      {},
      {
        text: 'greetings from the dip',
        items: ['dear holders', 'solana', 'earth'],
        tone: 'sky',
        angle: 4,
      },
    ],
  },
  {
    type: 'thermometer',
    name: 'thermometer',
    about: 'Vertical thermometer for a metric.',
    controls: [
      text,
      tone,
      pick('metric', metrics),
      pick('size', ['m', 'l', 'xl']),
      { key: 'unit', kind: 'text' },
    ],
    presets: [{ metric: 'wallet' }, { metric: 'alive30', tone: 'up', size: 'xl' }],
  },
  {
    type: 'matrix',
    name: 'matrix',
    about: '2x2 quadrant with a dot for you.',
    controls: [text, tone, list('items'), { key: 'seed', kind: 'range', min: 0, max: 99, step: 1 }],
    presets: [{}, { items: ['quiet', 'busy', 'poor', 'rich'], tone: 'lav', seed: 9 }],
  },
  {
    type: 'rings',
    name: 'rings',
    about: 'Activity rings from real data.',
    controls: [
      text,
      tone,
      pick('kind', ['round', 'flat']),
      { key: 'count', kind: 'range', min: 1, max: 3, step: 1 },
    ],
    presets: [{}, { kind: 'flat', count: 2, tone: 'sky' }],
  },
];

export const groups = ['all', 'frames', 'text', 'numbers', 'charts', 'objects'] as const;
export type Group = (typeof groups)[number];

const members: Record<Exclude<Group, 'all'>, string[]> = {
  frames: ['cover', 'passport', 'stamps', 'survival-page'],
  text: [
    'title',
    'quote',
    'note',
    'postcard',
    'checklist',
    'wordcloud',
    'marquee',
    'pattern',
    'halftone',
  ],
  numbers: ['stats', 'tally', 'counter', 'gauge', 'thermometer', 'scoreboard', 'progress', 'rings'],
  charts: ['chart', 'sparkline', 'leaderboard', 'calendar', 'matrix', 'timeline', 'compare'],
  objects: ['visas', 'ticket', 'polaroid', 'badge', 'code', 'stamp', 'receipt', 'route', 'doodle'],
};

export function inGroup(spec: Spec, group: Group): boolean {
  return group === 'all' || members[group].includes(spec.type);
}
