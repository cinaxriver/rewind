'use client';

import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from 'react';

import { Rise, Ticker } from './bits';
import { Card, Skeleton } from './card';
import { Notebook } from './notebook';
import { sheets } from './pages';
import {
  demo,
  demoWallet,
  featured,
  gallery,
  parseSaved,
  savedKey,
  type Data,
  type Entry,
  type Tag,
} from './recipe';
import { Shell } from './shell';
import { sound } from './sound';
import { ticker } from './stats';
import { Trending } from './trending';

const filters: ('all' | Tag)[] = ['all', 'wallet', 'launches', 'memecoin', 'weekly', 'trending'];
const prompts = ['my trades this week', 'how many launches are alive', 'my wallet versus SOL'];
const steps = [
  ['01', 'Ask', 'Type what you want to see in one sentence.'],
  ['02', 'Get a notebook', 'We pick the pages and fill them with real Solana data.'],
  ['03', 'Share it', 'Send the link. Anyone can open it with their own wallet.'],
] as const;

function useDemo(): { data: Data | null; at: number | null } {
  const [state, setState] = useState<{ data: Data | null; at: number | null }>({
    data: null,
    at: null,
  });
  useEffect(() => {
    demo()
      .then((data) => setState({ data, at: Date.now() }))
      .catch(() => setState({ data: {}, at: Date.now() }));
  }, []);
  return state;
}

function Ask(): ReactNode {
  const router = useRouter();
  const [text, setText] = useState('');
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    sound.pop();
    router.push(text.trim() ? `/studio?ask=${encodeURIComponent(text.trim())}` : '/studio');
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
      <input
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, 500))}
        aria-label="what do you want to see"
        placeholder="e.g. turn my trades this week into a notebook"
        className="min-w-0 flex-1 rounded-[14px] border-2 border-rw-ink bg-rw-bg/80 px-5 py-4 text-base outline-none placeholder:text-rw-muted"
      />
      <motion.button
        type="submit"
        whileHover={{ y: -3 }}
        whileTap={{ y: 4 }}
        className="rounded-[14px] bg-rw-ink px-7 py-4 text-sm font-extrabold text-rw-bg shadow-[0_6px_0_var(--rw-code)]"
      >
        Build it
      </motion.button>
    </form>
  );
}

function Showcase({ data }: { data: Data | null }): ReactNode {
  const entry = featured[0];
  const pages = useMemo(
    () => (data && entry ? sheets(entry.recipe, data, demoWallet) : []),
    [data, entry],
  );
  if (!entry || !data) {
    return <div className="rw-shimmer aspect-[6.5/4.5] w-full rounded-[14px] bg-rw-band" />;
  }
  return <Notebook sheets={pages} title={entry.recipe.title} skin={entry.recipe.skin} />;
}

function Examples(): ReactNode {
  const router = useRouter();
  return (
    <div className="rw-fade flex flex-wrap items-center gap-2">
      <span className="rw-quiet">Try:</span>
      {prompts.map((prompt) => (
        <motion.button
          key={prompt}
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ y: 2, scale: 0.97 }}
          onClick={() => {
            sound.pop();
            router.push(`/studio?ask=${encodeURIComponent(prompt)}`);
          }}
          className="rounded-full border border-rw-line px-3 py-1 text-[13px] text-rw-muted transition-colors hover:border-rw-ink hover:text-rw-ink"
        >
          {prompt}
        </motion.button>
      ))}
    </div>
  );
}

function Hero({ data }: { data: Data | null }): ReactNode {
  return (
    <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col gap-6">
        <Rise>
          <h1 className="text-[44px] font-black leading-[0.98] tracking-tight sm:text-[64px]">
            Turn onchain data into a story.
          </h1>
        </Rise>
        <Rise delay={0.08}>
          <p className="max-w-md leading-7 text-rw-muted">
            Say what you want to see and get a notebook filled with real Solana data. Open it with
            your own wallet, remix it, share the link.
          </p>
        </Rise>
        <Rise delay={0.16}>
          <Ask />
          <div className="mt-4">
            <Examples />
          </div>
        </Rise>
      </div>
      <Rise delay={0.2}>
        <Showcase data={data} />
      </Rise>
    </section>
  );
}

function Steps(): ReactNode {
  return (
    <section className="grid gap-6 sm:grid-cols-3">
      {steps.map(([no, name, text]) => (
        <div key={no} className="flex gap-3">
          <span className="rw-label pt-1">{no}</span>
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">{name}</h2>
            <p className="rw-quiet">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function Heading({ title, text }: { title: string; text: string }): ReactNode {
  return (
    <div className="-mb-4 flex flex-col gap-1">
      <h2 className="text-[28px] font-black tracking-tight">{title}</h2>
      <p className="rw-quiet">{text}</p>
    </div>
  );
}

function Community({ items }: { items: string[] }): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <section className="flex flex-col gap-8">
      <Heading title="Community" text="What other people ask for and build." />
      <button
        type="button"
        onClick={() => {
          sound.pop();
          setOpen((value) => !value);
        }}
        className="rw-label self-start rounded-[4px] border-2 border-rw-line px-3 py-2 hover:border-rw-ink"
      >
        {open ? 'hide trends' : 'show trends'}
      </button>
      {open ? (
        <div className="flex flex-col gap-10">
          {items.length > 0 ? <Ticker items={items} /> : null}
          <Trending />
        </div>
      ) : null}
    </section>
  );
}

function Featured({ data }: { data: Data | null }): ReactNode {
  return (
    <section className="grid items-start gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {featured.map((entry, k) =>
        data ? (
          <Card key={entry.recipe.title} entry={entry} data={data} size="small" index={k} />
        ) : (
          <Skeleton key={entry.recipe.title} size="small" />
        ),
      )}
    </section>
  );
}

function Chips({ value, set }: { value: string; set: (next: 'all' | Tag) => void }): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((name) => (
        <motion.button
          key={name}
          type="button"
          whileTap={{ y: 3, scale: 0.95 }}
          onClick={() => {
            sound.pop();
            sound.buzz(8);
            set(name);
          }}
          className={`rounded-[4px] px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] ${value === name ? 'bg-rw-ink text-rw-bg' : 'border-2 border-rw-line text-rw-muted'}`}
        >
          {name}
        </motion.button>
      ))}
    </div>
  );
}

function Gallery({ data, list }: { data: Data | null; list: Entry[] }): ReactNode {
  const [filter, setFilter] = useState<'all' | Tag>('all');
  const shown = list.filter((entry) => filter === 'all' || entry.tags.includes(filter));
  return (
    <section className="flex flex-col gap-8">
      <Chips value={filter} set={setFilter} />
      <div key={filter} className="grid items-start gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((entry, k) => {
          return data ? (
            <Card key={entry.recipe.title} entry={entry} data={data} size="small" index={k} />
          ) : (
            <Skeleton key={entry.recipe.title} size="small" />
          );
        })}
      </div>
    </section>
  );
}

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

export function Explore(): ReactNode {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(savedKey) ?? '[]',
    () => '[]',
  );
  const mine = useMemo<Entry[]>(
    () => parseSaved(raw).map((recipe) => ({ by: 'me', view: 'me', tags: ['wallet'], recipe })),
    [raw],
  );
  const { data } = useDemo();
  const items = useMemo(() => (data ? ticker(data) : []), [data]);
  return (
    <Shell alive>
      <div className="flex flex-col gap-16">
        <Hero data={data} />
        <Steps />
        <Heading title="Start from a recipe" text="Open one with your own wallet, or remix it." />
        <Featured data={data} />
        <Gallery data={data} list={[...mine, ...gallery]} />
        <Community items={items} />
      </div>
    </Shell>
  );
}
