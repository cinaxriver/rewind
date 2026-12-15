'use client';

import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { spring } from './look';
import { encode, type Recipe } from './recipe';
import { sound } from './sound';

export const action =
  'grid min-h-11 min-w-24 place-items-center rounded-[4px] border-2 border-current px-4 text-xs font-extrabold';

export function Tap({ children }: { children: ReactNode }): ReactNode {
  return (
    <motion.div whileHover={{ y: -3 }} whileTap={{ y: 3, scale: 0.94 }} transition={spring.tap}>
      {children}
    </motion.div>
  );
}

export const pill =
  'grid min-h-10 min-w-20 place-items-center rounded-full border-2 border-current px-4 text-xs font-extrabold';
export const solid = `${pill} !border-transparent bg-[#d9d4ff] text-[#09090b] [text-shadow:none]`;

export function Share({
  recipe,
  className = pill,
}: {
  recipe: Recipe;
  className?: string;
}): ReactNode {
  const [note, setNote] = useState('share');
  const send = (): void => {
    const url = `${location.origin}/r/${encode(recipe)}`;
    sound.pop();
    if (navigator.share) {
      void navigator.share({ title: recipe.title, url }).catch(() => undefined);
      return;
    }
    void navigator.clipboard.writeText(url).then(() => {
      sound.chime();
      setNote('copied');
      setTimeout(() => setNote('share'), 1800);
    });
  };
  return (
    <Tap>
      <button type="button" onClick={send} className={className}>
        {note}
      </button>
    </Tap>
  );
}
