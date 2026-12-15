'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import type { Fonts } from './paint';
import { Player } from './player';
import { codeOf, encode, run, type Data, type Entry, type Recipe } from './recipe';
import { pill, Share, solid, Tap } from './share';
import { bump, useNear, useRemixes } from './signals';
import { sound } from './sound';

const cache = new Map<string, Promise<Data>>();

export const frame = 'h-dvh snap-start snap-always sm:px-4 sm:pb-24 sm:pt-16';
export const card =
  'mx-auto h-full w-full overflow-hidden ring-1 ring-white/10 sm:max-w-[480px] sm:rounded-[22px]';

function load(recipe: Recipe, wallet: string): Promise<Data> {
  const key = `${encode(recipe)}${wallet}`;
  const hit = cache.get(key);
  if (hit) {
    return hit;
  }
  const wants = (type: string): boolean => recipe.blocks.some((block) => block.type === type);
  const next = run(recipe, wallet)
    .then((data) => {
      if (wants('week') && !data.week) {
        throw new Error('no wallet data');
      }
      if (wants('survival') && !data.survival) {
        cache.delete(key);
      }
      return data;
    })
    .catch((failure: unknown) => {
      cache.delete(key);
      throw failure;
    });
  cache.set(key, next);
  return next;
}

function useOwn(recipe: Recipe, wallet: string, active: boolean): Data | null {
  const key = `${encode(recipe)}${wallet}`;
  const [loaded, setLoaded] = useState<{ key: string; data: Data } | null>(null);
  useEffect(() => {
    if (!wallet || !active) {
      return undefined;
    }
    let stale = false;
    load(recipe, wallet)
      .then((data) => {
        if (!stale) {
          setLoaded({ key, data });
        }
      })
      .catch(() => undefined);
    return (): void => {
      stale = true;
    };
  }, [recipe, wallet, active, key]);
  return loaded?.key === key ? loaded.data : null;
}

function useSeen(): [RefObject<HTMLElement | null>, boolean] {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }
    const watch = new IntersectionObserver(
      ([hit]) => setSeen((hit?.intersectionRatio ?? 0) > 0.6),
      {
        threshold: [0, 0.6, 1],
      },
    );
    watch.observe(node);
    return (): void => watch.disconnect();
  }, []);
  return [ref, seen];
}

function Rail({ entry }: { entry: Entry }): ReactNode {
  const code = codeOf(entry.recipe);
  const count = useRemixes(code);
  return (
    <div className="flex justify-center gap-2">
      <Tap>
        <Link
          href={`/studio?from=${encode(entry.recipe)}`}
          onClick={() => {
            bump(code);
            sound.pop();
          }}
          className={pill}
        >
          {entry.by === 'me' ? 'edit' : `remix · ${count}`}
        </Link>
      </Tap>
      <Share recipe={entry.recipe} className={solid} />
      <Tap>
        <Link href={`/r/${encode(entry.recipe)}`} onClick={() => sound.pop()} className={pill}>
          open
        </Link>
      </Tap>
    </div>
  );
}

function Caption({ entry, mine }: { entry: Entry; mine: boolean }): ReactNode {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/80 to-transparent"
      />
      <div className="absolute inset-x-6 bottom-24 flex flex-col items-center gap-2 text-center sm:bottom-5">
        <p className="rw-label !text-[inherit] opacity-80">
          @{entry.by} · {codeOf(entry.recipe)} · {mine ? 'your wallet' : 'sample wallet'}
        </p>
        <Rail entry={entry} />
      </div>
    </>
  );
}

function useScale(
  target: RefObject<HTMLElement | null>,
  container: RefObject<HTMLElement | null>,
): MotionValue<number> {
  const { scrollYProgress } = useScroll({
    target,
    container,
    offset: ['start end', 'end start'],
  });
  return useTransform(scrollYProgress, [0, 0.5, 1], [0.9, 1, 0.9]);
}

function sourceOf(
  entry: Entry,
  shown: { data: Data | null; wallet: string },
): {
  recipe: Entry['recipe'];
  data: Data | null;
  view: Entry['view'];
  wallet: string;
} {
  return {
    recipe: entry.recipe,
    data: shown.data,
    view: entry.view,
    wallet: shown.wallet,
  };
}

export function Story({
  entry,
  sample,
  wallet,
  fonts,
  scroller,
}: {
  entry: Entry;
  sample: Data | null;
  wallet: string;
  fonts: Fonts | null;
  scroller: RefObject<HTMLElement | null>;
}): ReactNode {
  const [ref, near] = useNear('100% 0px');
  const [article, seen] = useSeen();
  const own = useOwn(entry.recipe, wallet, near);
  const scale = useScale(article, scroller);
  const source = sourceOf(entry, own ? { data: own, wallet } : { data: sample, wallet: '' });
  return (
    <div ref={ref} className={frame}>
      <motion.article
        ref={article}
        aria-label={entry.recipe.title}
        style={{ scale }}
        className={`skin-${entry.recipe.skin} ${card} relative`}
      >
        <Player
          source={source}
          fonts={fonts}
          seen={seen}
          scene={near}
          top="top-14 sm:top-0"
          caption
        >
          <Caption entry={entry} mine={own !== null} />
        </Player>
      </motion.article>
    </div>
  );
}
