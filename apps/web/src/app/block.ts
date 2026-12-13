import { z } from 'zod';

function opt<T extends z.ZodType>(schema: T): z.ZodCatch<z.ZodOptional<T>> {
  return schema.optional().catch(undefined);
}

export const tones = ['brand', 'up', 'down', 'sun', 'sky', 'lav', 'ink'] as const;
export const metrics = ['wallet', 'sol', 'trades', 'best', 'alive7', 'alive30'] as const;

const common = {
  text: opt(z.string().trim().max(80)),
  sub: opt(z.string().trim().max(120)),
  tone: opt(z.enum(tones)),
};
const items = opt(z.array(z.string().trim().max(48)).max(8));
const angle = opt(z.number().min(-25).max(25));
const flag = opt(z.boolean());
const sizes = ['m', 'l', 'xl'] as const;

export const Block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('survival'), min: opt(z.number().min(0).max(1_000_000)) }),
  z.object({ type: z.literal('week') }),
  z.object({ type: z.literal('cover') }),
  z.object({ type: z.literal('passport') }),
  z.object({ type: z.literal('stamps') }),
  z.object({ type: z.literal('survival-page') }),
  z.object({ type: z.literal('stickers') }),
  z.object({
    type: z.literal('title'),
    ...common,
    align: opt(z.enum(['left', 'center', 'right'])),
    size: opt(z.enum(sizes)),
    underline: flag,
  }),
  z.object({
    type: z.literal('stats'),
    ...common,
    metric: opt(z.enum(metrics)),
    compare: opt(z.enum(['none', 'sol', 'cohorts'])),
    unit: opt(z.string().trim().max(6)),
    arrow: flag,
  }),
  z.object({
    type: z.literal('chart'),
    ...common,
    kind: opt(z.enum(['line', 'bar', 'donut', 'heat'])),
    source: opt(z.enum(['wallet', 'launch'])),
  }),
  z.object({ type: z.literal('timeline'), ...common, items }),
  z.object({
    type: z.literal('note'),
    ...common,
    items,
    angle,
    tape: flag,
    font: opt(z.enum(['hand', 'mono'])),
  }),
  z.object({ type: z.literal('ticket'), ...common, items }),
  z.object({
    type: z.literal('polaroid'),
    ...common,
    angle,
    shape: opt(z.enum(['square', 'circle'])),
    tape: flag,
  }),
  z.object({
    type: z.literal('badge'),
    ...common,
    shape: opt(z.enum(['star', 'circle', 'shield'])),
    ribbon: flag,
  }),
  z.object({ type: z.literal('quote'), ...common, align: opt(z.enum(['left', 'right'])) }),
  z.object({
    type: z.literal('route'),
    ...common,
    items,
    kind: opt(z.enum(['dotted', 'solid'])),
  }),
  z.object({
    type: z.literal('counter'),
    ...common,
    metric: opt(z.enum(metrics)),
    size: opt(z.enum(sizes)),
  }),
  z.object({ type: z.literal('compare'), ...common, items }),
  z.object({ type: z.literal('code'), ...common, kind: opt(z.enum(['qr', 'bars'])) }),
  z.object({
    type: z.literal('doodle'),
    ...common,
    items,
    seed: opt(z.number().int().min(0).max(9999)),
  }),
  z.object({
    type: z.literal('stamp'),
    ...common,
    shape: opt(z.enum(['circle', 'rect', 'star', 'ticket'])),
    angle,
    wear: opt(z.number().min(0).max(1)),
    count: opt(z.number().int().min(1).max(3)),
  }),
  z.object({
    type: z.literal('marquee'),
    ...common,
    angle,
    size: opt(z.enum(sizes)),
    kind: opt(z.enum(['solid', 'outline', 'stripes'])),
    count: opt(z.number().int().min(1).max(3)),
  }),
  z.object({
    type: z.literal('progress'),
    ...common,
    items,
    kind: opt(z.enum(['bar', 'pill', 'segments'])),
  }),
  z.object({
    type: z.literal('gauge'),
    ...common,
    metric: opt(z.enum(metrics)),
    kind: opt(z.enum(['needle', 'arc'])),
    unit: opt(z.string().trim().max(6)),
  }),
  z.object({ type: z.literal('receipt'), ...common, items, angle }),
  z.object({
    type: z.literal('leaderboard'),
    ...common,
    items,
    kind: opt(z.enum(['bars', 'dots'])),
  }),
  z.object({
    type: z.literal('calendar'),
    ...common,
    kind: opt(z.enum(['week', 'month'])),
  }),
  z.object({
    type: z.literal('sparkline'),
    ...common,
    source: opt(z.enum(['wallet', 'launch'])),
    kind: opt(z.enum(['smooth', 'steps'])),
  }),
  z.object({
    type: z.literal('pattern'),
    ...common,
    angle,
    size: opt(z.enum(sizes)),
    kind: opt(z.enum(['dots', 'stripes', 'grid', 'waves', 'checks', 'zigzag'])),
  }),
  z.object({
    type: z.literal('checklist'),
    ...common,
    items,
    font: opt(z.enum(['hand', 'mono'])),
    kind: opt(z.enum(['check', 'cross', 'star'])),
    count: opt(z.number().int().min(0).max(8)),
  }),
  z.object({
    type: z.literal('visas'),
    ...common,
    items,
  }),
  z.object({
    type: z.literal('tally'),
    ...common,
    items,
  }),
  z.object({
    type: z.literal('halftone'),
    ...common,
    kind: opt(z.enum(['orb', 'wave', 'bars'])),
    seed: opt(z.number().int().min(0).max(9999)),
  }),
  z.object({
    type: z.literal('wordcloud'),
    ...common,
    items,
    seed: opt(z.number().int().min(0).max(9999)),
  }),
  z.object({
    type: z.literal('scoreboard'),
    ...common,
    items,
    kind: opt(z.enum(['flip', 'plain'])),
  }),
  z.object({
    type: z.literal('postcard'),
    ...common,
    items,
    angle,
    shape: opt(z.enum(['square', 'circle'])),
    tape: flag,
  }),
  z.object({
    type: z.literal('thermometer'),
    ...common,
    metric: opt(z.enum(metrics)),
    size: opt(z.enum(sizes)),
    unit: opt(z.string().trim().max(6)),
  }),
  z.object({
    type: z.literal('matrix'),
    ...common,
    items,
    seed: opt(z.number().int().min(0).max(9999)),
  }),
  z.object({
    type: z.literal('rings'),
    ...common,
    kind: opt(z.enum(['round', 'flat'])),
    count: opt(z.number().int().min(1).max(3)),
  }),
]);

export type Block = z.infer<typeof Block>;

export const blockTypes = Block.options.map((option) => option.shape.type.value);
