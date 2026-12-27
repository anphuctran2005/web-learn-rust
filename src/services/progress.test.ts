import { describe, expect, it } from 'vitest';
import { RUST_BOOK, chapterChecklist } from '../data/rustBook';
import {
  PROGRESS_KEY,
  completePomodoro,
  computeXp,
  createEmptyProgress,
  currentStreak,
  evaluateChapterGate,
  fingerprint,
  loadProgress,
  localDay,
  nextChapterId,
  normalizeProgress,
  overallPercent,
  saveProgress,
  toggleProjectStep,
  updateChapter,
  updateSprint,
} from './progress';
import { createMemoryStorage } from './storage';

const NOW = new Date('2026-03-10T09:00:00.000Z');
const LATER = new Date('2026-03-10T10:00:00.000Z');

describe('createEmptyProgress', () => {
  it('có đủ 21 chương ở trạng thái todo', () => {
    const p = createEmptyProgress();
    expect(Object.keys(p.chapters)).toHaveLength(21);
    expect(Object.values(p.chapters).every((c) => c.status === 'todo')).toBe(true);
  });
});

describe('updateChapter', () => {
  it('chỉ đổi updatedAt của chương được sửa và không mutate bản cũ', () => {
    const before = createEmptyProgress();
    const after = updateChapter(before, 4, { notes: 'borrow' }, NOW);
    expect(after.chapters['4']?.updatedAt).toBe(NOW.toISOString());
    expect(after.chapters['5']?.updatedAt).toBeNull();
    expect(before.chapters['4']?.notes).toBe('');
  });

  it('tick checklist ở chương todo sẽ chuyển chương sang doing', () => {
    const p = updateChapter(createEmptyProgress(), 1, { checklist: { a: true } }, NOW);
    expect(p.chapters['1']?.status).toBe('doing');
  });

  it('giữ các tick cũ khi tick thêm mục mới', () => {
    let p = updateChapter(createEmptyProgress(), 1, { checklist: { a: true } }, NOW);
    p = updateChapter(p, 1, { checklist: { b: true } }, NOW);
    expect(p.chapters['1']?.checklist).toEqual({ a: true, b: true });
  });

  it('ghi nhận ngày hoạt động đúng một lần', () => {
    let p = updateChapter(createEmptyProgress(), 1, { notes: 'x' }, NOW);
    p = updateChapter(p, 1, { notes: 'y' }, LATER);
    expect(p.pomodoro.activeDays).toEqual([localDay(NOW)]);
    expect(p.pomodoro.lastActiveDate).toBe(localDay(NOW));
  });
});

describe('toggleProjectStep & completePomodoro', () => {
  it('bật rồi tắt một bước dự án', () => {
    const on = toggleProjectStep(createEmptyProgress(), 'minigrep', 's1', NOW);
    expect(on.projects['minigrep']?.steps['s1']).toBe(true);
    expect(toggleProjectStep(on, 'minigrep', 's1', NOW).projects['minigrep']?.steps['s1']).toBe(false);
  });

  it('cộng dồn phiên theo ngày', () => {
    const p = completePomodoro(completePomodoro(createEmptyProgress(), NOW), LATER);
    expect(p.pomodoro.completedSessions[localDay(NOW)]).toBe(2);
  });
});

describe('số liệu tổng hợp', () => {
  it('tính % theo số chương done', () => {
    let p = createEmptyProgress();
    for (const id of [1, 2, 3]) p = updateChapter(p, id, { status: 'done' }, NOW);
    expect(overallPercent(p)).toBe(14);
  });

  it('học tiếp: ưu tiên chương doing sửa gần nhất', () => {
    let p = updateChapter(createEmptyProgress(), 7, { status: 'doing' }, NOW);
    p = updateChapter(p, 4, { status: 'doing' }, LATER);
    expect(nextChapterId(p)).toBe(4);
  });

  it('học tiếp: không có doing thì lấy chương chưa xong đầu tiên', () => {
    const p = updateChapter(createEmptyProgress(), 1, { status: 'done' }, NOW);
    expect(nextChapterId(p)).toBe(2);
  });

  it('học tiếp: trả null khi đã xong hết', () => {
    let p = createEmptyProgress();
    for (let id = 1; id <= 21; id++) p = updateChapter(p, id, { status: 'done' }, NOW);
    expect(nextChapterId(p)).toBeNull();
  });
});

describe('currentStreak', () => {
  it('đếm chuỗi ngày liên tiếp kết thúc hôm nay, qua ranh giới tháng', () => {
    expect(currentStreak(['2026-02-27', '2026-02-28', '2026-03-01'], '2026-03-01')).toBe(3);
  });
  it('vẫn giữ streak nếu hôm nay chưa học nhưng hôm qua có', () => {
    expect(currentStreak(['2026-03-08', '2026-03-09'], '2026-03-10')).toBe(2);
  });
  it('về 0 khi bỏ lỡ hơn một ngày', () => {
    expect(currentStreak(['2026-03-07'], '2026-03-10')).toBe(0);
  });
});

describe('normalizeProgress', () => {
  it('giữ nguyên vẹn payload hợp lệ', () => {
    const p = completePomodoro(updateChapter(createEmptyProgress(), 9, { notes: '?', snippet: 'fn' }, NOW), NOW);
    expect(normalizeProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it('bổ sung chương thiếu và loại giá trị sai kiểu', () => {
    const p = normalizeProgress({
      schemaVersion: 1,
      chapters: { 1: { status: 'hack', checklist: { a: 'yes', b: true }, notes: 5, updatedAt: 'không phải ngày' } },
      pomodoro: { completedSessions: { '2026-03-10': -3, 'sai-khóa': 2 }, activeDays: ['2026-03-10', 7] },
    });
    expect(p.chapters['1']).toEqual({ status: 'todo', checklist: { b: true }, notes: '', snippet: '', updatedAt: null });
    expect(Object.keys(p.chapters)).toHaveLength(21);
    expect(p.pomodoro).toEqual({ completedSessions: {}, activeDays: ['2026-03-10'], lastActiveDate: null });
  });
  it.each([null, 'x', [], {}, { schemaVersion: 2, chapters: {} }])('từ chối dữ liệu lạ: %j', (raw) => {
    expect(() => normalizeProgress(raw)).toThrow();
  });
});

describe('fingerprint', () => {
  it('không phụ thuộc thứ tự khóa', () => {
    const a = createEmptyProgress();
    const b = { ...a, chapters: Object.fromEntries(Object.entries(a.chapters).reverse()) };
    expect(fingerprint(b)).toBe(fingerprint(a));
  });
  it('đổi khi ghi chú đổi', () => {
    const a = createEmptyProgress();
    expect(fingerprint(updateChapter(a, 1, { notes: 'x' }, NOW))).not.toBe(fingerprint(a));
  });
});

describe('load/save', () => {
  it('đọc lại đúng dữ liệu đã lưu', () => {
    const storage = createMemoryStorage();
    const p = updateChapter(createEmptyProgress(), 3, { status: 'done' }, NOW);
    expect(saveProgress(p, storage)).toBe(true);
    expect(loadProgress(storage)).toEqual({ progress: p, warning: null });
  });
  it('dữ liệu hỏng: trả bản trống kèm warning và giữ lại bản gốc', () => {
    const storage = createMemoryStorage({ [PROGRESS_KEY]: '{hỏng' });
    const { progress, warning } = loadProgress(storage);
    expect(progress).toEqual(createEmptyProgress());
    expect(warning).toContain('hỏng');
    expect(storage.getItem(`${PROGRESS_KEY}_corrupt`)).toBe('{hỏng');
  });
  it('storage đầy: trả false thay vì ném lỗi', () => {
    const storage = { ...createMemoryStorage(), setItem: () => { throw new Error('QuotaExceeded'); } };
    expect(saveProgress(createEmptyProgress(), storage)).toBe(false);
  });
});

describe('Hard Gate & XP & Sprint', () => {
  it('chặn Đã xong nếu thiếu Code Arena, giải thích bản chất hoặc checklist', () => {
    const ch1 = RUST_BOOK[0]!;
    const empty = createEmptyProgress().chapters['1']!;
    expect(evaluateChapterGate(ch1, empty).canComplete).toBe(false);

    const allChecked = Object.fromEntries(chapterChecklist(ch1).map((i) => [i.id, true]));
    const full = {
      ...empty,
      challengePassed: true,
      notes: 'Ownership giúp quản lý bộ nhớ không cần GC bằng 3 quy tắc rõ ràng tại compile-time.',
      checklist: allChecked,
    };
    expect(evaluateChapterGate(ch1, full).canComplete).toBe(true);
  });

  it('tính XP tăng khi pass challenge, xong chương sạch và giữ sprint khi normalize', () => {
    let p = updateSprint(createEmptyProgress(), { startDate: '2026-12-27', durationDays: 7, dailyHours: 3.5 }, NOW);
    p = updateChapter(p, 1, { status: 'done', challengePassed: true, notes: 'A'.repeat(45) }, NOW);
    expect(computeXp(p).xp).toBeGreaterThanOrEqual(400);
    expect(normalizeProgress(JSON.parse(JSON.stringify(p))).sprint?.startDate).toBe('2026-12-27');
  });
});
