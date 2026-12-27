import type {
  ChapterProgress,
  ChapterStatus,
  MergeChange,
  MergeOutcome,
  PomodoroState,
  ProgressPayload,
  ProjectProgress,
  SprintConfig,
} from '../types';
import { EMPTY_CHAPTER, timeOf } from './progress';

const RANK: Record<ChapterStatus, number> = { todo: 0, doing: 1, done: 2 };

function latest(a: string | null, b: string | null): string | null {
  return timeOf(a) >= timeOf(b) ? a : b;
}

function mergeStatus(local: ChapterProgress, remote: ChapterProgress): ChapterStatus {
  const diff = timeOf(local.updatedAt) - timeOf(remote.updatedAt);
  if (diff !== 0) return diff > 0 ? local.status : remote.status;
  return RANK[local.status] >= RANK[remote.status] ? local.status : remote.status;
}

function mergeTicks(local: Record<string, boolean>, remote: Record<string, boolean>): Record<string, boolean> {
  const merged = { ...local };
  for (const [id, value] of Object.entries(remote)) merged[id] = value || merged[id] === true;
  return merged;
}

/** Các đoạn gốc bên trong một văn bản đã từng được merge, rỗng nếu chưa merge lần nào. */
function mergedBlocks(text: string): string[] {
  return text.split(/(?:^|\n\n)(?:\/\/ )?\[(?:local|remote)\] \S+\n/).slice(1);
}

function mergeText(
  local: { text: string; at: string | null },
  remote: { text: string; at: string | null },
  labelPrefix: string,
): string {
  if (local.text === remote.text || !remote.text.trim()) return local.text;
  if (!local.text.trim()) return remote.text;
  // Một bên đã là kết quả merge chứa trọn bên kia: giữ nguyên để nhãn không lồng nhau.
  if (mergedBlocks(remote.text).includes(local.text)) return remote.text;
  if (mergedBlocks(local.text).includes(remote.text)) return local.text;
  const block = (label: string, side: { text: string; at: string | null }) =>
    `${labelPrefix}[${label}] ${side.at ?? '-'}\n${side.text}`;
  return `${block('local', local)}\n\n${block('remote', remote)}`;
}

function mergePomodoro(local: PomodoroState, remote: PomodoroState): PomodoroState {
  const completedSessions = { ...local.completedSessions };
  for (const [day, count] of Object.entries(remote.completedSessions)) {
    completedSessions[day] = Math.max(count, completedSessions[day] ?? 0);
  }
  const last = [local.lastActiveDate, remote.lastActiveDate].filter((d): d is string => d !== null).sort();
  return {
    completedSessions,
    activeDays: [...new Set([...local.activeDays, ...remote.activeDays])].sort(),
    lastActiveDate: last.at(-1) ?? null,
  };
}

const countTicks = (ticks: Record<string, boolean>) => `${Object.values(ticks).filter(Boolean).length} mục đã tick`;
const countSessions = (p: PomodoroState) =>
  `${Object.values(p.completedSessions).reduce((sum, n) => sum + n, 0)} phiên, ${p.activeDays.length} ngày học`;

/** timestamp_first_per_chapter_merge: hàm thuần, không ghi gì ra ngoài. */
export function mergeProgress(local: ProgressPayload, remote: ProgressPayload): MergeOutcome {
  const changes: MergeChange[] = [];
  const note = (target: string, field: MergeChange['field'], l: string, r: string, resolved: string) => {
    if (l !== r) changes.push({ target, field, local: l, remote: r, resolved });
  };

  const chapters: ProgressPayload['chapters'] = {};
  for (const id of new Set([...Object.keys(local.chapters), ...Object.keys(remote.chapters)])) {
    const l = local.chapters[id] ?? EMPTY_CHAPTER;
    const r = remote.chapters[id] ?? EMPTY_CHAPTER;
    const challengePassed = l.challengePassed === true || r.challengePassed === true;
    const newerIsLocal = timeOf(l.updatedAt) >= timeOf(r.updatedAt);
    const challengeCode =
      (newerIsLocal ? l.challengeCode : r.challengeCode) ?? (newerIsLocal ? r.challengeCode : l.challengeCode);
    const challengePassedAt = latest(l.challengePassedAt ?? null, r.challengePassedAt ?? null);
    const gateBypassed =
      l.gateBypassed || r.gateBypassed
        ? (newerIsLocal ? l.gateBypassed : r.gateBypassed) ?? false
        : undefined;

    const merged: ChapterProgress = {
      status: mergeStatus(l, r),
      checklist: mergeTicks(l.checklist, r.checklist),
      notes: mergeText({ text: l.notes, at: l.updatedAt }, { text: r.notes, at: r.updatedAt }, ''),
      snippet: mergeText({ text: l.snippet, at: l.updatedAt }, { text: r.snippet, at: r.updatedAt }, '// '),
      updatedAt: latest(l.updatedAt, r.updatedAt),
    };
    if (challengePassed) merged.challengePassed = true;
    if (challengeCode !== undefined) merged.challengeCode = challengeCode;
    if (challengePassedAt !== null) merged.challengePassedAt = challengePassedAt;
    if (gateBypassed !== undefined) merged.gateBypassed = gateBypassed;
    chapters[id] = merged;
    const target = `Chương ${id}`;
    note(target, 'status', l.status, r.status, merged.status);
    note(target, 'checklist', countTicks(l.checklist), countTicks(r.checklist), countTicks(merged.checklist));
    note(target, 'notes', l.notes, r.notes, merged.notes);
    note(target, 'snippet', l.snippet, r.snippet, merged.snippet);
    note(
      target,
      'challenge',
      `${l.challengePassed ? 'pass' : 'todo'}${l.gateBypassed ? '/debt' : ''}`,
      `${r.challengePassed ? 'pass' : 'todo'}${r.gateBypassed ? '/debt' : ''}`,
      `${merged.challengePassed ? 'pass' : 'todo'}${merged.gateBypassed ? '/debt' : ''}`,
    );
  }

  const projects: ProgressPayload['projects'] = {};
  const emptyProject: ProjectProgress = { steps: {}, updatedAt: null };
  for (const id of new Set([...Object.keys(local.projects), ...Object.keys(remote.projects)])) {
    const l = local.projects[id] ?? emptyProject;
    const r = remote.projects[id] ?? emptyProject;
    const merged = { steps: mergeTicks(l.steps, r.steps), updatedAt: latest(l.updatedAt, r.updatedAt) };
    projects[id] = merged;
    note(`Dự án ${id}`, 'steps', countTicks(l.steps), countTicks(r.steps), countTicks(merged.steps));
  }

  const pomodoro = mergePomodoro(local.pomodoro, remote.pomodoro);
  note('Pomodoro', 'pomodoro', countSessions(local.pomodoro), countSessions(remote.pomodoro), countSessions(pomodoro));

  const mergeSprint = (l?: SprintConfig | null, r?: SprintConfig | null): SprintConfig | undefined => {
    if (!l && !r) return undefined;
    if (!l) return r ?? undefined;
    if (!r) return l;
    return timeOf(l.updatedAt) >= timeOf(r.updatedAt) ? l : r;
  };
  const sprint = mergeSprint(local.sprint, remote.sprint);
  const sprintLabel = (s?: SprintConfig | null) => (s ? `${s.startDate} (${s.durationDays}d)` : 'chưa bật');
  note('Sprint 7 ngày', 'sprint', sprintLabel(local.sprint), sprintLabel(remote.sprint), sprintLabel(sprint));

  const mergedPayload: ProgressPayload = {
    schemaVersion: 1,
    updatedAt: latest(local.updatedAt, remote.updatedAt),
    chapters,
    projects,
    pomodoro,
  };
  if (sprint) mergedPayload.sprint = sprint;

  return {
    merged: mergedPayload,
    changes,
  };
}
