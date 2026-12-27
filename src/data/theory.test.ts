import { describe, expect, it } from 'vitest';
import { CHAPTER_THEORY, theoryOf } from './theory';
import { CHAPTER_COUNT } from './validateBook';

describe('CHAPTER_THEORY', () => {
  it('có đủ lý thuyết cô đặc cho cả 21 chương', () => {
    expect(CHAPTER_THEORY).toHaveLength(CHAPTER_COUNT);
    for (let id = 1; id <= CHAPTER_COUNT; id++) {
      const theory = theoryOf(id);
      expect(theory, `Thiếu lý thuyết cho chương ${id}`).toBeDefined();
      expect(theory!.summary.trim().length).toBeGreaterThan(0);
      expect(theory!.mentalModel.trim().length).toBeGreaterThan(0);
      expect(theory!.sections.length).toBeGreaterThan(0);
      for (const sec of theory!.sections) {
        expect(sec.heading.trim().length).toBeGreaterThan(0);
        expect(sec.essence.trim().length).toBeGreaterThan(0);
        expect(sec.keyTakeaway.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
