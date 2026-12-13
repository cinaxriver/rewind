import { BadGatewayException, Injectable } from '@nestjs/common';

@Injectable()
export class Coingecko {
  private readonly base = 'https://pro-api.coingecko.com/api/v3';
  private readonly key = process.env.COINGECKO_API_KEY ?? '';

  public async json(path: string): Promise<unknown> {
    const response = await fetch(`${this.base}${path}`, {
      headers: { 'x-cg-pro-api-key': this.key },
    });
    if (!response.ok) {
      throw new BadGatewayException(`coingecko ${response.status}`);
    }
    return response.json();
  }
}
