'use client';

import {
  animate,
  useMotionValue,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

const dwell = 8;

export type Clock = {
  index: number;
  dir: number;
  progress: MotionValue<number>;
  go: (by: number) => void;
  pause: (on: boolean) => void;
};

function typing(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

function useArrows(seen: boolean, go: (by: number) => void): void {
  useEffect(() => {
    if (!seen) {
      return undefined;
    }
    const key = (event: KeyboardEvent): void => {
      if (typing(event.target)) {
        return;
      }
      if (event.key === 'ArrowRight') {
        go(1);
      }
      if (event.key === 'ArrowLeft') {
        go(-1);
      }
    };
    window.addEventListener('keydown', key);
    return (): void => window.removeEventListener('keydown', key);
  }, [seen, go]);
}

export function useClock(count: number, seen: boolean): Clock {
  const [at, setAt] = useState({ index: 0, dir: 1 });
  const progress = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const go = useCallback(
    (by: number): void =>
      setAt((now) => ({ index: Math.min(Math.max(now.index + by, 0), count - 1), dir: by })),
    [count],
  );
  useEffect(() => {
    const last = at.index >= count - 1;
    progress.set(last ? 1 : 0);
    if (!seen || last) {
      return undefined;
    }
    run.current = animate(progress, 1, {
      duration: dwell,
      ease: 'linear',
      onComplete: () => go(1),
    });
    return (): void => run.current?.stop();
  }, [seen, at.index, count, progress, go]);
  useArrows(seen, go);
  const pause = useCallback((on: boolean): void => {
    if (on) {
      run.current?.pause();
    } else {
      run.current?.play();
    }
  }, []);
  return { index: at.index, dir: at.dir, progress, go, pause };
}
