import { z } from 'zod';

import type { Coingecko } from '../coingecko/coingecko';
import { week } from '../rewind/week';
import { Block } from './block';
import { survival } from './survival';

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

const legacy: Record<string, string> = { lokum: 'candy', fistik: 'pistachio', buz: 'ice' };

export const Recipe = z.object({
  title: z.string().max(80),
  container: z.enum(['notebook']).default('notebook'),
  skin: z.preprocess(
    (value) => (typeof value === 'string' ? (legacy[value] ?? value) : value),
    z.enum(skinIds).default('candy'),
  ),
  blocks: z.array(Block).min(1).max(12),
});

export type Recipe = z.infer<typeof Recipe>;
type Data = Extract<Block, { type: 'survival' | 'week' }>;
export type Result = { type: Data['type']; data?: unknown; error?: string };

async function one(block: Data, coingecko: Coingecko, wallet: string | undefined): Promise<Result> {
  if (block.type === 'survival') {
    return { type: block.type, data: await survival(coingecko, block.min ?? 1000) };
  }
  if (!wallet) {
    return { type: block.type, error: 'this block needs a wallet' };
  }
  return { type: block.type, data: await week(coingecko, wallet) };
}

export function run(
  recipe: Recipe,
  coingecko: Coingecko,
  wallet: string | undefined,
): Promise<Result[]> {
  return Promise.all(
    recipe.blocks.flatMap((block) =>
      block.type === 'survival' || block.type === 'week'
        ? [
            one(block, coingecko, wallet).catch(() => ({
              type: block.type,
              error: 'could not fetch data',
            })),
          ]
        : [],
    ),
  );
}
