'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useMemo, useSyncExternalStore, type ReactNode } from 'react';

import { skinPalette } from './paint';
import { codeOf, encode, forget, parseSaved, savedKey, skins, type Recipe } from './recipe';
import { pill, Share, solid } from './share';
import { Shell, WalletBox } from './shell';
import { sound } from './sound';
import { Stage } from './stage';
import { setWallet, useWallet } from './wallet';

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

function useCreations(): Recipe[] {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(savedKey) ?? '[]',
    () => '[]',
  );
  return useMemo(() => parseSaved(raw), [raw]);
}

function Wallet(): ReactNode {
  const wallet = useWallet();
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[28px] font-black tracking-tight">My wallet</h2>
      <p className="rw-quiet !text-[inherit] max-w-md opacity-80">
        Every post in the feed refills with this wallet. Leave it empty to see the sample wallet.
      </p>
      <WalletBox onOpen={setWallet} busy={false} label="use this wallet" glass />
      {wallet ? (
        <p className="flex items-center gap-3 font-mono text-sm">
          <span className="truncate">
            {wallet.slice(0, 4)}…{wallet.slice(-4)}
          </span>
          <button type="button" onClick={() => setWallet('')} className="rw-label underline">
            use sample
          </button>
        </p>
      ) : null}
    </section>
  );
}

function Creation({ recipe }: { recipe: Recipe }): ReactNode {
  const code = encode(recipe);
  return (
    <motion.li
      layout
      className="flex flex-col gap-4 rounded-[22px] bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-black leading-tight">{recipe.title}</h3>
        <p className="rw-label !text-[inherit] opacity-70">
          {skins[recipe.skin].name} · {codeOf(recipe)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/studio?from=${code}`} className={pill}>
          remix
        </Link>
        <Share recipe={recipe} className={solid} />
        <Link href={`/r/${code}`} className={pill}>
          open
        </Link>
        <button
          type="button"
          onClick={() => {
            sound.thud();
            forget(recipe);
          }}
          className={pill}
        >
          delete
        </button>
      </div>
    </motion.li>
  );
}

function Creations(): ReactNode {
  const list = useCreations();
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[28px] font-black tracking-tight">My creations</h2>
      {list.length === 0 ? (
        <p className="rw-quiet !text-[inherit] opacity-80">
          Nothing yet.{' '}
          <Link href="/studio" className="underline">
            Make your first post
          </Link>
          , it shows up at the top of the feed.
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2">
          {list.map((recipe) => (
            <Creation key={encode(recipe)} recipe={recipe} />
          ))}
        </ul>
      )}
    </section>
  );
}

const accent = skinPalette('lavender', true).b;

export function Profile(): ReactNode {
  return (
    <Shell bare>
      <div className="fixed inset-0">
        <Stage accent={accent} color={accent} seed="me" index={1} live scene>
          <span />
        </Stage>
      </div>
      <div
        className="relative mx-auto flex max-w-2xl flex-col gap-14 px-6 pb-40 pt-24"
        style={{ color: accent }}
      >
        <h1 className="text-[44px] font-black leading-none tracking-tight sm:text-[64px]">Me</h1>
        <Wallet />
        <Creations />
        <Link href="/blocks" className="rw-label !text-[inherit] self-start underline">
          browse the building blocks
        </Link>
      </div>
    </Shell>
  );
}
