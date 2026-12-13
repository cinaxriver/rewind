import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const Entry = z.object({
  prompt: z.string(),
  title: z.string(),
  skin: z.string(),
  blocks: z.array(z.string()),
  fix: z.boolean(),
  at: z.number(),
});

export type Entry = z.infer<typeof Entry>;

const file = join(process.cwd(), 'data', 'entries.json');
const limit = 2000;

@Injectable()
export class Store {
  private entries: Promise<Entry[]> = readFile(file, 'utf8')
    .then((text) => z.array(Entry).catch([]).parse(JSON.parse(text)))
    .catch(() => []);

  public all(): Promise<Entry[]> {
    return this.entries;
  }

  public async add(entry: Entry): Promise<void> {
    const next = [...(await this.entries), entry].slice(-limit);
    this.entries = Promise.resolve(next);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(next));
  }
}
