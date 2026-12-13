'use client';

import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  type HTMLMotionProps,
  type MotionValue,
  type PanInfo,
} from 'motion/react';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ease, timing } from './look';
import { skinPalette, type Palette, type Sheet, type Sticker } from './paint';
import type { SkinId } from './recipe';
import { sound } from './sound';

const Book3D = dynamic(() => import('./book3d'), { ssr: false });

const slots = [
  { left: '1%', top: '50%' },
  { right: '-1%', bottom: '6%' },
  { left: '3%', bottom: '7%' },
  { right: '-2%', top: '30%' },
] as const;
const turns = [-7, 6, -4, 8] as const;
const tones = {
  up: 'bg-rw-up text-rw-ink',
  down: 'bg-rw-down text-rw-ink',
  plain: 'bg-rw-sun text-rw-ink',
};
const reach = 0.9;

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function useFlow(count: number): {
  progress: MotionValue<number>;
  index: number;
  go: (to: number) => void;
} {
  const progress = useMotionValue(0);
  const [index, setIndex] = useState(0);
  useMotionValueEvent(progress, 'change', (value) => setIndex(Math.round(value)));
  const go = useCallback(
    (to: number): void => {
      const target = clamp(to, 0, count - 1);
      if (target !== Math.round(progress.get())) {
        sound.flip();
      }
      animate(progress, target, {
        type: 'spring',
        stiffness: 90,
        damping: 15,
        mass: 1.1,
        onComplete: () => sound.buzz(12),
      });
    },
    [count, progress],
  );
  return { progress, index, go };
}

function useAutoplay(index: number, count: number, hold: boolean, go: (to: number) => void): void {
  useEffect(() => {
    const wait = (index === 0 ? timing.book.cover : timing.book.page) * 1000;
    const timer = hold ? undefined : setTimeout(() => go(index + 1 >= count ? 0 : index + 1), wait);
    return (): void => clearTimeout(timer);
  }, [index, count, hold, go]);
}

function useKeys(index: number, go: (to: number) => void, touch: () => void): void {
  useEffect(() => {
    const press = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        touch();
        go(index + (event.key === 'ArrowRight' ? 1 : -1));
      }
    };
    window.addEventListener('keydown', press);
    return (): void => window.removeEventListener('keydown', press);
  }, [index, go, touch]);
}

function Stickers({ id, items }: { id: string; items: Sticker[] }): ReactNode {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <AnimatePresence mode="wait">
        <motion.div
          key={id}
          className="absolute inset-0"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {items.slice(0, slots.length).map((item, k) => (
            <motion.span
              key={item.text}
              data-sticker
              className={`pointer-events-auto absolute cursor-grab rounded-[2cqmin] border-[0.9cqmin] border-white px-[3.2cqmin] py-[1.6cqmin] text-[4.2cqmin] font-black shadow-[-0.8cqmin_1.2cqmin_0_var(--sk-lip)] ${tones[item.tone]}`}
              style={slots[k]}
              initial={{ scale: 0.6, opacity: 0, rotate: (turns[k] ?? 0) - 20 }}
              animate={{ scale: 1, opacity: 1, rotate: turns[k] ?? 0 }}
              transition={{ duration: 0.8, delay: timing.book.sticker + k * 0.35, ease: ease.out }}
              drag
              dragSnapToOrigin
              dragElastic={0.5}
              dragTransition={{ bounceStiffness: 260, bounceDamping: 12 }}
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
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Foot({ count, index }: { count: number; index: number }): ReactNode {
  const [on, setOn] = useState(true);
  return (
    <div className="mt-6 flex items-center justify-center gap-4">
      <div className="flex gap-1.5">
        {Array.from({ length: count }, (_, k) => (
          <span
            key={k}
            className={`h-1 rounded-full transition-all duration-500 ${k === index ? 'w-6 bg-rw-ink' : 'w-3 bg-rw-code'}`}
          />
        ))}
      </div>
      <button type="button" onClick={() => setOn(sound.toggle())} className="rw-label">
        {on ? 'sound on' : 'sound off'}
      </button>
    </div>
  );
}

function useGestures(
  count: number,
  progress: MotionValue<number>,
  go: (to: number) => void,
  touch: () => void,
): {
  box: React.RefObject<HTMLDivElement | null>;
  start: (event: Event, info: PanInfo) => void;
  move: (event: Event, info: PanInfo) => void;
  end: (event: Event, info: PanInfo) => void;
} {
  const box = useRef<HTMLDivElement>(null);
  const origin = useRef(0);
  const blocked = useRef(false);
  const width = (): number => (box.current?.offsetWidth ?? 400) * reach;
  const start = (event: Event): void => {
    touch();
    blocked.current =
      event.target instanceof Element && event.target.closest('[data-sticker]') !== null;
    progress.stop();
    origin.current = progress.get();
  };
  const move = (_event: Event, info: PanInfo): void => {
    if (!blocked.current) {
      progress.set(clamp(origin.current - info.offset.x / width(), 0, count - 1));
    }
  };
  const end = (_event: Event, info: PanInfo): void => {
    if (!blocked.current) {
      go(Math.round(progress.get() - (info.velocity.x / width()) * 0.25));
    }
  };
  return { box, start, move, end };
}

function useHold(): { hold: boolean; touch: () => void } {
  const [hold, setHold] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const touch = useCallback((): void => {
    setHold(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHold(false), 8000);
  }, []);
  return { hold, touch };
}

function useStage(
  box: React.RefObject<HTMLDivElement | null>,
  index: number,
  go: (to: number) => void,
  touch: () => void,
): { rx: MotionValue<number>; ry: MotionValue<number>; handlers: HTMLMotionProps<'div'> } {
  const lock = useRef(0);
  const rx = useSpring(0, { stiffness: 120, damping: 14 });
  const ry = useSpring(0, { stiffness: 120, damping: 14 });
  const handlers: HTMLMotionProps<'div'> = {
    onTap: (_event, info) => {
      const rect = box.current?.getBoundingClientRect();
      if (rect) {
        touch();
        go(index + (info.point.x - rect.left - window.scrollX < rect.width / 3 ? -1 : 1));
      }
    },
    onWheel: (event) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(delta) > 20 && Date.now() > lock.current) {
        lock.current = Date.now() + 800;
        touch();
        go(index + (delta > 0 ? 1 : -1));
      }
    },
    onPointerMove: (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      ry.set(((event.clientX - rect.left) / rect.width - 0.5) * 14);
      rx.set(-((event.clientY - rect.top) / rect.height - 0.5) * 9);
    },
    onPointerLeave: () => {
      rx.set(0);
      ry.set(0);
    },
  };
  return { rx, ry, handlers };
}

function usePalette(skin: SkinId, night: boolean): Palette {
  return useMemo(() => skinPalette(skin, night), [skin, night]);
}

function useBook(count: number): {
  box: React.RefObject<HTMLDivElement | null>;
  progress: MotionValue<number>;
  index: number;
  rx: MotionValue<number>;
  ry: MotionValue<number>;
  pan: HTMLMotionProps<'div'>;
} {
  const { progress, index, go } = useFlow(count);
  const { hold, touch } = useHold();
  useAutoplay(index, count, hold, go);
  useKeys(index, go, touch);
  const { box, start, move, end } = useGestures(count, progress, go, touch);
  const { rx, ry, handlers } = useStage(box, index, go, touch);
  return {
    box,
    progress,
    index,
    rx,
    ry,
    pan: { onPanStart: start, onPan: move, onPanEnd: end, ...handlers },
  };
}

export function Notebook({
  sheets,
  title,
  skin,
  night = false,
}: {
  sheets: Sheet[];
  title: string;
  skin: SkinId;
  night?: boolean;
}): ReactNode {
  const book = useBook(sheets.length);
  const colors = usePalette(skin, night);
  const current = sheets[book.index];
  return (
    <div className="relative mx-auto w-full max-w-[920px] select-none">
      <motion.div
        ref={book.box}
        className="rw-float @container-size relative aspect-[4/3] w-full touch-pan-y sm:aspect-[6.5/4.5]"
        initial={{ y: 90, opacity: 0, scale: 0.92 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 80, damping: 14 }}
        {...book.pan}
      >
        <Book3D
          sheets={sheets}
          intro={title}
          p={colors}
          progress={book.progress}
          tiltX={book.rx}
          tiltY={book.ry}
        />
        <Stickers id={current?.id ?? ''} items={current?.stickers ?? []} />
      </motion.div>
      <Foot count={sheets.length} index={book.index} />
    </div>
  );
}
