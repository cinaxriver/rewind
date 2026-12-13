'use client';

import { MeshGradient } from '@paper-design/shaders-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Intro, range, short, slides, type Slide } from './cards';
import { ease, look, sceneTime, timing, type Look } from './look';
import { Backdrop, Orb } from './motion';
import { price, week, type Week } from './week';

function Clock(): ReactNode {
  const [now, setNow] = useState('');
  const [sol, setSol] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toLocaleTimeString('en-US')), 1000);
    return (): void => clearInterval(timer);
  }, []);
  useEffect(() => {
    price()
      .then(setSol)
      .catch(() => setSol(null));
  }, []);
  return (
    <p className="text-sm tabular-nums text-muted">
      {now || '—'} · SOL{' '}
      <span className="text-paper">
        {sol ? `$${sol.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—'}
      </span>
    </p>
  );
}

function Form({ onOpen, busy }: { onOpen: (wallet: string) => void; busy: boolean }): ReactNode {
  const [wallet, setWallet] = useState('');
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (wallet.trim()) {
      onOpen(wallet.trim());
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <input
        value={wallet}
        onChange={(event) => setWallet(event.target.value)}
        placeholder="solana wallet address"
        aria-label="solana wallet address"
        spellCheck={false}
        className="min-w-0 flex-1 rounded-full border border-line bg-white/5 px-5 py-3.5 outline-none backdrop-blur transition placeholder:text-muted focus:border-paper/60"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-paper px-6 py-3.5 font-semibold text-ink transition hover:scale-[1.03] disabled:opacity-40"
      >
        {busy ? 'preparing…' : 'open my rewind'}
      </button>
    </form>
  );
}

function Progress({
  count,
  index,
  onDone,
}: {
  count: number;
  index: number;
  onDone: () => void;
}): ReactNode {
  return (
    <div className="pointer-events-none absolute inset-x-[7cqmin] top-[4.5cqmin] z-20 flex gap-1">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
          <motion.div
            key={`${i}-${index}`}
            className="h-full bg-paper"
            initial={{ width: i < index ? '100%' : '0%' }}
            animate={{ width: i <= index ? '100%' : '0%' }}
            transition={{ duration: i === index ? sceneTime(index) : 0, ease: 'linear' }}
            onAnimationComplete={i === index ? onDone : undefined}
          />
        </div>
      ))}
    </div>
  );
}

function Slot({ item }: { item: Slide | undefined }): ReactNode {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={item?.id}
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.4, ease: ease.soft } }}
        exit={{ opacity: 0, transition: { duration: timing.exit, ease: ease.inOut } }}
      >
        {item?.view}
      </motion.div>
    </AnimatePresence>
  );
}

function Player({ data, wallet }: { data: Week; wallet: string }): ReactNode {
  const [index, setIndex] = useState(0);
  const items = slides(data, wallet);
  const next = (): void => setIndex((i) => Math.min(i + 1, items.length - 1));
  const back = (): void => setIndex((i) => Math.max(i - 1, 0));
  return (
    <>
      <Backdrop look={look(data, wallet)} step={index} />
      <Progress count={items.length} index={index} onDone={next} />
      <Slot item={items[index]} />
      <button
        type="button"
        aria-label="back"
        onClick={back}
        className="absolute inset-y-0 left-0 z-10 w-1/3"
      />
      <button
        type="button"
        aria-label="forward"
        onClick={next}
        className="absolute inset-y-0 right-0 z-10 w-2/3"
      />
    </>
  );
}

function Stage({ data, wallet }: { data: Week | null; wallet: string }): ReactNode {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (data && window.innerWidth < 1024) {
      stage.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [data]);
  return (
    <div
      ref={stage}
      className="@container-size relative mx-auto aspect-[9/16] w-full max-w-[420px] select-none overflow-hidden rounded-[2rem] border border-line bg-ink shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)] lg:aspect-video lg:max-w-none"
    >
      {data ? (
        <Player key={wallet} data={data} wallet={wallet} />
      ) : (
        <>
          <Backdrop look={look(null, '')} step={0} />
          <Intro />
        </>
      )}
    </div>
  );
}

function Glow({ colors }: { colors: string[] }): ReactNode {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 opacity-40 blur-3xl">
      <MeshGradient
        style={{ position: 'absolute', inset: 0 }}
        colors={['#0b0a10', ...colors, '#0b0a10']}
        distortion={0.8}
        swirl={0.4}
        speed={0.2}
      />
      <div className="absolute inset-0 bg-ink/50" />
    </div>
  );
}

function Pitch(): ReactNode {
  return (
    <>
      <h1 className="text-5xl font-black leading-[0.95] tracking-tighter lg:text-6xl">
        A wallet’s week, against the market.
      </h1>
      <p className="max-w-md leading-7 text-muted">
        <span className="italic text-paper">rewind</span> (n.) a weekly breakdown that puts your
        last seven days next to the Solana market, made for each wallet.
      </p>
    </>
  );
}

function Details({ wallet, onReset }: { wallet: string; onReset: () => void }): ReactNode {
  return (
    <div className="flex items-center justify-between gap-4 rounded-3xl border border-line bg-white/5 p-4 text-sm backdrop-blur">
      <div className="leading-6">
        <p>Wallet: {short(wallet)}</p>
        <p className="text-muted">Hafta: {range()}</p>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="rounded-full bg-paper px-4 py-2 font-semibold text-ink transition hover:scale-[1.03]"
      >
        start over
      </button>
    </div>
  );
}

function Page({ tone, children }: { tone: Look; children: ReactNode }): ReactNode {
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-7xl flex-col gap-10 px-5 py-6 md:px-10">
      <Glow colors={tone.colors} />
      <header className="flex items-center gap-3">
        <Orb colors={tone.colors} className="w-8" />
        <span className="font-bold">rewind</span>
        <span className="ml-auto">
          <Clock />
        </span>
      </header>
      {children}
      <footer className="text-xs text-muted">data by coingecko</footer>
    </div>
  );
}

export function Rewind(): ReactNode {
  const [data, setData] = useState<Week | null>(null);
  const [wallet, setWallet] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = async (address: string): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      setData(await week(address));
      setWallet(address);
    } catch {
      setError('Could not read the wallet. Check the address.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page tone={look(data, wallet)}>
      <main className="grid flex-1 items-center gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14">
        <section className="flex flex-col gap-6">
          <Pitch />
          {data ? (
            <Details wallet={wallet} onReset={() => setData(null)} />
          ) : (
            <Form onOpen={(address) => void open(address)} busy={busy} />
          )}
          <p className="h-5 text-sm text-down">{error}</p>
        </section>
        <Stage data={data} wallet={wallet} />
      </main>
    </Page>
  );
}
