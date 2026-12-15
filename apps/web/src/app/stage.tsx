'use client';

import { motion, useReducedMotion } from 'motion/react';
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

import { ease } from './look';

const Liquid = dynamic(() => import('./liquid'), { ssr: false });

export const ink = '#09090b';
const noise =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function Backdrop(props: {
  accent: string;
  seed: string;
  index: number;
  live: boolean;
}): ReactNode {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2 }}
      className="absolute inset-0"
    >
      <Liquid {...props} />
    </motion.div>
  );
}

function Grain(): ReactNode {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      animate={reduce ? undefined : { x: [0, -24, 18, -12, 22, 0], y: [0, 16, -22, 20, -10, 0] }}
      transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }}
      className="pointer-events-none absolute -inset-10 opacity-25 mix-blend-overlay"
      style={{ backgroundImage: noise }}
    />
  );
}

export function Stage({
  accent,
  color,
  seed,
  index,
  live,
  scene,
  children,
}: {
  accent: string;
  color: string;
  seed: string;
  index: number;
  live: boolean;
  scene: boolean;
  children: ReactNode;
}): ReactNode {
  return (
    <motion.div
      initial={false}
      animate={{ color }}
      transition={{ duration: 0.8, ease: ease.soft }}
      className="absolute inset-0 overflow-hidden"
      style={{ backgroundColor: ink }}
    >
      {scene ? <Backdrop accent={accent} seed={seed} index={index} live={live} /> : null}
      {scene ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35" />
      ) : null}
      <Grain />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/60 to-transparent"
      />
      {children}
    </motion.div>
  );
}

export function Atmosphere({ accent, seed }: { accent: string; seed: string }): ReactNode {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <Stage accent={accent} color={accent} seed={seed} index={1} live scene>
        <span />
      </Stage>
    </div>
  );
}
