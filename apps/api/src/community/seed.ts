import type { Entry } from './store';

const day = 86_400_000;

function seed(prompt: string, title: string, skin: string, blocks: string[], ago: number): Entry {
  return { prompt, title, skin, blocks, fix: false, at: Date.now() - ago * day };
}

const wallet = ['week', 'cover', 'passport', 'stamps', 'stickers'];
const launch = ['survival', 'cover', 'survival-page', 'stickers'];

export const seeds: Entry[] = [
  seed('turn my trades this week into a notebook', 'My week', 'candy', wallet, 1),
  seed('turn my trades this week into a notebook', 'My week', 'candy', wallet, 2),
  seed('turn my trades this week into a notebook', 'My week', 'candy', wallet, 3),
  seed('how many recent launches are alive?', 'Launch report', 'ice', launch, 1),
  seed('how many recent launches are alive?', 'Launch report', 'ice', launch, 2),
  seed('memecoin launches and survival', 'Memecoin counter', 'pistachio', launch, 2),
  seed('memecoin launches and survival', 'Memecoin counter', 'pistachio', launch, 4),
  seed('compare my wallet with SOL', 'Me versus SOL', 'candy', wallet, 1),
  seed('compare my wallet with SOL', 'Me versus SOL', 'ice', wallet, 3),
  seed('what did I do this weekend', 'Weekend notebook', 'ice', ['week', 'stamps', 'stickers'], 2),
  seed('how long do pump.fun launches live', 'Pump.fun diary', 'candy', launch, 5),
  seed(
    'a short cover and passport page',
    'Passport',
    'pistachio',
    ['cover', 'week', 'passport'],
    6,
  ),
  seed('which day did I trade the most', 'Trade machine', 'pistachio', wallet, 4),
  seed('30 day survival rate', '30 days', 'ice', ['survival', 'survival-page'], 3),
];
