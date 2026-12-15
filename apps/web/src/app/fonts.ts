import { useEffect, useState } from 'react';

import { condensed, type Fonts } from './paint';

export function useFonts(): Fonts | null {
  const [fonts, setFonts] = useState<Fonts | null>(null);
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    const read = (name: string): string => style.getPropertyValue(name).trim();
    const found = {
      sans: `${read('--font-display')}, system-ui`,
      mono: `${read('--font-text')}, system-ui`,
      num: `${read('--font-display')}${condensed}`,
      hand: `${read('--font-display')}, system-ui`,
    };
    const loaded = Promise.all([
      document.fonts.load(`400 20px ${found.sans}`),
      document.fonts.load(`800 20px ${found.sans}`),
      document.fonts.load(`400 20px ${found.mono}`),
      document.fonts.load(`700 20px ${found.mono}`),
    ]);
    const patience = new Promise((resolve) => setTimeout(resolve, 2500));
    void Promise.race([loaded, patience])
      .catch(() => undefined)
      .then(() => setFonts(found));
  }, []);
  return fonts;
}
