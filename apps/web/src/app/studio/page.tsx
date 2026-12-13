import type { ReactNode } from 'react';

import { Studio } from '../studio';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; ask?: string }>;
}): Promise<ReactNode> {
  const { from, ask } = await searchParams;
  return <Studio key={`${from ?? ''}${ask ?? ''}`} from={from} ask={ask} />;
}
