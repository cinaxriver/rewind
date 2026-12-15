'use client';

import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';

import { size, type Fonts, type Palette, type Sheet } from './paint';

function draw(
  g: CanvasRenderingContext2D,
  spec: { paint: Sheet['paint']; p: Palette; f: Fonts },
  t: number,
): void {
  const scale = size.width / 100;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, size.width, size.height);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.globalAlpha = Math.min(1, t * 4);
  g.save();
  spec.paint(g, spec.p, spec.f, t);
  g.restore();
}

export function PageCanvas({
  paint,
  p,
  f,
}: {
  paint: Sheet['paint'];
  p: Palette;
  f: Fonts;
}): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion();
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) {
      return undefined;
    }
    const spec = { paint, p, f };
    if (calm) {
      draw(g, spec, 1);
      return undefined;
    }
    draw(g, spec, 0);
    const run = animate(0, 1, {
      duration: 5.5,
      delay: 0.9,
      ease: 'linear',
      onUpdate: (t) => draw(g, spec, t),
    });
    return (): void => run.stop();
  }, [paint, p, f, calm]);
  return (
    <canvas
      ref={ref}
      width={size.width}
      height={size.height}
      className="h-full max-h-full w-auto max-w-full object-contain"
    />
  );
}
