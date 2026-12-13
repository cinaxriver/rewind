'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { Rise } from './bits';
import { insight, summary, type Insight, type Summary } from './community';
import { blocksOf, encode, skinIds, type Recipe } from './recipe';
import { sound } from './sound';

function useLoaded<T>(load: () => Promise<T>): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    load()
      .then(setValue)
      .catch(() => setValue(null));
  }, [load]);
  return value;
}

function Badge({ data }: { data: Summary | null }): ReactNode {
  if (!data) {
    return <span className="rw-label">loading</span>;
  }
  return (
    <span
      className={`rw-label rounded-[4px] px-2 py-1 ${data.sample ? 'bg-rw-band !text-rw-ink' : 'bg-rw-up/15 !text-rw-ink'}`}
    >
      {data.sample ? 'sample data · not enough requests yet' : `${data.total} real requests`}
    </span>
  );
}

function Headline({ item }: { item: Insight | null }): ReactNode {
  if (!item) {
    return <div className="rw-shimmer h-40 rounded-[14px] bg-rw-band" />;
  }
  return (
    <div className="flex flex-col gap-5 rounded-[14px] bg-rw-ink p-6 text-rw-bg sm:p-8">
      <p className="rw-label !text-rw-bg/60">community notebook · shared insight</p>
      <p className="text-2xl font-black leading-tight tracking-tight sm:text-4xl">
        {item.headline}
      </p>
      <div className="flex flex-wrap gap-2">
        {item.themes.map((theme) => (
          <span
            key={theme.name}
            className="rounded-[4px] bg-rw-bg/10 px-3 py-1.5 text-xs font-bold"
          >
            {theme.name} · {theme.note}
          </span>
        ))}
      </div>
      <p className="text-sm leading-6 text-rw-bg/70">
        {item.llm ? 'Tip' : 'Note'}: {item.tip}
      </p>
    </div>
  );
}

function Questions({ data }: { data: Summary }): ReactNode {
  const top = Math.max(...data.questions.map((question) => question.count), 1);
  return (
    <div className="flex flex-col gap-2">
      <h3 className="rw-label mb-1">trend sorular</h3>
      {data.questions.map((question, k) => (
        <motion.div key={question.text} whileHover={{ x: 6 }} whileTap={{ scale: 0.98 }}>
          <Link
            href={`/studio?ask=${encodeURIComponent(question.text)}`}
            onClick={() => sound.pop()}
            className="relative flex items-center justify-between gap-4 overflow-hidden rounded-[10px] bg-rw-band px-4 py-3 text-sm font-bold"
          >
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: question.count / top }}
              transition={{ type: 'spring', stiffness: 90, damping: 16, delay: k * 0.06 }}
              className="absolute inset-y-0 left-0 w-full origin-left bg-sk-b/15"
            />
            <span className="relative">{question.text}</span>
            <span className="font-num relative text-xl">{question.count}</span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

function Bars({ data }: { data: Summary }): ReactNode {
  const top = Math.max(...data.data.map((item) => item.count), 1);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="rw-label">most used data</h3>
      {data.data.map((item, k) => (
        <div key={item.text} className="flex flex-col gap-1">
          <p className="flex justify-between text-xs font-bold">
            <span>{item.text}</span>
            <span className="font-num text-base">{item.count}</span>
          </p>
          <div className="h-2.5 rounded-full bg-rw-band">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.count / top) * 100}%` }}
              transition={{ type: 'spring', stiffness: 80, damping: 16, delay: k * 0.07 }}
              className="h-full rounded-full bg-rw-ink"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function recipeOf(item: Summary['recipes'][number]): Recipe | null {
  const skin = skinIds.find((id) => id === item.skin);
  return skin
    ? { title: item.title, container: 'notebook', skin, blocks: blocksOf(item.blocks) }
    : null;
}

function Recipes({ data }: { data: Summary }): ReactNode {
  const list = useMemo(
    () => data.recipes.map((item) => ({ item, recipe: recipeOf(item) })),
    [data.recipes],
  );
  return (
    <div className="flex flex-col gap-3">
      <h3 className="rw-label">trending recipes</h3>
      {list.map(({ item, recipe }) =>
        recipe ? (
          <motion.div key={`${item.title}${item.skin}`} whileHover={{ y: -3 }}>
            <Link
              href={`/studio?from=${encode(recipe)}`}
              onClick={() => sound.pop()}
              className={`skin-${recipe.skin} flex items-center justify-between rounded-[10px] bg-sk-a px-4 py-3 shadow-[0_4px_0_var(--sk-b)]`}
            >
              <span className="text-sm font-black text-sk-b">{item.title}</span>
              <span className="font-num text-xl text-sk-b">{item.count}×</span>
            </Link>
          </motion.div>
        ) : null,
      )}
    </div>
  );
}

export function Trending(): ReactNode {
  const data = useLoaded(summary);
  const item = useLoaded(insight);
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="rw-label">trending now · community notebook</h2>
        <Badge data={data} />
      </div>
      <Rise>
        <Headline item={item} />
      </Rise>
      {data ? (
        <Rise delay={0.1} className="grid gap-8 lg:grid-cols-3">
          <Questions data={data} />
          <Bars data={data} />
          <Recipes data={data} />
        </Rise>
      ) : (
        <div className="rw-shimmer h-64 rounded-[14px] bg-rw-band" />
      )}
      <p className="text-xs leading-5 text-rw-muted">
        Requests, chosen data and generated pages are added to the community notebook anonymously.
      </p>
    </section>
  );
}
