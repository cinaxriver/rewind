import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { z } from 'zod';

import { Coingecko } from '../coingecko/coingecko';
import { Store } from '../community/store';
import { Draft } from './draft';
import { Recipe, run, type Result } from './recipe';

const Request = z.object({
  recipe: Recipe,
  wallet: z
    .string()
    .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/)
    .optional(),
});

const Ask = z.object({ prompt: z.string().trim().min(1).max(500), current: Recipe.optional() });

@Controller('recipes')
export class RecipeController {
  constructor(
    private readonly coingecko: Coingecko,
    private readonly draft: Draft,
    private readonly store: Store,
  ) {}

  @Post('run')
  public async run(@Body() body: unknown): Promise<{ title: string; results: Result[] }> {
    const parsed = Request.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException('not a valid recipe');
    }
    const { recipe, wallet } = parsed.data;
    return { title: recipe.title, results: await run(recipe, this.coingecko, wallet) };
  }

  @Post('draft')
  public async make(@Body() body: unknown): Promise<{ recipe: Recipe }> {
    const parsed = Ask.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException('Bir istek yaz (en fazla 500 karakter).');
    }
    const { prompt, current } = parsed.data;
    const recipe = await this.draft.make(prompt, current);
    await this.store
      .add({
        prompt,
        title: recipe.title,
        skin: recipe.skin,
        blocks: recipe.blocks.map((block) => block.type),
        fix: Boolean(current),
        at: Date.now(),
      })
      .catch(() => undefined);
    return { recipe };
  }
}
