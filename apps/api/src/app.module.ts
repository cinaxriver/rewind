import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { Coingecko } from './coingecko/coingecko';
import { CoingeckoController } from './coingecko/coingecko.controller';
import { CommunityController } from './community/community.controller';
import { InsightMaker } from './community/insight';
import { Store } from './community/store';
import { RewindController } from './queue/rewind.controller';
import { queue, RewindJob } from './queue/rewind.job';
import { Draft } from './recipe/draft';
import { RecipeController } from './recipe/recipe.controller';

@Module({
  imports: [
    BullModule.forRoot({
      connection: { host: 'localhost', port: Number(process.env.REDIS_PORT ?? 6380) },
    }),
    BullModule.registerQueue({ name: queue }),
  ],
  controllers: [CoingeckoController, RewindController, RecipeController, CommunityController],
  providers: [Coingecko, Draft, InsightMaker, RewindJob, Store],
})
export class AppModule {}
