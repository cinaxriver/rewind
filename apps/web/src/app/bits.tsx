'use client';

import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, type ReactNode } from 'react';

import { format, type Kind } from './stats';

export function Rise({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}): ReactNode {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 48, scale: 0.96, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      transition={{ type: 'spring', stiffness: 130, damping: 14, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Count({ value, kind }: { value: number; kind: Kind }): ReactNode {
  const progress = useMotionValue(0);
  const text = useTransform(progress, (current) => format(kind, current));
  useEffect(() => {
    const run = animate(progress, value, { duration: 1.4, ease: [0.33, 1, 0.68, 1] });
    return (): void => run.stop();
  }, [progress, value]);
  return <motion.span>{text}</motion.span>;
}

export function Ticker({ items }: { items: string[] }): ReactNode {
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden rounded-[14px] bg-rw-ink py-3 text-rw-bg">
      <div className="flex w-max animate-[rw-marquee_32s_linear_infinite] gap-10 whitespace-nowrap">
        {row.map((item, k) => (
          <span key={k} className="font-num text-xl tracking-wide">
            {item}
            <span className="ml-10 text-rw-up">●</span>
          </span>
        ))}
      </div>
    </div>
  );
}
