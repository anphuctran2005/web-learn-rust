import { MILESTONES } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK, chapterChecklist } from '../data/rustBook';
import { getSprintStats } from '../data/sprint';
import type { ChapterStatus, ProgressPayload } from '../types';
import { EMPTY_CHAPTER, computeXp, countDone, currentStreak, localDay, normalizeProgress, overallPercent } from './progress';

const APP_ID = 'personal-rust-learning-tracker';

export const STATUS_LABEL: Record<ChapterStatus, string> = { todo: 'Chưa học', doing: 'Đang học', done: 'Đã xong' };

export function exportJson(progress: ProgressPayload, now: Date): string {
  return JSON.stringify({ app: APP_ID, exportedAt: now.toISOString(), progress }, null, 2);
}

export type ImportResult = { ok: true; progress: ProgressPayload } | { ok: false; error: string };

/** Nhận file backup của app hoặc nội dung thô của rust-progress.json. */
export function parseImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File không phải JSON hợp lệ.' };
  }
  try {
    const wrapped = typeof raw === 'object' && raw !== null && 'progress' in raw ? raw.progress : raw;
    return { ok: true, progress: normalizeProgress(wrapped) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Không đọc được file.' };
  }
}

function fenced(code: string): string {
  const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}rust\n${code}\n${fence}`;
}

const box = (checked: boolean | undefined) => (checked ? '[x]' : '[ ]');

export function exportMarkdown(progress: ProgressPayload, now: Date): string {
  const sessions = Object.values(progress.pomodoro.completedSessions).reduce((sum, n) => sum + n, 0);
  const sprint = getSprintStats(progress, now);
  const xp = computeXp(progress);
  const lines: string[] = [
    '# Báo cáo học Rust',
    '',
    `Ngày xuất: ${localDay(now)}`,
    '',
    '## Tổng quan',
    '',
    `- Tiến độ: ${overallPercent(progress)}% (${countDone(progress)}/${RUST_BOOK.length} chương)`,
    `- XP & Cấp độ: ${xp.xp} XP — Level ${xp.level} (${xp.rank})`,
    ...(sprint.active
      ? [
          `- Sprint 7 ngày: bắt đầu ${sprint.startDate}, ngày ${Math.min(sprint.currentDay, sprint.durationDays)}/${sprint.durationDays}, nợ bản chất: ${sprint.debtChapterIds.length} chương`,
        ]
      : []),
    `- Streak hiện tại: ${currentStreak(progress.pomodoro.activeDays, localDay(now))} ngày`,
    `- Pomodoro: ${sessions} phiên tập trung`,
    ...MILESTONES.map((m) => `- ${m.title}: ${countDone(progress, m.chapterIds)}/${m.chapterIds.length} chương`),
    '',
    '## 21 chương',
    '',
    '| # | Chương | Trạng thái | Arena | Checklist |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (const chapter of RUST_BOOK) {
    const state = progress.chapters[String(chapter.id)] ?? EMPTY_CHAPTER;
    const items = chapterChecklist(chapter);
    const ticked = items.filter((item) => state.checklist[item.id]).length;
    const arena = state.challengePassed ? 'PASS' : state.gateBypassed ? 'Nợ bản chất' : '-';
    lines.push(`| ${chapter.id} | [${chapter.title}](${chapter.url}) | ${STATUS_LABEL[state.status]} | ${arena} | ${ticked}/${items.length} |`);
  }

  lines.push('', '## Dự án', '');
  for (const project of PROJECTS) {
    const steps = progress.projects[project.id]?.steps ?? {};
    lines.push(`### ${project.title}`, '', ...project.steps.map((s) => `- ${box(steps[s.id])} ${s.title}`), '');
  }

  lines.push('## Ghi chú theo chương', '');
  const noted = RUST_BOOK.filter(({ id }) => {
    const state = progress.chapters[String(id)] ?? EMPTY_CHAPTER;
    return state.notes.trim() || state.snippet.trim();
  });
  if (noted.length === 0) lines.push('Chưa có ghi chú nào.', '');
  for (const chapter of noted) {
    const state = progress.chapters[String(chapter.id)] ?? EMPTY_CHAPTER;
    lines.push(`### Chương ${chapter.id}: ${chapter.title}`, '');
    if (state.notes.trim()) lines.push(state.notes, '');
    if (state.snippet.trim()) lines.push(fenced(state.snippet), '');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

export function downloadText(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Trình duyệt cần URL còn sống tới khi bắt đầu tải.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
