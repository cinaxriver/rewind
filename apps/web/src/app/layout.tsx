import type { Metadata } from 'next';
import { Figtree, Outfit } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const display = Outfit({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  variable: '--font-display',
});
const text = Figtree({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  variable: '--font-text',
});
export const metadata: Metadata = {
  title: 'rewind',
  description: 'a wallet’s week, against the market',
};

export default function Layout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
