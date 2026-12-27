import { describe, expect, it } from 'vitest';
import type { ChapterProgress, ProgressPayload } from '../types';
import { mergeProgress } from './merge';
import { createEmptyProgress } from './progress';

const T1 = '2026-03-01T08:00:00.000Z';
const T2 = '2026-03-02T08:00:00.000Z';

function withChapter(id: number, patch: Partial<ChapterProgress>, base = createEmptyProgress()): ProgressPayload {
  const current = base.chapters[String(id)]!;
  return { ...base, chapters: { ...base.chapters, [id]: { ...current, ...patch } } };
}

describe('mergeProgress', () => {
  it('status: updatedAt mới hơn thắng, kể cả khi lùi từ done về doing', () => {
    const local = withChapter(4, { status: 'done', updatedAt: T1 });
    const remote = withChapter(4, { status: 'doing', updatedAt: T2 });
    const { merged } = mergeProgress(local, remote);
    expect(merged.chapters['4']).toMatchObject({ status: 'doing', updatedAt: T2 });
    expect(mergeProgress(remote, local).merged.chapters['4']?.status).toBe('doing');
  });

  it.each([
    ['done', 'doing', 'done'],
    ['todo', 'doing', 'doing'],
    ['todo', 'done', 'done'],
  ] as const)('status: timestamp bằng nhau, %s vs %s -> %s', (a, b, expected) => {
    const left = withChapter(4, { status: a, updatedAt: T1 });
    const right = withChapter(4, { status: b, updatedAt: T1 });
    expect(mergeProgress(left, right).merged.chapters['4']?.status).toBe(expected);
    expect(mergeProgress(right, left).merged.chapters['4']?.status).toBe(expected);
  });

  it('các chương được merge độc lập', () => {
    const local = withChapter(1, { status: 'done', updatedAt: T2 });
    const remote = withChapter(2, { status: 'done', updatedAt: T1 });
    const { merged } = mergeProgress(local, remote);
    expect([merged.chapters['1']?.status, merged.chapters['2']?.status]).toEqual(['done', 'done']);
  });

  it('checklist: union theo OR, true thắng false', () => {
    const local = withChapter(3, { checklist: { a: true, b: false }, updatedAt: T1 });
    const remote = withChapter(3, { checklist: { a: false, b: true, c: true }, updatedAt: T2 });
    expect(mergeProgress(local, remote).merged.chapters['3']?.checklist).toEqual({ a: true, b: true, c: true });
  });

  it('project steps: union theo OR', () => {
    const local = { ...createEmptyProgress(), projects: { p: { steps: { x: true, y: false }, updatedAt: T1 } } };
    const remote = { ...createEmptyProgress(), projects: { p: { steps: { x: false, y: true }, updatedAt: T2 } } };
    expect(mergeProgress(local, remote).merged.projects['p']).toEqual({ steps: { x: true, y: true }, updatedAt: T2 });
  });

  it('notes khác nhau: giữ cả hai kèm nhãn và timestamp', () => {
    const local = withChapter(4, { notes: 'move xảy ra khi gán', updatedAt: T1 });
    const remote = withChapter(4, { notes: '&mut là độc quyền', updatedAt: T2 });
    const notes = mergeProgress(local, remote).merged.chapters['4']!.notes;
    expect(notes).toContain(`[local] ${T1}\nmove xảy ra khi gán`);
    expect(notes).toContain(`[remote] ${T2}\n&mut là độc quyền`);
  });

  it('notes: một bên rỗng thì lấy bên còn lại, giống nhau thì không gắn nhãn', () => {
    const filled = withChapter(4, { notes: 'abc', updatedAt: T1 });
    const empty = withChapter(4, { notes: '', updatedAt: T2 });
    expect(mergeProgress(empty, filled).merged.chapters['4']?.notes).toBe('abc');
    expect(mergeProgress(filled, empty).merged.chapters['4']?.notes).toBe('abc');
    expect(mergeProgress(filled, filled).merged.chapters['4']?.notes).toBe('abc');
  });

  it('snippet cũng được giữ cả hai bản', () => {
    const local = withChapter(4, { snippet: 'let a = 1;', updatedAt: T1 });
    const remote = withChapter(4, { snippet: 'let b = 2;', updatedAt: T1 });
    const snippet = mergeProgress(local, remote).merged.chapters['4']!.snippet;
    expect(snippet).toContain('let a = 1;');
    expect(snippet).toContain('let b = 2;');
  });

  it('merge lại với bản đã merge không lồng thêm nhãn', () => {
    const local = withChapter(4, { notes: 'A', snippet: 'a', updatedAt: T1 });
    const remote = withChapter(4, { notes: 'B', snippet: 'b', updatedAt: T2 });
    const once = mergeProgress(local, remote).merged;
    expect(mergeProgress(local, once).merged).toEqual(once);
    expect(mergeProgress(once, remote).merged).toEqual(once);
  });

  it('pomodoro: max theo ngày, giữ lastActiveDate mới nhất, gộp ngày hoạt động', () => {
    const local: ProgressPayload = {
      ...createEmptyProgress(),
      pomodoro: { completedSessions: { '2026-03-01': 4, '2026-03-02': 1 }, activeDays: ['2026-03-01', '2026-03-02'], lastActiveDate: '2026-03-02' },
    };
    const remote: ProgressPayload = {
      ...createEmptyProgress(),
      pomodoro: { completedSessions: { '2026-03-01': 2, '2026-03-03': 3 }, activeDays: ['2026-03-01', '2026-03-03'], lastActiveDate: '2026-03-03' },
    };
    expect(mergeProgress(local, remote).merged.pomodoro).toEqual({
      completedSessions: { '2026-03-01': 4, '2026-03-02': 1, '2026-03-03': 3 },
      activeDays: ['2026-03-01', '2026-03-02', '2026-03-03'],
      lastActiveDate: '2026-03-03',
    });
  });

  it('báo cáo liệt kê đúng chỗ khác nhau', () => {
    const local = withChapter(4, { status: 'done', updatedAt: T1 });
    const remote = withChapter(4, { status: 'doing', updatedAt: T2 });
    expect(mergeProgress(local, remote).changes).toEqual([
      { target: 'Chương 4', field: 'status', local: 'done', remote: 'doing', resolved: 'doing' },
    ]);
    expect(mergeProgress(local, local).changes).toEqual([]);
  });

  it('merge challengePassed theo OR và sprint theo updatedAt mới hơn', () => {
    const local: ProgressPayload = {
      ...withChapter(4, { challengePassed: true, challengeCode: 'fn ok() {}', updatedAt: T2 }),
      sprint: { startDate: '2026-12-27', durationDays: 7, dailyHours: 3, updatedAt: T2 },
    };
    const remote: ProgressPayload = {
      ...withChapter(4, { challengePassed: false, gateBypassed: true, updatedAt: T1 }),
      sprint: { startDate: '2026-12-20', durationDays: 7, dailyHours: 3, updatedAt: T1 },
    };
    const { merged } = mergeProgress(local, remote);
    expect(merged.chapters['4']?.challengePassed).toBe(true);
    expect(merged.chapters['4']?.gateBypassed).toBe(false);
    expect(merged.sprint?.startDate).toBe('2026-12-27');
  });
});
