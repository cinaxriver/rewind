import { useSyncExternalStore } from 'react';

export type Mode = 'system' | 'light' | 'dark';

export const modes: Mode[] = ['system', 'light', 'dark'];

const key = 'rewind.theme';
const query = '(prefers-color-scheme: dark)';

function listen(notify: () => void): () => void {
  const media = window.matchMedia(query);
  window.addEventListener('storage', notify);
  media.addEventListener('change', notify);
  return (): void => {
    window.removeEventListener('storage', notify);
    media.removeEventListener('change', notify);
  };
}

function read(): Mode {
  const saved = localStorage.getItem(key);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function setMode(mode: Mode): void {
  localStorage.setItem(key, mode);
  window.dispatchEvent(new Event('storage'));
}

export function useMode(): Mode {
  return useSyncExternalStore(listen, read, () => 'light');
}

export function useDark(): boolean {
  const mode = useMode();
  const system = useSyncExternalStore(
    listen,
    () => window.matchMedia(query).matches,
    () => false,
  );
  return mode === 'system' ? system : mode === 'dark';
}
