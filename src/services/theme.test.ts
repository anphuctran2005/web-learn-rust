import { describe, expect, it } from 'vitest';
import { createMemoryStorage } from './storage';
import { THEME_KEY, loadTheme, saveTheme } from './theme';

describe('theme', () => {
  it('chưa chọn thì theo hệ điều hành', () => {
    expect(loadTheme(createMemoryStorage(), true)).toBe('dark');
    expect(loadTheme(createMemoryStorage(), false)).toBe('light');
  });
  it('đã chọn thì giữ lựa chọn, bất kể hệ điều hành', () => {
    const storage = createMemoryStorage();
    saveTheme('light', storage);
    expect(loadTheme(storage, true)).toBe('light');
  });
  it('giá trị lạ thì coi như chưa chọn', () => {
    expect(loadTheme(createMemoryStorage({ [THEME_KEY]: 'neon' }), true)).toBe('dark');
  });
});
