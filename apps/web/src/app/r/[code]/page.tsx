import type { ReactNode } from 'react';

import { Viewer } from '../../viewer';

export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<ReactNode> {
  const { code } = await params;
  return <Viewer code={code} />;
}
