import { describe, expect, it } from 'vitest';
import { CHAPTER_COUNT } from './validateBook';
import { SPRINT_DAYS, formatCountdown, getSprintStats, sprintDayOf } from './sprint';
import { createEmptyProgress, updateChapter, updateSprint } from '../services/progress';

describe('SPRINT_DAYS', () => {
  it('phủ đủ và không trùng đúng 21 chương trong 7 ngày', () => {
    expect(SPRINT_DAYS).toHaveLength(7);
    const ids = SPRINT_DAYS.flatMap((d) => d.chapterIds);
    expect(ids).toHaveLength(CHAPTER_COUNT);
    expect(new Set(ids).size).toBe(CHAPTER_COUNT);
    for (let id = 1; id <= CHAPTER_COUNT; id++) {
      expect(sprintDayOf(id)).toBeDefined();
    }
  });
});

describe('getSprintStats', () => {
  it('trả về inactive khi chưa bật sprint', () => {
    const stats = getSprintStats(createEmptyProgress(), new Date('2026-12-27T10:00:00'));
    expect(stats.active).toBe(false);
    expect(stats.todayChapterIds).toEqual([1, 2, 3]);
  });

  it('tính đúng ngày hiện tại, nhịp độ trễ/vượt và nợ bản chất', () => {
    const start = new Date('2026-12-27T08:00:00');
    let p = updateSprint(createEmptyProgress(), { startDate: '2026-12-27', durationDays: 7, dailyHours: 3 }, start);
    p = updateChapter(p, 1, { status: 'done', gateBypassed: false }, start);
    p = updateChapter(p, 2, { status: 'done', gateBypassed: true }, start);

    // Ngày 2 (2026-12-28): mục tiêu là 6 chương, mới xong 2 -> paceDelta = -4
    const day2 = getSprintStats(p, new Date('2026-12-28T12:00:00'));
    expect(day2.active).toBe(true);
    expect(day2.currentDay).toBe(2);
    expect(day2.expectedDone).toBe(6);
    expect(day2.actualDone).toBe(2);
    expect(day2.cleanDone).toBe(1);
    expect(day2.debtChapterIds).toEqual([2]);
    expect(day2.paceDelta).toBe(-4);
    expect(day2.isExpired).toBe(false);

    // Quá hạn ngày 8
    const day8 = getSprintStats(p, new Date('2027-01-03T01:00:00'));
    expect(day8.isExpired).toBe(true);
    expect(day8.remainingMs).toBe(0);
  });

  it('formatCountdown định dạng DD HH:MM:SS chuẩn', () => {
    expect(formatCountdown((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000)).toBe('2d 03:04:05');
    expect(formatCountdown(0)).toBe('0d 00:00:00');
  });
});
