import { useSyncExternalStore } from 'react';

const key = 'rewind.wallet';

function listen(notify: () => void): () => void {
  window.addEventListener('storage', notify);
  return (): void => window.removeEventListener('storage', notify);
}

export function useWallet(): string {
  return useSyncExternalStore(
    listen,
    () => localStorage.getItem(key) ?? '',
    () => '',
  );
}

export function setWallet(address: string): void {
  if (address) {
    localStorage.setItem(key, address);
  } else {
    localStorage.removeItem(key);
  }
  window.dispatchEvent(new Event('storage'));
}
