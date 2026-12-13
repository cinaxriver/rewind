import { z } from 'zod';

import type { Coingecko } from '../coingecko/coingecko';

export type Week = {
  sol: number;
  me: number;
  days: number[];
  best: number;
  trades: number;
  more: boolean;
  word: string;
  meaning: string;
};

const Chart = z.object({ prices: z.array(z.tuple([z.number(), z.number()])) });
const Entry = z.object({
  attributes: z.object({
    block_timestamp: z.string(),
    from_token_address: z.string(),
    to_token_address: z.string(),
    from_token_amount: z.coerce.number(),
    to_token_amount: z.coerce.number(),
    price_from_in_usd: z.coerce.number(),
    price_to_in_usd: z.coerce.number(),
  }),
});
const Trades = z.object({
  data: z.array(Entry),
  meta: z.object({ next_cursor: z.string().nullable() }),
});

type Chart = z.infer<typeof Chart>;
type Swap = { time: number; to: string; amount: number; spent: number; quotes: [string, number][] };

const day = 24 * 60 * 60 * 1000;
const wsol = 'So11111111111111111111111111111111111111112';

function change(chart: Chart): number {
  const first = chart.prices.at(0)?.[1] ?? 0;
  const last = chart.prices.at(-1)?.[1] ?? 0;
  return first ? ((last - first) / first) * 100 : 0;
}

function solAt(chart: Chart, time: number): number {
  const before = chart.prices.findLast(([stamp]) => stamp <= time);
  return (before ?? chart.prices[0])?.[1] ?? 0;
}

function swaps(trades: z.infer<typeof Trades>): Swap[] {
  return trades.data
    .map(({ attributes: t }) => ({
      time: Date.parse(t.block_timestamp),
      to: t.to_token_address,
      amount: t.to_token_amount,
      spent: t.from_token_amount * t.price_from_in_usd,
      quotes: [
        [t.from_token_address, t.price_from_in_usd],
        [t.to_token_address, t.price_to_in_usd],
      ] as [string, number][],
    }))
    .filter((swap) => swap.spent > 0 && Number.isFinite(swap.spent))
    .toSorted((a, b) => a.time - b.time);
}

function worth(chart: Chart, list: Swap[], token: string, until: number): number {
  if (token === wsol) {
    return solAt(chart, until);
  }
  const quote = list
    .filter((swap) => swap.time <= until)
    .flatMap((swap) => swap.quotes)
    .findLast(([address, usd]) => address === token && usd > 0);
  return quote?.[1] ?? 0;
}

function returns(chart: Chart, list: Swap[], until: number): { me: number; market: number } {
  const done = list.filter((swap) => swap.time <= until);
  const spent = done.reduce((sum, swap) => sum + swap.spent, 0);
  if (spent === 0) {
    return { me: 0, market: 0 };
  }
  const now = solAt(chart, until);
  const mine = done.reduce(
    (sum, swap) => sum + swap.amount * worth(chart, list, swap.to, until),
    0,
  );
  const sol = done.reduce((sum, swap) => sum + (swap.spent * now) / solAt(chart, swap.time), 0);
  return { me: (mine / spent - 1) * 100, market: (sol / spent - 1) * 100 };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function daily(
  chart: Chart,
  list: Swap[],
  end: number,
): { me: number; days: number[]; best: number } {
  const steps = Array.from({ length: 7 }, (_, k) => returns(chart, list, end - day * (6 - k)));
  const days = steps.map((step) => round(step.me - step.market));
  const gains = days.map((value, k) => value - (days[k - 1] ?? 0));
  return {
    me: round(steps.at(-1)?.me ?? 0),
    days,
    best: gains.indexOf(Math.max(...gains)),
  };
}

function label(trades: number): { word: string; meaning: string } {
  if (trades === 0) {
    return { word: 'watcher', meaning: 'watched the market all week and made no trade.' };
  }
  if (trades <= 10) {
    return { word: 'sniper', meaning: 'made few trades and picked each one.' };
  }
  return { word: 'pedaler', meaning: 'kept pedaling all week and never stopped.' };
}

export async function week(coingecko: Coingecko, wallet: string): Promise<Week> {
  const [chart, trades] = await Promise.all([
    coingecko
      .json('/coins/solana/market_chart?vs_currency=usd&days=7')
      .then((body) => Chart.parse(body)),
    coingecko
      .json(`/onchain/networks/solana/wallets/${encodeURIComponent(wallet)}/trades`)
      .then((body) => Trades.parse(body)),
  ]);
  const end = chart.prices.at(-1)?.[0] ?? Date.now();
  return {
    sol: round(change(chart)),
    ...daily(chart, swaps(trades), end),
    trades: trades.data.length,
    more: trades.meta.next_cursor !== null,
    ...label(trades.data.length),
  };
}
