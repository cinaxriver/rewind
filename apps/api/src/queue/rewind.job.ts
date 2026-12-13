import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { Coingecko } from '../coingecko/coingecko';
import { week, type Week } from '../rewind/week';

export const queue = 'rewinds';

@Processor(queue)
export class RewindJob extends WorkerHost {
  constructor(private readonly coingecko: Coingecko) {
    super();
  }

  public process(job: Job<{ wallet: string }>): Promise<Week> {
    return week(this.coingecko, job.data.wallet);
  }
}
