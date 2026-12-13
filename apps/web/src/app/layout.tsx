import type { Metadata } from 'next';
import { Bricolage_Grotesque, Martian_Mono, Schibsted_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const display = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  axes: ['wdth', 'opsz'],
  variable: '--font-display',
});
const text = Schibsted_Grotesk({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  variable: '--font-text',
});
const code = Martian_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  axes: ['wdth'],
  variable: '--font-code',
});

export const metadata: Metadata = {
  title: 'rewind',
  description: 'a wallet’s week, against the market',
};

export default function Layout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${code.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
