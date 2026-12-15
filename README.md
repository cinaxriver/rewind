# rewind

Your Solana wallet's week, set against the market.

Paste a wallet and rewind shows what your swaps are worth now, next to what the same money would be worth if it had gone into SOL at the same moments. It also checks how many Solana pools created a week ago and a month ago still have liquidity. The result is a short story you flip through and share as a link.

Built on the CoinGecko API for the Long Tail hackathon, Analytics track.

- Live: https://rewind-solana.pages.dev

## Running it

You need [Bun](https://bun.sh), Docker (for Redis) and a CoinGecko Pro API key.

Create `.env` in the project root:

```
COINGECKO_API_KEY=your-key
DEEPSEEK_API_KEY=your-key
```

The DeepSeek key is only used by the studio, where you describe a page and it gets built from blocks. Everything else works without it.

```
bun install
bun run redis
bun run dev
```

The web app is on http://localhost:3000 and the API on port 3001.

## Where the numbers come from

**Your week.** Swaps come from `/onchain/networks/solana/wallets/{address}/trades` and SOL prices from `/coins/solana/market_chart`. For each swap we take the dollar amount spent and compare two outcomes: the token you got, and SOL bought at that moment.

**Survival.** `/onchain/pools/megafilter` gives pools created in a one-day window, seven days ago and thirty days ago. A pool counts as alive if its reserve is still above the threshold.

## What to keep in mind

- Only the first page of a wallet's trades is read, so very active wallets are partial.
- A token is priced at the last price seen in the wallet's own trades, not a live quote.
- Survival looks at a sample of up to 200 pools per window, not every pool.
- Reserve is not the same as real liquidity. Some pools report money you could never take out.

## Layout

- `apps/api` is NestJS: CoinGecko calls, the calculations and the studio's model call.
- `apps/web` is Next.js: the feed, the canvas pages and the studio.
