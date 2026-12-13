import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { z } from 'zod';

import { llm, toolCall } from '../llm';
import type { Summary } from './community';

const Output = z.object({
  headline: z.string().min(1).max(160),
  themes: z.array(z.object({ name: z.string(), note: z.string() })).max(4),
  tip: z.string().max(200),
});

export type Insight = z.infer<typeof Output> & { llm: boolean };

const tool = {
  name: 'write_insight',
  description: 'Writes a shared insight from the community requests.',
  input_schema: {
    type: 'object',
    properties: {
      headline: { type: 'string', description: 'A one sentence shared insight, in English.' },
      themes: {
        type: 'array',
        maxItems: 4,
        items: {
          type: 'object',
          properties: { name: { type: 'string' }, note: { type: 'string' } },
          required: ['name', 'note'],
        },
      },
      tip: { type: 'string', description: 'A creative recipe idea nobody has asked for yet.' },
    },
    required: ['headline', 'themes', 'tip'],
  },
};

const system = `You are the community analyst of a Solana wallet notebook app. You get counts of the requests users wrote. Find the shared theme, say in one sentence what people are curious about, write at most 4 themes and suggest a creative recipe nobody has tried yet. Write in plain English. Answer only with the write_insight tool. Do not invent numbers beyond the given counts.`;

function fallback(summary: Summary): Insight {
  const first = summary.themes[0];
  return {
    headline: first
      ? `Most asked topic: ${first.text} (${first.count} requests).`
      : 'No shared theme yet.',
    themes: summary.themes.slice(0, 4).map((theme) => ({
      name: theme.text,
      note: `came up in ${theme.count} requests`,
    })),
    tip: 'Once an API key is added, this summary is written by the model.',
    llm: false,
  };
}

@Injectable()
export class InsightMaker {
  private cache: { key: string; at: number; value: Insight } | undefined;

  public async make(summary: Summary): Promise<Insight> {
    if (!llm.key) {
      return fallback(summary);
    }
    const key = `${summary.sample}${summary.total}`;
    if (this.cache?.key === key && Date.now() - this.cache.at < 600_000) {
      return this.cache.value;
    }
    const output = Output.safeParse(await toolCall(system, tool, JSON.stringify(summary)));
    if (!output.success) {
      throw new UnprocessableEntityException('The model could not produce a valid insight.');
    }
    const value = { ...output.data, llm: true };
    this.cache = { key, at: Date.now(), value };
    return value;
  }
}
