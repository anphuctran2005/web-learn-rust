import type { StorageAdapter } from '../types';

export function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** localStorage nếu dùng được, ngược lại là bộ nhớ tạm (chế độ riêng tư, bị chính sách chặn...). */
export function createBrowserStorage(): { storage: StorageAdapter; persistent: boolean } {
  try {
    const probe = '__rust_tracker_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return { storage: window.localStorage, persistent: true };
  } catch {
    return { storage: createMemoryStorage(), persistent: false };
  }
}
