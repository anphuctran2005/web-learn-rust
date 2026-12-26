import type { Chapter } from '../types';

export const CHAPTER_COUNT = 21;

/** Bảng ánh xạ chương -> bài rustlings đã chốt trong đặc tả. */
export const EXPECTED_TOPICS: Record<number, string[]> = {
  1: ['00_intro'],
  2: [],
  3: ['01_variables', '02_functions', '03_if', '04_primitive_types', 'quiz1'],
  4: ['06_move_semantics'],
  5: ['07_structs'],
  6: ['08_enums', 'quiz2'],
  7: ['10_modules'],
  8: ['05_vecs', '09_strings', '11_hashmaps'],
  9: ['12_options', '13_error_handling'],
  10: ['14_generics', '15_traits', '16_lifetimes', 'quiz3'],
  11: ['17_tests'],
  12: [],
  13: ['18_iterators'],
  14: [],
  15: ['19_smart_pointers'],
  16: ['20_threads'],
  17: [],
  18: [],
  19: ['22_clippy', '23_conversions'],
  20: ['21_macros'],
  21: [],
};

const BOOK_URL = /^https:\/\/doc\.rust-lang\.org\/book\/ch\d{2}-\d{2}-[a-z0-9-]+\.html$/;
const PLACEHOLDER = /\b(TODO|FIXME|TBD|lorem ipsum)\b|rest of chapters/;

/** Trả về danh sách lỗi, mảng rỗng nghĩa là dữ liệu hợp lệ. */
export function validateRustBook(chapters: readonly Chapter[]): string[] {
  const errors: string[] = [];
  if (chapters.length !== CHAPTER_COUNT) {
    errors.push(`Cần đúng ${CHAPTER_COUNT} chương, đang có ${chapters.length}.`);
  }

  const seen = new Set<number>();
  for (const chapter of chapters) {
    if (seen.has(chapter.id)) errors.push(`Chương ${chapter.id}: trùng id.`);
    seen.add(chapter.id);
  }
  for (let id = 1; id <= CHAPTER_COUNT; id++) {
    if (!seen.has(id)) errors.push(`Thiếu chương ${id}.`);
  }

  for (const chapter of chapters) {
    const at = `Chương ${chapter.id}`;
    if (!BOOK_URL.test(chapter.url)) errors.push(`${at}: url không hợp lệ (${chapter.url}).`);
    for (const link of chapter.extraLinks) {
      if (!link.url.startsWith('https://doc.rust-lang.org/')) errors.push(`${at}: url phụ không hợp lệ (${link.url}).`);
    }
    for (const key of ['title', 'bookRef', 'focus'] as const) {
      if (!chapter[key].trim()) errors.push(`${at}: thiếu ${key}.`);
    }
    for (const key of ['objectives', 'traps', 'tips'] as const) {
      if (chapter[key].length === 0) errors.push(`${at}: ${key} đang rỗng.`);
    }
    if (PLACEHOLDER.test(JSON.stringify(chapter))) errors.push(`${at}: còn placeholder.`);
    const expected = EXPECTED_TOPICS[chapter.id] ?? [];
    if (JSON.stringify(chapter.rustlingsTopics) !== JSON.stringify(expected)) {
      errors.push(`${at}: rustlingsTopics phải là [${expected.join(', ')}], đang là [${chapter.rustlingsTopics.join(', ')}].`);
    }
  }
  return errors;
}
