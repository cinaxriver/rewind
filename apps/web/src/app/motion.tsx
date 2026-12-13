'use client';

import { MeshGradient } from '@paper-design/shaders-react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, type CSSProperties, type ReactNode } from 'react';

import { camera, ease, timing, type Kind, type Look } from './look';

export function Reveal({
  text,
  delay = timing.at.hero,
}: {
  text: string;
  delay?: number;
}): ReactNode {
  return (
    <>
      {text.split(' ').map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-bottom"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '110%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: delay + i * timing.word, duration: timing.rise, ease: ease.out }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </>
  );
}

export function Count({
  value,
  digits = 0,
  signed = false,
  suffix = '',
  className,
}: {
  value: number;
  digits?: number;
  signed?: boolean;
  suffix?: string;
  className?: string;
}): ReactNode {
  const current = useMotionValue(0);
  const text = useTransform(current, (v) => {
    const sign = signed && v > 0 ? '+' : '';
    return `${sign}${v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits })}${suffix}`;
  });
  useEffect(() => {
    const controls = animate(current, value, {
      duration: timing.count,
      delay: timing.at.hero,
      ease: ease.out,
    });
    return (): void => controls.stop();
  }, [current, value]);
  return (
    <motion.span
      className={className}
      initial={{ opacity: 0, y: '3cqmin' }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: timing.at.hero, duration: timing.rise, ease: ease.out }}
    >
      {text}
    </motion.span>
  );
}

export function Step({
  at,
  children,
  className,
}: {
  at: keyof typeof timing.at;
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: '3cqmin' }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: timing.at[at], duration: timing.rise, ease: ease.out }}
    >
      {children}
    </motion.div>
  );
}

const glyphs: Record<Kind, CSSProperties> = {
  dot: { width: '100%', height: '100%', borderRadius: '9999px' },
  ring: { width: '100%', height: '100%', borderRadius: '9999px' },
  pill: { width: '100%', height: '42%', borderRadius: '9999px' },
  star: {
    width: '100%',
    height: '100%',
    clipPath:
      'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)',
  },
  square: { width: '100%', height: '100%', borderRadius: '22%' },
};

export function Glyph({
  kind,
  weight = '0.9cqmin',
  className = '',
}: {
  kind: Kind;
  weight?: string;
  className?: string;
}): ReactNode {
  const fill: CSSProperties =
    kind === 'ring'
      ? { boxShadow: `inset 0 0 0 ${weight} currentColor` }
      : { backgroundColor: 'currentColor' };
  return (
    <span className={`flex items-center justify-center ${className}`}>
      <span style={{ ...glyphs[kind], ...fill }} />
    </span>
  );
}

export function Orb({
  colors,
  className = '',
}: {
  colors: string[];
  className?: string;
}): ReactNode {
  return (
    <div className={`relative aspect-square shrink-0 overflow-hidden rounded-full ${className}`}>
      <MeshGradient
        style={{ position: 'absolute', inset: 0 }}
        colors={colors}
        distortion={1}
        swirl={0.8}
        speed={0.5}
      />
      <div className="absolute inset-0 rounded-full shadow-[inset_-10px_-14px_30px_rgba(0,0,0,0.35),inset_8px_8px_24px_rgba(255,255,255,0.5)]" />
    </div>
  );
}

export function Backdrop({ look: l, step }: { look: Look; step: number }): ReactNode {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      <motion.div
        className="absolute inset-[-35%]"
        animate={camera(l, step)}
        transition={{ duration: timing.travel, ease: ease.soft }}
      >
        <MeshGradient
          style={{ position: 'absolute', inset: 0 }}
          colors={l.colors}
          distortion={l.distortion}
          swirl={l.swirl}
          speed={l.speed}
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-black/55" />
    </div>
  );
}
