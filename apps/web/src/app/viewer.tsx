'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { Notebook } from './notebook';
import { sheets } from './pages';
import { codeOf, decode, encode, run, save, skins, type Data, type Recipe } from './recipe';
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
    flash('saved to my notebooks');
  };
  const button =
    'rounded-[4px] border-2 border-rw-ink px-5 py-2.5 text-sm font-extrabold transition-transform active:translate-y-0.5';
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={`/studio?from=${code}`} className={`${button} bg-transparent`}>
        Remix
      </Link>
      <button type="button" onClick={copy} className={`${button} bg-rw-ink text-rw-bg`}>
        share link
      </button>
      <button type="button" onClick={keep} className={`${button} border-rw-line text-rw-muted`}>
        save
      </button>
      <span className="rw-label !text-rw-up">{note}</span>
    </div>
  );
}

function Row({ name, value }: { name: string; value: string }): ReactNode {
  return (
    <p className="flex items-baseline gap-3 font-mono text-sm">
      <span className="rw-label !text-rw-ink">{name}</span>
      <span className="flex-1 border-b-2 border-dotted border-rw-line" />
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
    <section className="mt-10 rounded-[14px] bg-rw-band p-8 [background-image:radial-gradient(var(--rw-code)_1px,transparent_1px)] [background-size:14px_14px]">
      <h2 className="rw-label mb-5 !text-rw-ink">data page</h2>
      <div className="flex max-w-xl flex-col gap-3">
        {list.length > 0 ? (
          list.map(([name, value]) => <Row key={name} name={name} value={value} />)
        ) : (
          <p className="font-mono text-sm text-rw-muted">no data yet</p>
        )}
      </div>
    </section>
  );
}

function NightSwitch({ night, toggle }: { night: boolean; toggle: () => void }): ReactNode {
  return (
    <motion.button
      type="button"
      onClick={() => {
        sound.thud();
        toggle();
      }}
      whileTap={{ y: 3 }}
      className="rw-label self-start rounded-[4px] border-2 border-rw-line px-3 py-2 !text-rw-ink"
    >
      {night ? 'day' : 'night'}
    </motion.button>
  );
}

function Shelf({
  recipe,
  code,
  night,
  data,
  wallet,
}: {
  recipe: Recipe;
  code: string;
  night: boolean;
  data: Data | null;
  wallet: string;
}): ReactNode {
  const pages = useMemo(() => (data ? sheets(recipe, data, wallet) : []), [recipe, data, wallet]);
  return (
    <section className="rw-desk mt-10 rounded-[22px] px-6 py-10">
      {data ? (
        <Notebook
          key={`${code}${wallet}`}
          sheets={pages}
          title={recipe.title}
          skin={recipe.skin}
          night={night}
        />
      ) : (
        <p className="rw-label text-center">preparing the notebook…</p>
      )}
    </section>
  );
}

function Hero({
  recipe,
  code,
  night,
  toggle,
}: {
  recipe: Recipe;
  code: string;
  night: boolean;
  toggle: () => void;
}): ReactNode {
  const { wallet, data, busy, error, open } = useRun(recipe);
  return (
    <>
      <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <section className="flex flex-col gap-4 pr-24">
          <h1 className="text-[64px] font-black leading-[0.95] tracking-tighter">{recipe.title}</h1>
          <p className="max-w-md leading-7 text-rw-muted">
            Paste your wallet and this recipe refills with your own data.
          </p>
          <NightSwitch night={night} toggle={toggle} />
        </section>
        <section className="flex flex-col gap-3">
          <WalletBox onOpen={open} busy={busy} label="show mine" />
          <p className="min-h-5 text-sm text-rw-down">{error}</p>
          <Actions recipe={recipe} code={code} />
        </section>
      </div>
      <Shelf recipe={recipe} code={code} night={night} data={data} wallet={wallet} />
      <Sheet data={data} />
    </>
  );
}

function Opened({ recipe }: { recipe: Recipe }): ReactNode {
  const [night, setNight] = useState(false);
  const code = encode(recipe);
  return (
    <Shell skin={recipe.skin} night={night}>
      <div className="flex gap-6">
        <p className="rw-label hidden pt-6 [writing-mode:vertical-rl] sm:block">
          {codeOf(recipe)} · notebook · {skins[recipe.skin].name}
        </p>
        <div className="relative flex-1 rounded-[14px] border-2 border-rw-line bg-rw-bg px-8 py-12">
          <Hero recipe={recipe} code={code} night={night} toggle={() => setNight(!night)} />
        </div>
      </div>
    </Shell>
  );
}

function Missing(): ReactNode {
  return (
    <Shell>
      <div className="py-24 text-center">
        <p className="text-[64px] font-black leading-none">Could not open.</p>
        <p className="mt-4 text-rw-muted">Link eksik ya da bozuk olabilir.</p>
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
