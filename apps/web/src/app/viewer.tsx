'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { useFonts } from './fonts';
import { Player } from './player';
import { decode, encode, run, save, type Data, type Recipe } from './recipe';
import { pill, solid } from './share';
import { Shell, WalletBox } from './shell';
import { sound } from './sound';

function useRun(recipe: Recipe): {
  wallet: string;
  data: Data | null;
  busy: boolean;
  error: string;
  open: (address: string) => void;
} {
  const [wallet, setWallet] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const open = (address: string): void => {
    setBusy(true);
    setError('');
    run(recipe, address)
      .then((next) => {
        setData(next);
        setWallet(address);
      })
      .catch(() => setError('Could not run the recipe. Check the address.'))
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    run(recipe, '')
      .then(setData)
      .catch(() => setError('Could not run the recipe.'))
      .finally(() => setBusy(false));
  }, [recipe]);
  return { wallet, data, busy, error, open };
}

function Actions({ recipe, code }: { recipe: Recipe; code: string }): ReactNode {
  const [note, setNote] = useState('');
  const flash = (text: string): void => {
    sound.pop();
    setNote(text);
    setTimeout(() => setNote(''), 2000);
  };
  const copy = (): void => {
    void navigator.clipboard.writeText(`${location.origin}/r/${code}`).then(() => {
      sound.chime();
      flash('link copied');
    });
  };
  const keep = (): void => {
    save(recipe);
    flash('saved to my creations');
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={`/studio?from=${code}`} className={pill}>
        remix
      </Link>
      <button type="button" onClick={copy} className={solid}>
        share link
      </button>
      <button type="button" onClick={keep} className={`${pill} opacity-60`}>
        save
      </button>
      <output className="rw-label !text-rw-up">{note}</output>
    </div>
  );
}

function Row({ name, value }: { name: string; value: string }): ReactNode {
  return (
    <p className="flex items-baseline gap-3 font-mono text-sm">
      <span className="rw-label !text-[inherit] opacity-70">{name}</span>
      <span className="flex-1 border-b-2 border-dotted border-current/30" />
      <span className="tabular-nums">{value}</span>
    </p>
  );
}

function pct(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
}

function rows(data: Data | null): [string, string][] {
  const out: [string, string][] = [];
  if (data?.week) {
    out.push(['SOL weekly', pct(data.week.sol)], ['wallet weekly', pct(data.week.me)]);
    out.push(
      ['trades', `${data.week.trades}${data.week.more ? '+' : ''}`],
      ['type', data.week.word],
    );
  }
  for (const cohort of data?.survival?.cohorts ?? []) {
    if (cohort.total > 0) {
      out.push([`${cohort.days}d launches`, `${cohort.alive}/${cohort.total}`]);
    }
  }
  return out;
}

function Sheet({ data }: { data: Data | null }): ReactNode {
  const list = rows(data);
  return (
    <section className="rounded-[22px] bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur-xl sm:p-8">
      <h2 className="rw-label mb-5 !text-[inherit] opacity-70">the numbers</h2>
      <div className="flex max-w-xl flex-col gap-3">
        {list.length > 0 ? (
          list.map(([name, value]) => <Row key={name} name={name} value={value} />)
        ) : (
          <p className="font-mono text-sm opacity-70">no data yet</p>
        )}
      </div>
    </section>
  );
}

function Stage({
  recipe,
  data,
  wallet,
}: {
  recipe: Recipe;
  data: Data | null;
  wallet: string;
}): ReactNode {
  const fonts = useFonts();
  const source = { recipe, data, view: 'me' as const, wallet };
  return (
    <div
      className={`skin-${recipe.skin} relative mx-auto h-[72dvh] max-h-[760px] w-full max-w-[420px] overflow-hidden rounded-[22px] ring-1 ring-white/10`}
    >
      <Player source={source} fonts={fonts} seen scene />
    </div>
  );
}

function Opened({ recipe }: { recipe: Recipe }): ReactNode {
  const code = encode(recipe);
  const { wallet, data, busy, error, open } = useRun(recipe);
  return (
    <Shell skin={recipe.skin}>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Stage recipe={recipe} data={data} wallet={wallet} />
        <section className="flex flex-col gap-6">
          <h1 className="text-[44px] font-black leading-[0.95] tracking-tighter sm:text-[64px]">
            {recipe.title}
          </h1>
          <p className="rw-quiet max-w-md">
            Paste your wallet and this post refills with your own data.
          </p>
          <WalletBox onOpen={open} busy={busy} label="show mine" glass />
          <p role="alert" className="min-h-5 text-sm text-rw-down">
            {error}
          </p>
          <Actions recipe={recipe} code={code} />
          <Sheet data={data} />
        </section>
      </div>
    </Shell>
  );
}

function Missing(): ReactNode {
  return (
    <Shell>
      <div className="py-24 text-center">
        <p className="text-[64px] font-black leading-none">Could not open.</p>
        <p className="mt-4 text-rw-muted">The link may be incomplete or broken.</p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-[4px] border-2 border-rw-ink px-6 py-3 font-extrabold"
        >
          explore
        </Link>
      </div>
    </Shell>
  );
}

export function Viewer({ code }: { code: string }): ReactNode {
  const recipe = useMemo(() => decode(code), [code]);
  return recipe ? <Opened recipe={recipe} /> : <Missing />;
}
