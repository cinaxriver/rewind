import { z } from 'zod';

const Count = z.object({ text: z.string(), count: z.number() });

const Summary = z.object({
  sample: z.boolean(),
  total: z.number(),
  questions: z.array(Count),
  data: z.array(Count),
  themes: z.array(Count),
  recipes: z.array(
    z.object({
      title: z.string(),
      skin: z.string(),
      blocks: z.array(z.string()),
      count: z.number(),
    }),
  ),
});

const Insight = z.object({
  headline: z.string(),
  themes: z.array(z.object({ name: z.string(), note: z.string() })),
  tip: z.string(),
  llm: z.boolean(),
});

export type Summary = z.infer<typeof Summary>;
export type Insight = z.infer<typeof Insight>;

async function get(path: string): Promise<unknown> {
  const response = await fetch(`/api/community${path}`);
  if (!response.ok) {
    throw new Error(`${response.status}`);
  }
  return response.json();
}

export async function summary(): Promise<Summary> {
  return Summary.parse(await get(''));
}

export async function insight(): Promise<Insight> {
  return Insight.parse(await get('/insight'));
}
