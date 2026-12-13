'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { ease, look, timing, type Look } from './look';
import { Count, Glyph, Orb, Reveal, Step } from './motion';
import type { Week } from './week';

export type Slide = { id: string; view: ReactNode };

const hero =
  'block text-[24cqmin] font-black leading-[0.9] tracking-tighter tabular-nums @xl:text-[30cqmin]';
const word = 'text-[18cqmin] font-black leading-[0.92] tracking-tighter @xl:text-[22cqmin]';

export function title(text: string): string {
  return `${text.charAt(0).toLocaleUpperCase('en-US')}${text.slice(1)}`;
}

export function short(wallet: string): string {
  return `${wallet.slice(0, 4)}…${wallet.slice(-4)}`;
}

function day(date: Date): string {
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'long' });
}

export function range(): string {
  const end = new Date();
  return `${day(new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000))} – ${day(end)}`;
}

function percent(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
}

function Frame({
  index,
  tag,
  look: l,
  main,
  caption,
  visual,
}: {
  index: number;
  tag: string;
  look: Look;
  main: ReactNode;
  caption?: string;
  visual?: ReactNode;
}): ReactNode {
  return (
    <div className="relative flex h-full flex-col justify-between px-[7cqmin] pb-[7cqmin] pt-[10cqmin] text-paper">
      <Step at="tag" className="flex items-center justify-between text-[3.4cqmin] font-semibold">
        <span className="rounded-full bg-paper px-[3.4cqmin] py-[1.4cqmin] text-ink">{tag}</span>
        <span className="tabular-nums text-paper/70">0{index} / 05</span>
      </Step>
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-[5cqmin] @xl:flex-row @xl:items-center @xl:justify-between">
        <div>{main}</div>
        <Step at="visual" className="w-[20cqmin] shrink-0 @xl:w-[34cqmin]">
          <div style={{ color: l.accent }}>
            {visual ?? <Glyph kind={l.kind} className="aspect-square w-full" />}
          </div>
        </Step>
      </div>
      <Step
        at="caption"
        className="min-h-[10cqmin] max-w-[62cqmin] text-[4.4cqmin] font-medium leading-snug"
      >
        {caption}
      </Step>
    </div>
  );
}

export function Intro(): ReactNode {
  const l = look(null, '');
  return (
    <Frame
      index={1}
      tag="rewind"
      look={l}
      main={
        <p className="text-[11cqmin] font-black leading-[0.95] tracking-tighter @xl:text-[15cqmin]">
          <Reveal text="A lot happened on Solana this week." />
        </p>
      }
      caption="What did you do?"
    />
  );
}

function Market({ sol, look: l }: { sol: number; look: Look }): ReactNode {
  const arrow = (
    <span className="block text-center text-[20cqmin] font-black leading-none @xl:text-[30cqmin]">
      {sol < 0 ? '↓' : '↑'}
    </span>
  );
  return (
    <Frame
      index={1}
      tag={sol < 0 ? 'market fell' : 'market rose'}
      look={l}
      main={<Count value={sol} digits={1} signed suffix="%" className={hero} />}
      caption="SOL, over the last seven days."
      visual={arrow}
    />
  );
}

function Trades({
  trades,
  more,
  look: l,
}: {
  trades: number;
  more: boolean;
  look: Look;
}): ReactNode {
  return (
    <Frame
      index={2}
      tag="sen"
      look={l}
      main={<Count value={trades} suffix={more ? '+' : ''} className={hero} />}
      caption="trades. The market wobbled and so did you."
    />
  );
}

function Pause({ look: l }: { look: Look }): ReactNode {
  return (
    <Frame
      index={3}
      tag="and"
      look={l}
      main={
        <p className={word}>
          <Reveal text="the real story…" />
        </p>
      }
    />
  );
}

function Identity({ data, look: l }: { data: Week; look: Look }): ReactNode {
  return (
    <Frame
      index={4}
      tag="your word this week"
      look={l}
      main={
        <p className={word}>
          <Reveal text={title(data.word)} />
        </p>
      }
      caption={`${data.word} (i.) ${data.meaning}`}
    />
  );
}

function Stats({ data }: { data: Week }): ReactNode {
  return (
    <div className="flex gap-[8cqmin] tabular-nums">
      <p className="flex flex-col">
        <span className={`text-[7cqmin] font-black ${data.sol < 0 ? 'text-down' : 'text-up'}`}>
          {percent(data.sol)}
        </span>
        <span className="text-[3cqmin] text-paper/70">SOL</span>
      </p>
      <p className="flex flex-col">
        <span className="text-[7cqmin] font-black">{`${data.trades}${data.more ? '+' : ''}`}</span>
        <span className="text-[3cqmin] text-paper/70">trades</span>
      </p>
    </div>
  );
}

function Share({ data, wallet, look: l }: { data: Week; wallet: string; look: Look }): ReactNode {
  return (
    <div className="flex h-full items-center justify-center p-[6cqmin]">
      <motion.div
        className="flex h-full max-w-full flex-col justify-between rounded-[5cqmin] border border-white/20 bg-black/35 p-[6cqmin] aspect-[4/5] backdrop-blur-md"
        initial={{ opacity: 0, y: '3cqmin' }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: timing.at.tag, duration: timing.rise, ease: ease.out }}
      >
        <div className="flex items-center gap-[3cqmin] text-[3.4cqmin]">
          <Orb colors={l.colors} className="w-[8cqmin]" />
          <span className="font-bold">rewind</span>
          <span className="ml-auto whitespace-nowrap text-paper/70">{range()}</span>
        </div>
        <div>
          <p className="text-[12cqmin] font-black leading-[0.92] tracking-tighter">
            {title(data.word)}
          </p>
          <p className="mt-[2cqmin] text-[3.8cqmin] text-paper/80">{data.meaning}</p>
        </div>
        <Stats data={data} />
        <p className="flex justify-between text-[3cqmin] text-paper/70">
          <span>{short(wallet)}</span>
          <span>data by coingecko</span>
        </p>
      </motion.div>
    </div>
  );
}

export function slides(data: Week, wallet: string): Slide[] {
  const l = look(data, wallet);
  return [
    { id: 'market', view: <Market sol={data.sol} look={l} /> },
    { id: 'trades', view: <Trades trades={data.trades} more={data.more} look={l} /> },
    { id: 'pause', view: <Pause look={l} /> },
    { id: 'identity', view: <Identity data={data} look={l} /> },
    { id: 'share', view: <Share data={data} wallet={wallet} look={l} /> },
  ];
}
