import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const remixKey = 'rewind.remixes';

function parse(raw: string): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...parsed } : {};
  } catch {
    return {};
  }
}

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

export function useRemixes(code: string): number {
  const raw = useSyncExternalStore(
    listen,
    () => localStorage.getItem(remixKey) ?? '{}',
    () => '{}',
  );
  return parse(raw)[code] ?? 0;
}

export function bump(code: string): void {
  const all = parse(localStorage.getItem(remixKey) ?? '{}');
  localStorage.setItem(remixKey, JSON.stringify({ ...all, [code]: (all[code] ?? 0) + 1 }));
  window.dispatchEvent(new Event('storage'));
}

export function useNear(margin = '200px 0px'): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }
    const watch = new IntersectionObserver(([hit]) => setNear(hit?.isIntersecting ?? false), {
      rootMargin: margin,
    });
    watch.observe(node);
    return (): void => watch.disconnect();
  }, [margin]);
  return [ref, near];
}
