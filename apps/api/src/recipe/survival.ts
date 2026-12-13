import { z } from 'zod';

import type { Coingecko } from '../coingecko/coingecko';

const cohorts = [
  { days: 7, from: 168, to: 192 },
  { days: 30, from: 720, to: 744 },
];
const pages = 10;
const ttl = 10 * 60 * 1000;

const Page = z.object({
  data: z.array(
    z.object({
      relationships: z.object({ dex: z.object({ data: z.object({ id: z.string() }) }) }),
      attributes: z.object({ reserve_in_usd: z.coerce.number() }),
    }),
  ),
});

type Pool = { dex: string; reserve: number };
type Group = { dex: string; total: number; alive: number };
export type Survival = {
  min: number;
  cohorts: { days: number; total: number; alive: number; groups: Group[] }[];
};

const memo = new Map<number, { at: number; pools: Pool[] }>();

async function page(
  coingecko: Coingecko,
  cohort: (typeof cohorts)[number],
  index: number,
): Promise<z.infer<typeof Page>['data']> {
  const path = `/onchain/pools/megafilter?networks=solana&page=${index + 1}&pool_created_hour_min=${cohort.from}&pool_created_hour_max=${cohort.to}&sort=pool_created_at_desc`;
  const parsed = Page.safeParse(await coingecko.json(path).catch(() => ({ data: [] })));
  return parsed.success ? parsed.data.data : [];
}

async function pools(coingecko: Coingecko, cohort: (typeof cohorts)[number]): Promise<Pool[]> {
  const hit = memo.get(cohort.days);
  if (hit && Date.now() - hit.at < ttl) {
    return hit.pools;
  }
  const lists = await Promise.all(
    Array.from({ length: pages }, (_, i) => page(coingecko, cohort, i)),
  );
  const fresh = lists.flat().map((pool) => ({
    dex: pool.relationships.dex.data.id,
    reserve: pool.attributes.reserve_in_usd,
  }));
  memo.set(cohort.days, { at: Date.now(), pools: fresh });
  return fresh;
}

function groups(list: Pool[], min: number): Group[] {
  const found = new Map<string, Group>();
  for (const pool of list) {
    const group = found.get(pool.dex) ?? { dex: pool.dex, total: 0, alive: 0 };
    group.total += 1;
    group.alive += pool.reserve >= min ? 1 : 0;
    found.set(pool.dex, group);
  }
  return [...found.values()].toSorted((a, b) => b.total - a.total);
}

export async function survival(coingecko: Coingecko, min: number): Promise<Survival> {
  const result = await Promise.all(
    cohorts.map(async (cohort) => {
      const list = groups(await pools(coingecko, cohort), min);
      return {
        days: cohort.days,
        total: list.reduce((sum, group) => sum + group.total, 0),
        alive: list.reduce((sum, group) => sum + group.alive, 0),
        groups: list,
      };
    }),
  );
  return { min, cohorts: result };
}
