import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { Queue } from 'bullmq';

import { queue } from './rewind.job';

const solana = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

@Controller('rewinds')
export class RewindController {
  constructor(@InjectQueue(queue) private readonly rewinds: Queue) {}

  @Post(':wallet')
  public async start(@Param('wallet') wallet: string): Promise<{ job: string | undefined }> {
    if (!solana.test(wallet)) {
      throw new BadRequestException('not a solana wallet');
    }
    const day = new Date().toISOString().slice(0, 10);
    const job = await this.rewinds.add(
      'week',
      { wallet },
      { jobId: `${wallet}-${day}`, removeOnFail: true },
    );
    return { job: job.id };
  }

  @Get('jobs/:job')
  public async show(@Param('job') id: string): Promise<{ state: string; result: unknown }> {
    const job = await this.rewinds.getJob(id);
    if (!job) {
      throw new NotFoundException();
    }
    return { state: await job.getState(), result: job.returnvalue };
  }
}
