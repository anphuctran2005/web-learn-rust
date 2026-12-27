import { describe, expect, it } from 'vitest';
import { CHAPTER_CHALLENGES, challengeOf } from './challenges';
import { CHAPTER_COUNT } from './validateBook';

describe('CHAPTER_CHALLENGES', () => {
  it('có đủ 21 thử thách tương ứng 21 chương, không thiếu trường nào', () => {
    expect(CHAPTER_CHALLENGES).toHaveLength(CHAPTER_COUNT);
    for (let id = 1; id <= CHAPTER_COUNT; id++) {
      const ch = challengeOf(id);
      expect(ch, `Thiếu thử thách cho chương ${id}`).toBeDefined();
      expect(ch!.title.trim().length).toBeGreaterThan(0);
      expect(ch!.prompt.trim().length).toBeGreaterThan(0);
      expect(ch!.aiReviewFocus.trim().length).toBeGreaterThan(0);
      expect(ch!.starterCode.trim().length).toBeGreaterThan(0);
      expect(ch!.testHarness.trim().length).toBeGreaterThan(0);
      expect(ch!.hint.trim().length).toBeGreaterThan(0);
    }
  });
});
