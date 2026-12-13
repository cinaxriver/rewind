import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { z } from 'zod';

import { llm, toolCall } from '../llm';
import { Block, blockTypes, metrics, tones } from './block';
import { Recipe, skinIds } from './recipe';

type Data = 'week' | 'survival';

const Output = z.object({
  title: z.string(),
  skin: z.enum(skinIds),
  blocks: z.array(z.looseObject({ type: z.string() })),
});

const text = (description: string): object => ({ type: 'string', description });

const tool = {
  name: 'write_recipe',
  description: 'Writes the notebook recipe for the user request.',
  input_schema: {
    type: 'object',
    properties: {
      title: text('Short English recipe title (at most 80 characters).'),
      skin: { type: 'string', enum: skinIds },
      blocks: {
        type: 'array',
        minItems: 1,
        maxItems: 12,
        items: {
          type: 'object',
          required: ['type'],
          properties: {
            type: { type: 'string', enum: blockTypes },
            text: text('Main text: title, label, caption or note content (at most 80).'),
            sub: text('Second text: subtitle, who said it, description (at most 120).'),
            tone: { type: 'string', enum: tones, description: 'Main color.' },
            items: {
              type: 'array',
              maxItems: 8,
              items: { type: 'string' },
              description:
                'List: notes, stop names, timeline rows ("label | note"), comparison rows ("label | you | SOL"), receipt rows ("name | value"), progress rows ("label | 0-100"), leaderboard rows ("name | value"), doodle shapes (arrow, circle, star, squiggle, spiral, heart, cross), ticket [from, to], scoreboard [left, right], matrix [x low, x high, y low, y high], word cloud words, checklist lines, postcard address lines.',
            },
            metric: {
              type: 'string',
              enum: metrics,
              description: 'Measure for stats, counter, gauge and thermometer.',
            },
            compare: { type: 'string', enum: ['none', 'sol', 'cohorts'] },
            unit: text('Unit for stats and gauge.'),
            arrow: { type: 'boolean', description: 'stats: trend arrow.' },
            kind: text(
              'chart: line|bar|donut|heat. route: dotted|solid. code: qr|bars. marquee: solid|outline|stripes. progress: bar|pill|segments. gauge: needle|arc. leaderboard: bars|dots. calendar: week|month. sparkline: smooth|steps. pattern: dots|stripes|grid|waves|checks|zigzag. checklist: check|cross|star. scoreboard: flip|plain. rings: round|flat. halftone: orb|wave|bars.',
            ),
            source: {
              type: 'string',
              enum: ['wallet', 'launch'],
              description: 'chart and sparkline data.',
            },
            align: { type: 'string', enum: ['left', 'center', 'right'] },
            size: { type: 'string', enum: ['m', 'l', 'xl'] },
            underline: { type: 'boolean' },
            angle: { type: 'number', description: 'Degrees, between -25 and 25.' },
            tape: { type: 'boolean', description: 'note, polaroid and postcard: tape.' },
            font: { type: 'string', enum: ['hand', 'mono'] },
            shape: text(
              'stamp: circle|rect|star|ticket. badge: star|circle|shield. polaroid and postcard: square|circle.',
            ),
            ribbon: { type: 'boolean' },
            wear: { type: 'number', description: 'stamp: wear, between 0 and 1.' },
            count: {
              type: 'integer',
              description:
                'stamp: how many (1-3). marquee and rings: 1-3. checklist: how many are done (0-8).',
            },
            seed: {
              type: 'integer',
              description: 'doodle, wordcloud and matrix: changes the layout.',
            },
            min: { type: 'number', description: 'survival: lowest pool reserve (dollars).' },
          },
        },
      },
    },
    required: ['title', 'skin', 'blocks'],
  },
};

const system = `You write notebook recipes for a Solana wallet app. A recipe is a title, a skin and ordered blocks. Each block is a page with parameters. Answer only with the write_recipe tool. Write all text in English.

Data blocks (not pages, they fetch data):
- week: the wallet's trades over the last 7 days and how it did against SOL.
- survival: how many token pools launched 7 and 30 days ago are still alive.

Classic pages (no parameters, each at most once): cover, passport (wallet identity, needs week), stamps (daily stamps, needs week), survival-page (launch survival, needs survival), stickers (stickers that spill over the edge).

Parameterized pages (use as many as you like, repeats allowed):
- title: big title. text, sub, align, size (m|l|xl), tone, underline.
- stats: one big number card. metric (wallet|sol|trades|best|alive7|alive30), text (label), compare (none|sol|cohorts), unit, arrow, tone.
- chart: line|bar|donut|heat chart. kind, source (wallet|launch), text (title), tone.
- timeline: items give your own rows ("label | note"), without items it shows the days of the week.
- note: sticky notes. items (at most 3 notes), tone, angle, tape, font (hand|mono).
- ticket: ticket. text, sub, items ([from, to]), tone.
- polaroid: photo frame. text (caption), angle, shape (square|circle), tape, tone.
- badge: badge or medal. text, sub, shape (star|circle|shield), ribbon, tone.
- quote: speech bubble. text, sub (who), align (left|right), tone.
- route: map route. items (stops), kind (dotted|solid), text, tone.
- counter: big odometer counter. metric, text, size, tone.
- compare: comparison table. items ("label | you | SOL"), sub ("you | SOL" headers), text, tone.
- code: QR or barcode tag. kind (qr|bars), text, sub, tone.
- doodle: scribbles. items (shapes: arrow, circle, star, squiggle, spiral, heart, cross), seed, tone.
- stamp: big stamp. text, shape (circle|rect|star|ticket), tone, angle, wear (0-1), count (1-3).
- marquee: diagonal text bands. text, sub, kind (solid|outline|stripes), size, angle, count (1-3), tone.
- progress: progress bars. items ("label | 0-100"), kind (bar|pill|segments), text, tone.
- gauge: speedometer. metric, kind (needle|arc), unit, text, tone.
- receipt: shop receipt. items ("name | value"), text (shop name), sub (footer), angle, tone.
- leaderboard: ranked list. items ("name | value"), kind (bars|dots), text, tone.
- calendar: week or month strip colored by daily moves. kind (week|month), text, sub, tone.
- sparkline: big line with low and high. source (wallet|launch), kind (smooth|steps), text, tone.
- pattern: full page pattern with a label plate. kind (dots|stripes|grid|waves|checks|zigzag), size, angle, text, sub, tone.
- checklist: checkbox list. items, count (how many are done), kind (check|cross|star), font (hand|mono), text, tone.
- visas: perforated visa stamp tiles. items ("title | note"), text, sub, tone.
- tally: three huge numbers with pill labels. items ("number | label"), text, tone.
- halftone: dot-matrix art with a caption. kind (orb|wave|bars), seed, text, sub, tone.
- wordcloud: word cloud. items (words), seed, text, tone.
- scoreboard: you versus SOL flip tiles. items ([left name, right name]), kind (flip|plain), text, tone.
- postcard: postcard. text (message), items (address lines), sub, angle, shape (square|circle), tape, tone.
- thermometer: thermometer. metric, size, unit, text, tone.
- matrix: 2x2 quadrant with a dot for you. items ([x low, x high, y low, y high]), seed, text, tone.
- rings: activity rings. count (1-3), kind (round|flat), text, tone.

Tones: brand (skin color), up (green), down (red), sun, sky, lav, ink.
Skins: candy (pink on cream), pistachio (green), ice (blue), sunset (burnt orange), lavender (purple), mint (teal green), kraft (brown paper), midnight (navy and gold), cherry (deep red), graphite (black and white), sand (warm tan), ocean (sea teal), neon (neon green on violet), lemon (yellow and olive), coral (coral red with dark ink), marigold (yellow with dark ink), cobalt (royal blue with cream ink), parchment (cream paper with navy ink). Pick the one that suits the story.

Rules:
- Pages follow block order. At most 12 blocks. Use few pages for a short notebook and many for a rich one.
- Use as much variety as the page count allows. Do not repeat the same thing. Do not leave parameters empty: pick color, angle and text to suit the request.
- If the user says "my trades" or "my week", use week and wallet pages (passport, stamps, stats, chart, timeline, calendar, scoreboard, matrix). If they say "launch", "survival" or "memecoin", use survival and survival-page, stats (alive7, alive30), rings, progress or chart (source launch).
- Keep text short and in English. Never invent numbers; figures come from the data.
- If a current recipe is given, apply the request to it, keep what was not asked to change, and keep the parameters. Keep the skin unless a color was asked for.`;

const once = new Set([
  'survival',
  'week',
  'cover',
  'passport',
  'stamps',
  'survival-page',
  'stickers',
]);

const fixed: Partial<Record<Block['type'], Data>> = {
  passport: 'week',
  stamps: 'week',
  'survival-page': 'survival',
};

function listed(items: string[] | undefined, otherwise: Data): Data[] {
  return items?.length ? [] : [otherwise];
}

const weekly = new Set(['timeline', 'compare', 'receipt', 'calendar', 'scoreboard', 'matrix']);
const launched = new Set(['route', 'progress', 'leaderboard', 'rings']);

function measuredList(block: Block): Data[] {
  const items = 'items' in block ? block.items : undefined;
  if (weekly.has(block.type)) {
    return block.type === 'calendar' || block.type === 'scoreboard' || block.type === 'matrix'
      ? ['week']
      : listed(items, 'week');
  }
  return launched.has(block.type) ? listed(items, 'survival') : [];
}

function measured(block: Block): Data[] {
  if (
    block.type === 'stats' ||
    block.type === 'counter' ||
    block.type === 'gauge' ||
    block.type === 'thermometer'
  ) {
    return [block.metric?.startsWith('alive') ? 'survival' : 'week'];
  }
  if (block.type === 'chart' || block.type === 'sparkline') {
    return [block.source === 'launch' ? 'survival' : 'week'];
  }
  return measuredList(block);
}

function needs(block: Block): Data[] {
  const own = fixed[block.type];
  return own ? [own] : measured(block);
}

function normalize(blocks: Block[]): Block[] {
  const seen = new Set<string>();
  const kept = blocks.filter((block) => {
    if (!once.has(block.type)) {
      return true;
    }
    const fresh = !seen.has(block.type);
    seen.add(block.type);
    return fresh;
  });
  const have = new Set(kept.map((block) => block.type));
  const wanted = [...new Set(kept.flatMap(needs))].filter((type) => !have.has(type));
  return [...wanted.map((type) => ({ type })), ...kept].slice(0, 12);
}

@Injectable()
export class Draft {
  public async make(prompt: string, current: Recipe | undefined): Promise<Recipe> {
    if (!llm.key) {
      throw new ServiceUnavailableException(
        'The LLM needs ANTHROPIC_API_KEY. Add the key to the .env file and restart the API.',
      );
    }
    const output = Output.safeParse(await this.ask(prompt, current));
    const parsed = output.success
      ? Recipe.safeParse({
          title: output.data.title.trim().slice(0, 80) || 'Untitled notebook',
          container: 'notebook',
          skin: output.data.skin,
          blocks: output.data.blocks.slice(0, 12),
        })
      : undefined;
    if (!parsed?.success) {
      throw new UnprocessableEntityException(
        'The model could not produce a valid recipe. Change the request a little and try again.',
      );
    }
    return { ...parsed.data, blocks: normalize(parsed.data.blocks) };
  }

  private async ask(prompt: string, current: Recipe | undefined): Promise<unknown> {
    const state = current ? JSON.stringify(current) : 'none';
    return toolCall(system, tool, `Current recipe: ${state}\nRequest: ${prompt}`);
  }
}
