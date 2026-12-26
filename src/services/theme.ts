import type { StorageAdapter } from '../types';

export type Theme = 'light' | 'dark';

/** index.html đọc cùng khóa này trước khi vẽ để không bị nháy màu. */
export const THEME_KEY = 'rust_tracker_theme_v1';

export function loadTheme(storage: StorageAdapter, systemDark: boolean): Theme {
  const saved = storage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return systemDark ? 'dark' : 'light';
}

export function saveTheme(theme: Theme, storage: StorageAdapter): void {
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // Không lưu được thì lần sau lại theo hệ điều hành.
  }
}
