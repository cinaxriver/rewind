'use client';

import { motion } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

import type { SkinId } from './recipe';
import { sound } from './sound';
import { modes, setMode, useDark, useMode, type Mode } from './theme';

const Backdrop = dynamic(() => import('./backdrop'), { ssr: false });

const tabs = [
  { href: '/', name: 'explore' },
  { href: '/studio', name: 'studio' },
] as const;

const modeNames: Record<Mode, string> = { system: 'system', light: 'light', dark: 'dark' };

function Atmosphere({ skin }: { skin: SkinId }): ReactNode {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute -left-[10vw] top-[8vh] size-[46vw] animate-[rw-drift_18s_ease-in-out_infinite] rounded-full bg-sk-b/15 blur-3xl" />
      <div className="absolute -right-[12vw] top-[40vh] size-[40vw] animate-[rw-drift_24s_ease-in-out_infinite_reverse] rounded-full bg-sk-a blur-3xl" />
      <div className="absolute inset-0 opacity-35 blur-[3px]">
        <Backdrop skin={skin} />
      </div>
      <div className="rw-grain absolute inset-0" />
    </div>
  );
}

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
          onPointerEnter={() => sound.tick()}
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

function Top(): ReactNode {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-rw-bg/80 px-5 py-3 backdrop-blur-md">
      <Link href="/" className="text-[14px] font-semibold tracking-tight">
        rewind
      </Link>
      <Link href="/blocks" className="rw-quiet rw-row absolute left-1/2 -translate-x-1/2">
        blocks
      </Link>
      <ThemeSwitch />
    </header>
  );
}

function Clock(): ReactNode {
  const [now, setNow] = useState('');
  useEffect(() => {
    const tick = (): void =>
      setNow(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    tick();
    const id = setInterval(tick, 30000);
    return (): void => clearInterval(id);
  }, []);
  return <span>{now}</span>;
}

function Dock(): ReactNode {
  const path = usePathname();
  const here = (href: string): boolean => (href === '/' ? path === '/' : path.startsWith(href));
  return (
    <nav className="fixed inset-x-0 bottom-5 z-50 flex justify-center">
      <div className="flex gap-1 rounded-[14px] bg-rw-band p-1.5 shadow-[0_10px_0_var(--rw-code)]">
        {tabs.map((tab) => (
          <motion.div
            key={tab.href}
            whileHover={{ y: -4 }}
            whileTap={{ y: 3, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 520, damping: 14 }}
            onPointerEnter={() => sound.tick()}
            className="relative"
          >
            {here(tab.href) ? (
              <motion.span
                layoutId="dock-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-[4px] bg-rw-ink"
              />
            ) : null}
            <Link
              href={tab.href}
              onClick={() => {
                sound.pop();
                sound.buzz(8);
              }}
              className={`relative block rounded-[4px] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] ${here(tab.href) ? 'text-rw-bg' : 'text-rw-muted'}`}
            >
              {tab.name}
            </Link>
          </motion.div>
        ))}
      </div>
    </nav>
  );
}

function Footer(): ReactNode {
  return (
    <p className="rw-quiet pb-6 text-center text-[12px]">
      © rewind · <Clock /> · data by{' '}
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

export function Shell({
  children,
  skin = 'candy',
  night = false,
  alive = false,
  className = '',
}: {
  children: ReactNode;
  skin?: SkinId;
  night?: boolean;
  alive?: boolean;
  className?: string;
}): ReactNode {
  const dark = useDark();
  return (
    <div className={`rw skin-${skin} min-h-dvh pb-32 ${className}`} data-night={night || dark}>
      <Top />
      {alive ? <Atmosphere skin={skin} /> : null}
      <motion.main
        className="relative z-10 mx-auto max-w-6xl px-6 pb-10 pt-20"
        initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ type: 'spring', stiffness: 90, damping: 16 }}
      >
        {children}
      </motion.main>
      <Dock />
      <Footer />
    </div>
  );
}

export function WalletBox({
  onOpen,
  busy,
  label,
}: {
  onOpen: (wallet: string) => void;
  busy: boolean;
  label: string;
}): ReactNode {
  const [wallet, setWallet] = useState('');
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    onOpen(wallet.trim());
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <input
        value={wallet}
        onChange={(event) => setWallet(event.target.value)}
        placeholder="solana wallet address (optional)"
        aria-label="solana wallet address"
        spellCheck={false}
        className="min-w-0 flex-1 rounded-[4px] border-2 border-rw-line bg-transparent px-4 py-3 font-mono text-sm outline-none placeholder:text-rw-muted focus:border-rw-ink"
      />
      <motion.button
        type="submit"
        disabled={busy}
        whileTap={{ y: 3 }}
        className="rounded-[4px] bg-rw-ink px-6 py-3 text-sm font-extrabold text-rw-bg shadow-[0_5px_0_var(--rw-code)] disabled:opacity-40"
      >
        {busy ? 'preparing…' : label}
      </motion.button>
    </form>
  );
}
