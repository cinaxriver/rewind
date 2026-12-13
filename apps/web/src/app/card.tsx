'use client';

import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import { Count, Rise } from './bits';
import { codeOf, encode, type Data, type Entry } from './recipe';
import { sound } from './sound';
import { stats, type Stats, type Tone } from './stats';

const Chart3D = dynamic(() => import('./chart3d'), { ssr: false });
const color: Record<Tone, string> = { up: 'text-rw-up', down: 'text-rw-down', ink: 'text-rw-ink' };
const remixKey = 'rewind.remixes';

export type Size = 'big' | 'mid' | 'wide' | 'small';

const face: Record<Size, string> = {
  big: 'h-[360px] sm:h-[440px]',
  mid: 'h-[200px]',
  wide: 'h-[250px]',
  small: 'h-[240px]',
};
const zoom: Record<Size, number> = { big: 1.1, mid: 1, wide: 1, small: 1 };
const number: Record<Size, string> = {
  big: 'text-[110px] sm:text-[150px]',
  mid: 'text-[64px]',
  wide: 'text-[84px]',
  small: 'text-[72px]',
};

function parse(raw: string): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...parsed } : {};
  } catch {
    return {};
  }
}

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

function useRemixes(code: string): number {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(remixKey) ?? '{}',
    () => '{}',
  );
  return parse(raw)[code] ?? 0;
}

function bump(code: string): void {
  const all = parse(localStorage.getItem(remixKey) ?? '{}');
  localStorage.setItem(remixKey, JSON.stringify({ ...all, [code]: (all[code] ?? 0) + 1 }));
  window.dispatchEvent(new Event('storage'));
}

function Spark({ values, tone }: { values: number[]; tone: Tone }): ReactNode {
  if (values.length < 2) {
    return <div className="h-8" />;
  }
  const low = Math.min(...values, 0);
  const span = Math.max(...values, 0) - low || 1;
  const y = (value: number): number => 29 - ((value - low) / span) * 27;
  const line = values.map((value, k) => `${(k / (values.length - 1)) * 100},${y(value)}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={`h-8 w-full ${color[tone]}`}>
      <line
        x1="0"
        x2="100"
        y1={y(0)}
        y2={y(0)}
        stroke="currentColor"
        opacity="0.3"
        strokeDasharray="2 2"
        vectorEffect="non-scaling-stroke"
      />
      <polygon points={`0,${y(0)} ${line} 100,${y(0)}`} fill="currentColor" opacity="0.12" />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Rows({ rows }: { rows: [string, string][] }): ReactNode {
  return (
    <div className="flex gap-6">
      {rows.map(([name, value]) => (
        <p key={name} className="flex flex-col">
          <span className="font-num text-[22px] leading-none">{value}</span>
          <span className="rw-label">{name}</span>
        </p>
      ))}
    </div>
  );
}

function Tilt({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}): ReactNode {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [7, -7]), { stiffness: 200, damping: 18 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-9, 9]), { stiffness: 200, damping: 18 });
  const shadow = useMotionTemplate`${useTransform(x, (v) => v * -26)}px ${useTransform(y, (v) => 4 + v * -18)}px 6px -1px rgb(0 0 0 / 0.16), ${useTransform(x, (v) => v * -44)}px ${useTransform(y, (v) => 13 + v * -30)}px 20px -5px rgb(0 0 0 / 0.13), ${useTransform(x, (v) => v * -64)}px ${useTransform(y, (v) => 28 + v * -42)}px 41px -13px rgb(0 0 0 / 0.1)`;
  const sheen = useMotionTemplate`radial-gradient(circle at ${useTransform(x, (v) => (v + 0.5) * 100)}% ${useTransform(y, (v) => (v + 0.5) * 100)}%, rgb(255 255 255 / 0.55), transparent 55%)`;
  return (
    <motion.div
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900, boxShadow: shadow }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - box.left) / box.width - 0.5);
        y.set((event.clientY - box.top) / box.height - 0.5);
      }}
      onPointerEnter={() => sound.tick()}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className="group rounded-[14px]"
    >
      <Link href={href} className={className}>
        {children}
        <motion.span
          style={{ background: sheen }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity group-hover:opacity-60"
        />
      </Link>
    </motion.div>
  );
}

function useNear(): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }
    const watch = new IntersectionObserver(([hit]) => setNear(hit?.isIntersecting ?? false), {
      rootMargin: '200px 0px',
    });
    watch.observe(node);
    return (): void => watch.disconnect();
  }, []);
  return [ref, near];
}

function Face({
  entry,
  data,
  summary,
  size,
}: {
  entry: Entry;
  data: Data | null;
  summary: Stats | null;
  size: Size;
}): ReactNode {
  const [hover, setHover] = useState(false);
  const [ref, near] = useNear();
  const big = summary?.big;
  return (
    <div ref={ref} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <Tilt
        href={`/r/${encode(entry.recipe)}`}
        className={`relative block overflow-hidden rounded-[14px] bg-rw-band ${face[size]}`}
      >
        {summary && near ? (
          <Chart3D
            skin={entry.recipe.skin}
            bars={summary.bars}
            hot={summary.hot}
            hover={hover}
            zoom={zoom[size]}
          />
        ) : null}
        <div className="pointer-events-none absolute left-5 top-4">
          <p className="rw-label">{data ? (big?.label ?? 'no data') : 'loading data'}</p>
          <p className={`font-num leading-[0.95] ${number[size]} ${color[big?.tone ?? 'ink']}`}>
            {big ? <Count value={big.value} kind={big.kind} /> : '—'}
          </p>
        </div>
      </Tilt>
    </div>
  );
}

function Actions({ entry }: { entry: Entry }): ReactNode {
  const code = codeOf(entry.recipe);
  const count = useRemixes(code);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/r/${encode(entry.recipe)}`}
        onClick={() => sound.pop()}
        className="rounded-[4px] bg-rw-ink px-4 py-2 text-xs font-extrabold text-rw-bg shadow-[0_4px_0_var(--rw-code)] transition-transform active:translate-y-0.5"
      >
        open with my wallet
      </Link>
      <Link
        href={`/studio?from=${encode(entry.recipe)}`}
        onClick={() => {
          bump(code);
          sound.pop();
        }}
        className="rounded-[4px] border-2 border-rw-line px-3 py-1.5 text-xs font-extrabold transition-colors hover:border-rw-ink"
      >
        remix · {count}
      </Link>
    </div>
  );
}

export function Card({
  entry,
  data,
  size,
  index,
}: {
  entry: Entry;
  data: Data | null;
  size: Size;
  index: number;
}): ReactNode {
  const summary = useMemo(
    () => (data ? stats(entry.recipe, data, entry.view) : null),
    [entry, data],
  );
  return (
    <Rise delay={0.15 + index * 0.06} className={size === 'wide' ? 'sm:col-span-2' : ''}>
      <motion.article
        layout
        className={`skin-${entry.recipe.skin} flex flex-col gap-3`}
        whileHover={{ y: -6 }}
        transition={{ type: 'spring', stiffness: 380, damping: 18 }}
      >
        <Face entry={entry} data={data} summary={summary} size={size} />
        <div className="flex items-baseline justify-between gap-3">
          <p className="rw-label min-w-0 truncate !text-rw-ink">{entry.recipe.title}</p>
          <p className="rw-label shrink-0">
            @{entry.by} · {codeOf(entry.recipe)}
          </p>
        </div>
        {size === 'mid' ? null : (
          <Spark values={summary?.spark ?? []} tone={summary?.big.tone ?? 'ink'} />
        )}
        <Rows rows={summary?.rows ?? []} />
        <Actions entry={entry} />
      </motion.article>
    </Rise>
  );
}

export function Skeleton({ size }: { size: Size }): ReactNode {
  return (
    <div className="flex flex-col gap-3">
      <div className={`rw-shimmer rounded-[14px] bg-rw-band ${face[size]}`} />
      <div className="rw-shimmer h-4 w-2/3 rounded-[4px] bg-rw-band" />
      <div className="rw-shimmer h-8 rounded-[4px] bg-rw-band" />
    </div>
  );
}
