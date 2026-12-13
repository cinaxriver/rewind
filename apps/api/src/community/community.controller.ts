import { Controller, Get } from '@nestjs/common';

import { summarize, type Summary } from './community';
import { InsightMaker, type Insight } from './insight';
import { seeds } from './seed';
import { Store } from './store';

const minimum = 8;

@Controller('community')
export class CommunityController {
  constructor(
    private readonly store: Store,
    private readonly insight: InsightMaker,
  ) {}

  @Get()
  public async summary(): Promise<Summary> {
    const real = await this.store.all();
    const sample = real.length < minimum;
    return summarize(sample ? [...seeds, ...real] : real, sample);
  }

  @Get('insight')
  public async insights(): Promise<Insight> {
    return this.insight.make(await this.summary());
  }
}
