'use client';

import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import { useFonts } from './fonts';
import { spring } from './look';
import { skinPalette } from './paint';
import {
  demo,
  encode,
  featured,
  gallery,
  parseSaved,
  savedKey,
  type Data,
  type Entry,
} from './recipe';
import { Shell, WalletBox } from './shell';
import { Stage } from './stage';
import { ticker } from './stats';
import { card, frame, Story } from './story';
import { setWallet, useWallet } from './wallet';

function useDemo(): Data | null {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    demo()
      .then(setData)
      .catch(() => setData({}));
  }, []);
  return data;
}

const accent = skinPalette('candy', true).b;

function Ticker({ lines }: { lines: string[] }): ReactNode {
  return (
    <ul className="flex flex-col gap-3 text-center">
      {lines.length === 0 ? <li className="rw-shimmer h-28 rounded-[14px] bg-current/20" /> : null}
      {lines.map((line, k) => (
        <motion.li
          key={line}
          initial={{ x: -24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ ...spring.enter, delay: 0.1 + k * 0.08 }}
          className={`font-black leading-tight tracking-tight ${k === 0 ? 'text-[40px]' : 'text-[24px] opacity-90'}`}
        >
          {line}
        </motion.li>
      ))}
    </ul>
  );
}

function Now({ sample }: { sample: Data | null }): ReactNode {
  const wallet = useWallet();
  const lines = sample ? ticker(sample).slice(0, 4) : [];
  return (
    <div className={frame}>
      <section aria-label="now" className={`${card} relative`}>
        <Stage accent={accent} color={accent} seed="now" index={0} live scene>
          <div className="relative flex h-full flex-col justify-center gap-8 px-6 pt-16 text-center sm:pt-0">
            <p className="rw-label !text-[inherit] opacity-70">now on solana</p>
            <Ticker lines={lines} />
            <div className="flex flex-col gap-3">
              <p className="rw-quiet !text-[inherit] opacity-80">
                {wallet
                  ? 'Every post below uses your wallet.'
                  : 'Add your wallet and every post below refills with it.'}
              </p>
              <WalletBox
                onOpen={setWallet}
                busy={false}
                label={wallet ? 'change' : 'use my wallet'}
                glass
              />
            </div>
            <motion.p
              animate={{ y: [0, 7, 0] }}
              transition={{
                duration: 1.8,
                ease: 'easeInOut',
                repeat: Infinity,
              }}
              className="rw-label !text-[inherit] pb-24 opacity-80 sm:pb-6"
            >
              swipe up ↓
            </motion.p>
          </div>
        </Stage>
      </section>
    </div>
  );
}

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

function useEntries(): Entry[] {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(savedKey) ?? '[]',
    () => '[]',
  );
  return useMemo(() => {
    const mine = parseSaved(raw).map<Entry>((recipe) => ({
      by: 'me',
      view: 'me',
      tags: ['wallet'],
      recipe,
    }));
    const all = [...mine, ...featured, ...gallery];
    const codes = all.map((entry) => encode(entry.recipe));
    return all.filter((_, k) => codes.indexOf(codes[k] ?? '') === k);
  }, [raw]);
}

export function Explore(): ReactNode {
  const sample = useDemo();
  const wallet = useWallet();
  const fonts = useFonts();
  const entries = useEntries();
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <Shell bare>
      <div
        ref={scroller}
        className="fixed inset-0 snap-y snap-mandatory overflow-y-scroll overscroll-contain [scrollbar-width:none]"
      >
        <Now sample={sample} />
        {entries.map((entry) => (
          <Story
            key={encode(entry.recipe)}
            entry={entry}
            sample={sample}
            wallet={wallet}
            fonts={fonts}
            scroller={scroller}
          />
        ))}
      </div>
    </Shell>
  );
}
