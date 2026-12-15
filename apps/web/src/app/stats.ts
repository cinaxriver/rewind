import type { Data, Recipe, View } from './recipe';

export type Tone = 'up' | 'down' | 'ink';
export type Kind = 'signed' | 'percent' | 'count';
export type Stats = {
  big: { value: number; kind: Kind; tone: Tone; label: string };
  bars: number[];
  hot: number;
  spark: number[];
  rows: [string, string][];
};

export function format(kind: Kind, value: number): string {
  const text = Math.abs(value).toLocaleString('en-US', {
    maximumFractionDigits: 1,
  });
  if (kind === 'percent') {
    return `${Math.round(value)}%`;
  }
  if (kind === 'count') {
    return String(Math.round(value));
  }
  return `${value < 0 ? '−' : '+'}${text}%`;
}

function sign(value: number): string {
  return format('signed', value);
}

function level(values: number[]): number[] {
  const top = Math.max(...values.map((value) => Math.abs(value)), 0.0001);
  return values.map((value) => value / top);
}

function percent(alive: number, total: number): number {
  return total ? Math.round((alive / total) * 100) : 0;
}

function daily(days: number[]): number[] {
  return days.map((value, k) => value - (days[k - 1] ?? 0));
}

function tone(value: number): Tone {
  return value < 0 ? 'down' : 'up';
}

function wallet(data: Data, view: View, stamps: boolean): Stats | null {
  const { week } = data;
  if (!week) {
    return null;
  }
  const first = data.survival?.cohorts.find((cohort) => cohort.total > 0);
  const rows: [string, string][] = [
    ['SOL', sign(week.sol)],
    ['trades', `${week.trades}${week.more ? '+' : ''}`],
    first ? [`launch ${first.days}d`, `${percent(first.alive, first.total)}%`] : ['tip', week.word],
  ];
  const big = {
    me: {
      value: week.me,
      kind: 'signed',
      tone: tone(week.me),
      label: 'wallet · weekly',
    },
    sol: {
      value: week.sol,
      kind: 'signed',
      tone: tone(week.sol),
      label: 'SOL · weekly',
    },
    trades: {
      value: week.trades,
      kind: 'count',
      tone: 'ink',
      label: 'trades · this week',
    },
  } as const;
  const key = view === 'sol' || view === 'trades' ? view : 'me';
  return {
    big: big[key],
    bars: level(stamps ? daily(week.days) : week.days),
    hot: stamps ? week.best : week.days.length - 1,
    spark: week.days,
    rows,
  };
}

function survival(data: Data, index: number): Stats | null {
  const cohorts = data.survival?.cohorts.filter((cohort) => cohort.total > 0) ?? [];
  const cohort = cohorts[index] ?? cohorts[0];
  if (!cohort) {
    return null;
  }
  const groups = cohort.groups.filter((group) => group.total >= 5).slice(0, 5);
  const value = percent(cohort.alive, cohort.total);
  return {
    big: {
      value,
      kind: 'percent',
      tone: value < 50 ? 'down' : 'up',
      label: `launched ${cohort.days}d ago · alive`,
    },
    bars: groups.map((group) => percent(group.alive, group.total) / 100),
    hot: 0,
    spark: [],
    rows: cohorts.map((item) => [`${item.days}d`, `${item.alive}/${item.total}`]),
  };
}

export function stats(recipe: Recipe, data: Data, view: View): Stats | null {
  const types = new Set(recipe.blocks.map((block) => block.type));
  const own = types.has('week') ? wallet(data, view, types.has('stamps')) : null;
  return own ?? survival(data, view === 'alive30' ? 1 : 0);
}

export function ticker(data: Data): string[] {
  const items: string[] = [];
  if (data.week) {
    items.push(`SOL ${sign(data.week.sol)} this week`, `sample wallet ${sign(data.week.me)}`);
    items.push(`${data.week.trades}${data.week.more ? '+' : ''} trades`);
  }
  for (const cohort of data.survival?.cohorts ?? []) {
    items.push(`${percent(cohort.alive, cohort.total)}% of ${cohort.days}-day launches are alive`);
    const best = cohort.groups
      .filter((group) => group.total >= 5)
      .toSorted((a, b) => b.alive / b.total - a.alive / a.total)[0];
    if (best) {
      items.push(`${best.dex} · ${cohort.days}d · ${percent(best.alive, best.total)}% alive`);
    }
  }
  return items;
}
