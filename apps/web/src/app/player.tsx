'use client';

import { AnimatePresence, motion, useReducedMotion, type MotionValue } from 'motion/react';
import dynamic from 'next/dynamic';
import { useMemo, useRef, type ReactNode } from 'react';

import { Count } from './bits';
import { useClock, type Clock } from './clock';
import { ease } from './look';
import { PageCanvas } from './page-canvas';
import { sheets } from './pages';
import { palette, skinPalette, type Fonts, type Palette, type Sheet, type Sticker } from './paint';
import { demoWallet, type Data, type Recipe, type View } from './recipe';
import { sound } from './sound';
import { ink, Stage } from './stage';
import { stats, type Stats } from './stats';

const Chart3D = dynamic(() => import('./chart3d'), { ssr: false });

function Words({ text, className }: { text: string; className: string }): ReactNode {
  return (
    <p className={`text-balance ${className}`}>
      {text.split(' ').map((word, k) => (
        <span
          key={k}
          className="-mb-[0.2em] mr-[0.25em] inline-block overflow-hidden pb-[0.2em] align-bottom"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '110%', scale: 0.7, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 1, ease: ease.out, delay: 0.15 + k * 0.12 }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </p>
  );
}

function Chips({ rows }: { rows: [string, string][] }): ReactNode {
  return (
    <div className="flex justify-center gap-2 px-6 pb-3">
      {rows.map(([name, value], k) => (
        <motion.span
          key={name}
          initial={{ y: 16, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: ease.out, delay: 0.6 + k * 0.12 }}
          className="rounded-full bg-white/10 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider ring-1 ring-white/15 backdrop-blur-md"
        >
          {name} <span className="opacity-100">{value}</span>
        </motion.span>
      ))}
    </div>
  );
}

function Heading({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <div className="pointer-events-none absolute inset-x-6 top-14 text-center">
      <Words text={title} className="text-[40px] font-black leading-[0.95] tracking-tight " />
      {children}
    </div>
  );
}

type HeroProps = {
  title: string;
  summary: Stats | null;
  loading: boolean;
  p: Palette;
  live: boolean;
  area: string;
};

function Hero({ title, summary, loading, p, live, area }: HeroProps): ReactNode {
  if (!summary) {
    return (
      <Heading title={title}>
        {loading ? <p className="rw-label !text-[inherit] mt-6 opacity-70">loading data</p> : null}
      </Heading>
    );
  }
  const big = summary.big;
  return (
    <>
      <div className={`absolute inset-x-0 top-52 flex flex-col ${area}`}>
        <div className="relative flex-1">
          <Chart3D
            p={p}
            bars={summary.bars}
            hot={summary.hot}
            hover={false}
            zoom={1.7}
            live={live}
          />
        </div>
        <Chips rows={summary.rows.slice(0, 3)} />
      </div>
      <Heading title={title}>
        <p className="rw-label !text-[inherit] mt-6 opacity-70">{big.label}</p>
        <p className="font-num text-[72px] leading-[0.95] [text-shadow:0_0_36px_currentColor] ">
          <Count value={big.value} kind={big.kind} />
        </p>
      </Heading>
    </>
  );
}

const slots = [
  { left: '3%', top: '17%' },
  { right: '3%', top: '25%' },
  { left: '3%', bottom: '26%' },
  { right: '3%', bottom: '19%' },
] as const;
const turns = [-7, 6, -4, 8] as const;
const stickerTone = {
  up: 'bg-rw-up text-rw-ink',
  down: 'bg-rw-down text-rw-ink',
  plain: 'bg-rw-sun text-rw-ink',
};

function Stickers({ items }: { items: Sticker[] }): ReactNode {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {items.slice(0, slots.length).map((item, k) => (
        <motion.span
          key={item.text}
          className={`pointer-events-auto absolute cursor-grab rounded-[2cqmin] border-[0.9cqmin] border-white px-[3.2cqmin] py-[1.6cqmin] text-[4.2cqmin] font-black shadow-[-0.8cqmin_1.2cqmin_0_var(--sk-lip)] ${stickerTone[item.tone]}`}
          style={slots[k]}
          initial={{ scale: 0.6, opacity: 0, rotate: (turns[k] ?? 0) - 20 }}
          animate={{ scale: 1, opacity: 1, rotate: turns[k] ?? 0 }}
          transition={{ duration: 0.8, delay: 1.2 + k * 0.35, ease: ease.out }}
          drag
          dragSnapToOrigin
          dragElastic={0.5}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          whileDrag={{ scale: 1.15, rotate: 0 }}
          onTapStart={() => {
            sound.pop();
            sound.buzz(8);
          }}
        >
          {item.text}
        </motion.span>
      ))}
    </div>
  );
}

function Page({
  page,
  p,
  f,
  area,
}: {
  page: Sheet;
  p: Palette;
  f: Fonts;
  area: string;
}): ReactNode {
  const reduce = useReducedMotion();
  return (
    <>
      <Words
        text={page.name}
        className="absolute inset-x-6 top-12 text-center text-[36px] font-black capitalize leading-none tracking-tight"
      />
      <div
        className={`absolute inset-x-2 top-14 flex scale-[1.12] items-center justify-center ${area}`}
        style={{ filter: 'drop-shadow(0 2px 14px rgba(0,0,0,0.6))' }}
      >
        <motion.div
          initial={{ scale: 0.9, filter: 'blur(12px)' }}
          animate={{ scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.2, ease: ease.inOut, delay: 0.7 }}
          className="flex h-full w-full items-center justify-center"
        >
          <motion.div
            animate={reduce ? undefined : { scale: 1.035 }}
            transition={{ duration: 7, delay: 1.2, ease: ease.soft }}
            className="flex h-full w-full items-center justify-center"
          >
            <PageCanvas paint={page.paint} p={p} f={f} />
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}

function Spread(props: { page: Sheet; p: Palette; f: Fonts; area: string }): ReactNode {
  return (
    <>
      <Page {...props} />
      <Stickers items={props.page.stickers} />
    </>
  );
}

const slide = {
  enter: (dir: number) => ({
    y: dir > 0 ? '14%' : '-14%',
    opacity: 0,
    scale: 0.94,
    filter: 'blur(14px)',
  }),
  center: { y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: (dir: number) => ({
    y: dir > 0 ? '-14%' : '14%',
    opacity: 0,
    scale: 1.04,
    filter: 'blur(14px)',
  }),
};

type FrameProps = HeroProps & {
  index: number;
  dir: number;
  page: Sheet | undefined;
  f: Fonts | null;
  scene: boolean;
};

function Frame({ index, dir, page, f, scene, ...hero }: FrameProps): ReactNode {
  const { p, area } = hero;
  return (
    <motion.div
      custom={dir}
      variants={slide}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 1, ease: ease.inOut }}
      className="absolute inset-0"
    >
      {index === 0 && scene ? <Hero {...hero} /> : null}
      {page && f ? <Spread page={page} p={p} f={f} area={area} /> : null}
    </motion.div>
  );
}

function Progress({
  count,
  index,
  progress,
}: {
  count: number;
  index: number;
  progress: MotionValue<number>;
}): ReactNode {
  return (
    <div aria-hidden className="absolute inset-x-6 top-5 flex gap-1">
      {Array.from({ length: count }, (_, k) => (
        <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-current/20">
          <motion.span
            className="block h-full origin-left bg-current shadow-[0_0_8px_currentColor]"
            style={{ scaleX: k === index ? progress : Number(k < index) }}
          />
        </span>
      ))}
    </div>
  );
}

function useHold(
  go: (by: number) => void,
  pause: (on: boolean) => void,
): { tap: (by: number) => () => void; touch: Record<string, () => void> } {
  const timer = useRef(0);
  const held = useRef(false);
  const down = (): void => {
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      pause(true);
    }, 220);
  };
  const up = (): void => {
    window.clearTimeout(timer.current);
    if (held.current) {
      pause(false);
    }
  };
  const tap = (by: number) => (): void => {
    if (held.current) {
      held.current = false;
      return;
    }
    go(by);
  };
  return {
    tap,
    touch: {
      onPointerDown: down,
      onPointerUp: up,
      onPointerLeave: up,
      onPointerCancel: up,
    },
  };
}

function Zones({
  go,
  pause,
}: {
  go: (by: number) => void;
  pause: (on: boolean) => void;
}): ReactNode {
  const { tap, touch } = useHold(go, pause);
  const zone =
    'absolute inset-y-14 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/50';
  return (
    <>
      <button
        type="button"
        aria-label="previous"
        onClick={tap(-1)}
        {...touch}
        className={`${zone} left-0 w-1/3`}
      />
      <button
        type="button"
        aria-label="next"
        onClick={tap(1)}
        {...touch}
        className={`${zone} right-0 w-2/3`}
      />
    </>
  );
}

export type Source = {
  recipe: Recipe;
  data: Data | null;
  view: View;
  wallet: string;
};

function useFrames(source: Source): {
  base: Palette;
  bold: Palette;
  summary: Stats | null;
  pages: Sheet[];
} {
  const { recipe, data, view, wallet } = source;
  const accent = skinPalette(recipe.skin, true).b;
  const base = useMemo(() => palette(ink, accent), [accent]);
  const bold = useMemo(() => palette(ink, '#d9d4ff'), []);
  const summary = useMemo(() => (data ? stats(recipe, data, view) : null), [recipe, data, view]);
  const pages = useMemo(
    () => (data ? sheets(recipe, data, wallet || (data.week ? demoWallet : '')) : []),
    [recipe, data, wallet],
  );
  return { base, bold, summary, pages };
}

type PlayerProps = {
  source: Source;
  fonts: Fonts | null;
  seen: boolean;
  scene: boolean;
  top?: string;
  caption?: boolean;
  children?: ReactNode;
};

function Deck({
  top,
  clock,
  count,
  children,
}: {
  top: string;
  clock: Clock;
  count: number;
  children: ReactNode;
}): ReactNode {
  return (
    <div className={`absolute inset-x-0 bottom-0 ${top}`}>
      {children}
      <Zones go={clock.go} pause={clock.pause} />
      <Progress count={count} index={clock.index} progress={clock.progress} />
    </div>
  );
}

function areaOf(caption: boolean): string {
  return caption ? 'bottom-52 sm:bottom-32' : 'bottom-6';
}

export function Player(props: PlayerProps): ReactNode {
  const { source, fonts, seen, scene, top = 'top-0', caption = false, children } = props;
  const { base, bold, summary, pages } = useFrames(source);
  const clock = useClock(pages.length + 1, seen);
  const { index, dir } = clock;
  const p = index % 2 === 0 ? base : bold;
  return (
    <Stage
      accent={base.b}
      color={p.b}
      seed={source.recipe.title}
      index={index}
      live={seen}
      scene={scene}
    >
      <Deck top={top} clock={clock} count={pages.length + 1}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <Frame
            key={index}
            index={index}
            dir={dir}
            title={source.recipe.title}
            summary={summary}
            loading={source.data === null}
            page={pages[index - 1]}
            p={p}
            f={fonts}
            area={areaOf(caption)}
            scene={scene}
            live={seen}
          />
        </AnimatePresence>
      </Deck>
      {children}
    </Stage>
  );
}
