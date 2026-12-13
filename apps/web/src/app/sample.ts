import type { Data } from './recipe';

export const sample: Data = {
  week: {
    sol: 2.3,
    me: 4.8,
    days: [0.8, -0.6, 1.9, 1.2, 3.4, 4.1, 4.8],
    best: 2,
    trades: 37,
    more: false,
    word: 'sniper',
    meaning: 'made few trades and picked each one.',
  },
  survival: {
    min: 1000,
    cohorts: [
      {
        days: 7,
        total: 200,
        alive: 112,
        groups: [
          { dex: 'pump.fun', total: 120, alive: 70 },
          { dex: 'pumpswap', total: 50, alive: 28 },
          { dex: 'raydium', total: 20, alive: 9 },
          { dex: 'meteora', total: 10, alive: 5 },
        ],
      },
      {
        days: 30,
        total: 200,
        alive: 156,
        groups: [
          { dex: 'pump.fun', total: 110, alive: 84 },
          { dex: 'pumpswap', total: 60, alive: 49 },
          { dex: 'raydium', total: 20, alive: 15 },
          { dex: 'meteora', total: 10, alive: 8 },
        ],
      },
    ],
  },
};
