import { CHAPTER_COUNT } from './validateBook';
import type { ProgressPayload, SprintConfig } from '../types';

export interface SprintDay {
  day: number;
  title: string;
  focus: string;
  estimatedHours: number;
  chapterIds: number[];
  milestoneId: 'foundation' | 'core' | 'cli' | 'systems';
}

export const SPRINT_DURATION_DAYS = 7;
export const DEFAULT_DAILY_HOURS = 3;

export const SPRINT_DAYS: SprintDay[] = [
  {
    day: 1,
    title: 'Khởi động & Cú pháp lõi',
    focus: 'Làm chủ cargo, đọc lỗi rustc, biến/hàm/luồng điều khiển và Guessing Game.',
    estimatedHours: 3.5,
    chapterIds: [1, 2, 3],
    milestoneId: 'foundation',
  },
  {
    day: 2,
    title: 'Trái tim Rust: Ownership, Struct & Enum',
    focus: 'Hiểu sâu move, borrow, slice, Option và match đủ nhánh — nền tảng để đọc code AI.',
    estimatedHours: 4,
    chapterIds: [4, 5, 6],
    milestoneId: 'foundation',
  },
  {
    day: 3,
    title: 'Module, Collection & Xử lý lỗi',
    focus: 'Tổ chức crate sạch, làm chủ Vec/String/HashMap và dùng Result/? thay vì unwrap bừa bãi.',
    estimatedHours: 3.5,
    chapterIds: [7, 8, 9],
    milestoneId: 'core',
  },
  {
    day: 4,
    title: 'Generic, Trait, Lifetime, Test & minigrep',
    focus: 'Đọc hiểu chữ ký hàm có trait bound/lifetime, viết unit test và tự dựng CLI minigrep.',
    estimatedHours: 4,
    chapterIds: [10, 11, 12],
    milestoneId: 'core',
  },
  {
    day: 5,
    title: 'Closure, Iterator & Smart Pointer',
    focus: 'Viết pipeline iterator zero-cost, cấu hình Cargo và hiểu Box/Rc/RefCell.',
    estimatedHours: 3.5,
    chapterIds: [13, 14, 15],
    milestoneId: 'cli',
  },
  {
    day: 6,
    title: 'Concurrency, Async & Pattern Matching',
    focus: 'Đa luồng an toàn với Send/Sync/Mutex/Channel, cơ chế Future/async và pattern nâng cao.',
    estimatedHours: 4,
    chapterIds: [16, 17, 18],
    milestoneId: 'systems',
  },
  {
    day: 7,
    title: 'Unsafe, Macro & Web Server đa luồng',
    focus: 'Đọc hiểu unsafe/macro trong crate thực tế và hoàn thiện server đa luồng tắt êm.',
    estimatedHours: 4,
    chapterIds: [19, 20, 21],
    milestoneId: 'systems',
  },
];

export function sprintDayOf(chapterId: number): SprintDay | undefined {
  return SPRINT_DAYS.find((d) => d.chapterIds.includes(chapterId));
}

export interface SprintStats {
  active: boolean;
  startDate: string | null;
  deadlineIso: string | null;
  durationDays: number;
  dailyHours: number;
  /** Ngày hiện tại của sprint (1..durationDays), hoặc 0 nếu chưa bắt đầu, hoặc > durationDays nếu đã quá hạn. */
  currentDay: number;
  /** Số mili-giây còn lại tới cuối ngày thứ 7 (23:59:59 giờ địa phương). */
  remainingMs: number;
  /** Số chương lẽ ra nên hoàn thành tính tới hết ngày hiện tại. */
  expectedDone: number;
  /** Số chương đã hoàn thành (status === 'done'). */
  actualDone: number;
  /** Số chương đã hoàn thành chuẩn bản chất (không nợ). */
  cleanDone: number;
  /** Danh sách ID chương đang bị "Nợ bản chất" (done nhưng gateBypassed). */
  debtChapterIds: number[];
  /** Dương = vượt nhịp, 0 = đúng nhịp, Âm = đang trễ nhịp. */
  paceDelta: number;
  isExpired: boolean;
  isFinished: boolean;
  completedDays: number;
  todayChapterIds: number[];
}

function parseLocalDateStart(dayStr: string): Date {
  const parts = dayStr.split('-').map(Number);
  return new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1, 0, 0, 0, 0);
}

export function getSprintStats(progress: ProgressPayload, now: Date): SprintStats {
  const allIds = Array.from({ length: CHAPTER_COUNT }, (_, i) => i + 1);
  const actualDone = allIds.filter((id) => progress.chapters[String(id)]?.status === 'done').length;
  const debtChapterIds = allIds.filter((id) => {
    const c = progress.chapters[String(id)];
    return c?.status === 'done' && c.gateBypassed === true;
  });
  const cleanDone = actualDone - debtChapterIds.length;
  const completedDays = SPRINT_DAYS.filter((day) =>
    day.chapterIds.every((id) => progress.chapters[String(id)]?.status === 'done'),
  ).length;
  const isFinished = actualDone === CHAPTER_COUNT;

  const sprint: SprintConfig | null | undefined = progress.sprint;
  if (!sprint) {
    return {
      active: false,
      startDate: null,
      deadlineIso: null,
      durationDays: SPRINT_DURATION_DAYS,
      dailyHours: DEFAULT_DAILY_HOURS,
      currentDay: 0,
      remainingMs: 0,
      expectedDone: 0,
      actualDone,
      cleanDone,
      debtChapterIds,
      paceDelta: 0,
      isExpired: false,
      isFinished,
      completedDays,
      todayChapterIds: SPRINT_DAYS[0]?.chapterIds ?? [],
    };
  }

  const durationDays = Math.max(1, sprint.durationDays || SPRINT_DURATION_DAYS);
  const start = parseLocalDateStart(sprint.startDate);
  const deadline = new Date(start.getTime());
  deadline.setDate(deadline.getDate() + durationDays);
  const remainingMs = Math.max(0, deadline.getTime() - now.getTime());

  const msPerDay = 24 * 60 * 60 * 1000;
  const elapsedDays = Math.floor((now.getTime() - start.getTime()) / msPerDay);
  const currentDay = elapsedDays < 0 ? 0 : elapsedDays + 1;
  const clampedDay = Math.min(durationDays, Math.max(1, currentDay));

  const expectedDone =
    currentDay === 0
      ? 0
      : currentDay > durationDays
        ? CHAPTER_COUNT
        : SPRINT_DAYS.filter((d) => d.day <= clampedDay).reduce((sum, d) => sum + d.chapterIds.length, 0);

  const isExpired = !isFinished && remainingMs === 0 && now.getTime() >= deadline.getTime();
  const todayPlan = SPRINT_DAYS.find((d) => d.day === clampedDay) ?? SPRINT_DAYS[SPRINT_DAYS.length - 1];

  return {
    active: true,
    startDate: sprint.startDate,
    deadlineIso: deadline.toISOString(),
    durationDays,
    dailyHours: sprint.dailyHours || DEFAULT_DAILY_HOURS,
    currentDay,
    remainingMs,
    expectedDone,
    actualDone,
    cleanDone,
    debtChapterIds,
    paceDelta: actualDone - expectedDone,
    isExpired,
    isFinished,
    completedDays,
    todayChapterIds: todayPlan ? todayPlan.chapterIds : [],
  };
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
