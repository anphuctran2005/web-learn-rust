import { describe, expect, it } from 'vitest';
import type { Chapter } from '../types';
import { MILESTONES } from './milestones';
import { PROJECTS } from './projects';
import { RUST_BOOK, chapterChecklist } from './rustBook';
import { validateRustBook } from './validateBook';

const edit = (id: number, patch: Partial<Chapter>) => RUST_BOOK.map((c) => (c.id === id ? { ...c, ...patch } : c));

describe('validateRustBook', () => {
  it('dữ liệu thật hợp lệ và có đúng 21 chương', () => {
    expect(RUST_BOOK).toHaveLength(21);
    expect(validateRustBook(RUST_BOOK)).toEqual([]);
  });
  it.each([
    ['thiếu chương', RUST_BOOK.slice(0, 20), /21/],
    ['trùng id', edit(2, { id: 1 }), /trùng|thiếu/i],
    ['url sai domain', edit(3, { url: 'https://example.com/ch03-00-x.html' }), /url/i],
    ['topics lệch bảng', edit(8, { rustlingsTopics: ['05_vecs'] }), /rustlingsTopics/],
    ['nội dung rỗng', edit(9, { objectives: [] }), /objectives/],
    ['còn chữ TODO', edit(9, { focus: 'TODO' }), /placeholder/i],
  ])('phát hiện %s', (_name, chapters, message) => {
    expect(validateRustBook(chapters).join('\n')).toMatch(message);
  });
});

describe('liên kết dữ liệu', () => {
  it('4 milestone phủ mỗi chương đúng một lần trong 8 tuần', () => {
    const ids = Array.from({ length: 21 }, (_, i) => i + 1);
    expect(MILESTONES).toHaveLength(4);
    expect(MILESTONES.flatMap((m) => m.chapterIds)).toEqual(ids);
    const weeks = MILESTONES.flatMap((m) => m.weeks);
    expect(weeks.map((w) => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(weeks.flatMap((w) => w.chapterIds)).toEqual(ids);
  });
  it('4 dự án đều nằm trong lộ trình và không trùng id bước', () => {
    expect(PROJECTS).toHaveLength(4);
    expect(MILESTONES.flatMap((m) => m.projectIds).sort()).toEqual(PROJECTS.map((p) => p.id).sort());
    expect(MILESTONES.flatMap((m) => m.weeks).flatMap((w) => w.projectId ?? []).sort()).toEqual(PROJECTS.map((p) => p.id).sort());
    for (const p of PROJECTS) expect(new Set(p.steps.map((s) => s.id)).size).toBe(p.steps.length);
  });
  it('checklist mỗi chương có mục No-AI và không trùng id', () => {
    for (const chapter of RUST_BOOK) {
      const ids = chapterChecklist(chapter).map((i) => i.id);
      expect(ids.filter((i) => i.startsWith('noai-'))).toHaveLength(3);
      expect(new Set(ids).size).toBe(ids.length);
      for (const topic of chapter.rustlingsTopics) expect(ids).toContain(`rustlings:${topic}`);
    }
  });
});
