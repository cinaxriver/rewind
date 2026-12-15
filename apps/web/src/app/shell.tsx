'use client';

import { MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';

import { skinPalette } from './paint';
import type { SkinId } from './recipe';
import { sound } from './sound';
import { Atmosphere } from './stage';
import { modes, setMode, useDark, useMode, type Mode } from './theme';

const tabs = [
  { href: '/', name: 'feed' },
  { href: '/studio', name: 'create' },
  { href: '/me', name: 'me' },
] as const;

const modeNames: Record<Mode, string> = { system: 'system', light: 'light', dark: 'dark' };

const icons: Record<Mode, string> = {
  system: 'M3 5h18v11H3zM9 20h6M12 16v4',
  light:
    'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  dark: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
};

function ThemeSwitch(): ReactNode {
  const mode = useMode();
  return (
    <div className="flex gap-0.5 rounded-full bg-rw-band p-0.5">
      {modes.map((item) => (
        <button
          key={item}
          type="button"
          aria-label={modeNames[item]}
          aria-pressed={mode === item}
          onClick={() => {
            sound.pop();
            setMode(item);
          }}
          className="relative grid size-7 place-items-center rounded-full"
        >
          {mode === item ? (
            <motion.span
              layoutId="theme-pill"
              transition={{ type: 'spring', stiffness: 500, damping: 34 }}
              className="rw-lift absolute inset-0 rounded-full bg-rw-bg"
            />
          ) : null}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`relative size-3.5 ${mode === item ? 'text-rw-ink' : 'text-rw-muted'}`}
          >
            <path d={icons[item]} />
          </svg>
        </button>
      ))}
    </div>
  );
}

function topTint(bare: boolean, dark: boolean): string {
  if (bare) {
    return 'text-white';
  }
  return dark ? 'bg-black/40 text-white backdrop-blur-md' : 'bg-rw-bg/80 backdrop-blur-md';
}

function Top({ bare }: { bare: boolean }): ReactNode {
  const dark = useDark();
  const tint = topTint(bare, dark);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-3 ${tint}`}
    >
      <Link href="/" className="text-[14px] font-semibold tracking-tight">
        rewind
      </Link>
      <ThemeSwitch />
    </header>
  );
}

const dockGlass = 'flex gap-1 rounded-full bg-black/60 p-1.5 ring-1 ring-white/15 backdrop-blur-xl';

function tabTone(on: boolean): string {
  return on ? 'text-black' : 'text-white/60';
}

function Dock(): ReactNode {
  const path = usePathname();
  const here = (href: string): boolean => (href === '/' ? path === '/' : path.startsWith(href));
  return (
    <nav aria-label="main" className="fixed inset-x-0 bottom-5 z-50 flex justify-center">
      <div className={dockGlass}>
        {tabs.map((tab) => (
          <motion.div
            key={tab.href}
            whileHover={{ y: -4 }}
            whileTap={{ y: 3, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 520, damping: 14 }}
            className="relative"
          >
            {here(tab.href) ? (
              <motion.span
                layoutId="dock-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-white"
              />
            ) : null}
            <Link
              href={tab.href}
              aria-current={here(tab.href) ? 'page' : undefined}
              onClick={() => {
                sound.pop();
                sound.buzz(8);
              }}
              className={`relative block px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] rounded-full ${tabTone(here(tab.href))}`}
            >
              {tab.name}
            </Link>
          </motion.div>
        ))}
      </div>
    </nav>
  );
}

function Footer({ bare }: { bare: boolean }): ReactNode {
  return (
    <p
      className={
        bare
          ? 'fixed inset-x-0 bottom-1 z-30 text-center text-[10px] text-white/40'
          : 'rw-quiet pb-6 text-center text-[12px]'
      }
    >
      © rewind · data by{' '}
      <a
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        Coingecko API
      </a>
    </p>
  );
}

function Body({ bare, children }: { bare: boolean; children: ReactNode }): ReactNode {
  return bare ? (
    <main id="main">{children}</main>
  ) : (
    <motion.main
      id="main"
      className="relative z-10 mx-auto max-w-6xl px-6 pb-10 pt-20"
      initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ type: 'spring', stiffness: 90, damping: 16 }}
    >
      {children}
    </motion.main>
  );
}

export function Shell({
  children,
  skin = 'candy',
  night = false,
  bare = false,
  className = '',
}: {
  children: ReactNode;
  skin?: SkinId;
  night?: boolean;
  bare?: boolean;
  className?: string;
}): ReactNode {
  const dark = useDark();
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`rw skin-${skin} relative isolate min-h-dvh ${bare ? '!bg-[#09090b]' : 'pb-32'} ${className}`}
        data-night={night || dark}
      >
        <a
          href="#main"
          className="fixed left-3 top-3 z-[70] -translate-y-20 rounded-[4px] bg-rw-ink px-4 py-2 text-sm font-bold text-rw-bg focus:translate-y-0"
        >
          skip to content
        </a>
        {dark && !bare ? <Atmosphere accent={skinPalette(skin, true).b} seed={skin} /> : null}
        <Top bare={bare} />
        <Body bare={bare}>{children}</Body>
        <Dock />
        <Footer bare={bare} />
      </div>
    </MotionConfig>
  );
}

const fieldSolid = 'rounded-[4px] border-2 border-current/40 focus:border-current';
const fieldGlass =
  'rounded-full bg-white/10 text-center ring-1 ring-white/20 backdrop-blur-md focus:ring-2 focus:ring-current';
const goSolid = 'rounded-[4px] bg-rw-ink text-rw-bg shadow-[0_5px_0_var(--rw-code)]';
const goGlass = 'rounded-full bg-[#d9d4ff] text-black [text-shadow:none]';

function useAddress(onOpen: (wallet: string) => void): {
  wallet: string;
  bad: boolean;
  submit: (event: FormEvent) => void;
  change: (value: string) => void;
} {
  const [wallet, setWallet] = useState('');
  const [bad, setBad] = useState(false);
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const clean = wallet.trim();
    const valid = clean === '' || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean);
    setBad(!valid);
    if (valid) {
      onOpen(clean);
    }
  };
  const change = (value: string): void => {
    setWallet(value);
    setBad(false);
  };
  return { wallet, bad, submit, change };
}

export function WalletBox({
  onOpen,
  busy,
  label,
  glass = false,
}: {
  onOpen: (wallet: string) => void;
  busy: boolean;
  label: string;
  glass?: boolean;
}): ReactNode {
  const { wallet, bad, submit, change } = useAddress(onOpen);
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <input
        value={wallet}
        onChange={(event) => change(event.target.value)}
        aria-invalid={bad}
        placeholder="solana wallet address"
        aria-label="solana wallet address"
        spellCheck={false}
        className={`min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-sm placeholder:text-current/60 ${glass ? fieldGlass : fieldSolid}`}
      />
      <motion.button
        type="submit"
        disabled={busy}
        whileTap={{ y: 3 }}
        className={`px-6 py-3 text-sm font-extrabold disabled:opacity-40 ${glass ? goGlass : goSolid}`}
      >
        {busy ? 'preparing…' : label}
      </motion.button>
      {bad ? (
        <p role="alert" className="text-sm font-semibold sm:basis-full">
          That is not a Solana address (32 to 44 characters).
        </p>
      ) : null}
    </form>
  );
}
