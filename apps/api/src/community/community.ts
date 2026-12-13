import type { Entry } from './store';

type Count = { text: string; count: number };
export type Summary = {
  sample: boolean;
  total: number;
  questions: Count[];
  data: Count[];
  themes: Count[];
  recipes: { title: string; skin: string; blocks: string[]; count: number }[];
};

const dataNames: Record<string, string> = {
  week: 'wallet trades',
  survival: 'launch data',
  cover: 'cover',
  passport: 'passport page',
  stamps: 'stamps page',
  'survival-page': 'survival page',
  stickers: 'stickers',
};

const themes: [RegExp, string][] = [
  [/wallet|trade|week|report|stamp/i, 'my wallet and week'],
  [/launch|alive|survival|pump/i, 'launch survival'],
  [/meme/i, 'memecoin'],
  [/sol\b|compare|versus|market/i, 'comparison with the market'],
  [/cover|passport|skin|color/i, 'look and identity'],
];

function top(counts: Map<string, number>, size: number): Count[] {
  return [...counts]
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, size)
    .map(([text, count]) => ({ text, count }));
}

function tally(values: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function recipes(entries: Entry[]): Summary['recipes'] {
  const groups = new Map<string, Summary['recipes'][number]>();
  for (const { title, skin, blocks } of entries) {
    const key = `${title}|${skin}|${blocks.join()}`;
    const found = groups.get(key);
    groups.set(
      key,
      found ? { ...found, count: found.count + 1 } : { title, skin, blocks, count: 1 },
    );
  }
  return [...groups.values()].toSorted((a, b) => b.count - a.count).slice(0, 4);
}

export function summarize(entries: Entry[], sample: boolean): Summary {
  const prompts = entries.filter((entry) => !entry.fix).map((entry) => entry.prompt.toLowerCase());
  const matched = prompts.flatMap((prompt) =>
    themes.filter(([rule]) => rule.test(prompt)).map(([, name]) => name),
  );
  return {
    sample,
    total: entries.length,
    questions: top(tally(prompts), 6),
    data: top(
      tally(entries.flatMap((entry) => entry.blocks.map((block) => dataNames[block] ?? block))),
      6,
    ),
    themes: top(tally(matched), 5),
    recipes: recipes(entries),
  };
}
