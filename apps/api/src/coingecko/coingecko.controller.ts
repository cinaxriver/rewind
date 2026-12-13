import { Controller, Get, Param, Query } from '@nestjs/common';

import { Coingecko } from './coingecko';

@Controller()
export class CoingeckoController {
  constructor(private readonly coingecko: Coingecko) {}

  @Get('coins/:id/price')
  public price(@Param('id') id: string): Promise<unknown> {
    return this.coingecko.json(`/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd`);
  }

  @Get('coins/:id/chart')
  public chart(@Param('id') id: string, @Query('days') days = '7'): Promise<unknown> {
    return this.coingecko.json(
      `/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${encodeURIComponent(days)}`,
    );
  }

  @Get('wallets/:address/trades')
  public trades(@Param('address') address: string): Promise<unknown> {
    return this.coingecko.json(
      `/onchain/networks/solana/wallets/${encodeURIComponent(address)}/trades`,
    );
  }
}
