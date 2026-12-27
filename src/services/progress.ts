import { chapterChecklist } from '../data/rustBook';
import { DEFAULT_DAILY_HOURS, SPRINT_DAYS, SPRINT_DURATION_DAYS } from '../data/sprint';
import { CHAPTER_COUNT } from '../data/validateBook';
import type {
  Chapter,
  ChapterProgress,
  ChapterStatus,
  GateStatus,
  PomodoroState,
  ProgressPayload,
  ProjectProgress,
  SprintConfig,
  StorageAdapter,
} from '../types';

export const PROGRESS_KEY = 'rust_tracker_progress_v1';
export const MIN_ESSENCE_NOTES_LENGTH = 40;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: readonly ChapterStatus[] = ['todo', 'doing', 'done'];
const CHAPTER_IDS = Array.from({ length: CHAPTER_COUNT }, (_, i) => i + 1);

export const EMPTY_CHAPTER: ChapterProgress = { status: 'todo', checklist: {}, notes: '', snippet: '', updatedAt: null };

export function createEmptyProgress(): ProgressPayload {
  return {
    schemaVersion: 1,
    updatedAt: null,
    chapters: Object.fromEntries(CHAPTER_IDS.map((id) => [String(id), { ...EMPTY_CHAPTER, checklist: {} }])),
    projects: {},
    pomodoro: { completedSessions: {}, activeDays: [], lastActiveDate: null },
  };
}

/** Ngày theo giờ địa phương (YYYY-MM-DD). Dùng UTC sẽ tính sai streak ở Việt Nam trước 7h sáng. */
export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function touch(progress: ProgressPayload, now: Date): ProgressPayload {
  const today = localDay(now);
  const { activeDays } = progress.pomodoro;
  return {
    ...progress,
    updatedAt: now.toISOString(),
    pomodoro: {
      ...progress.pomodoro,
      activeDays: activeDays.includes(today) ? activeDays : [...activeDays, today].sort(),
      lastActiveDate: today,
    },
  };
}

export function updateChapter(
  progress: ProgressPayload,
  id: number,
  patch: Partial<Omit<ChapterProgress, 'updatedAt'>>,
  now: Date,
): ProgressPayload {
  const current = progress.chapters[String(id)] ?? EMPTY_CHAPTER;
  const ticked = Object.values(patch.checklist ?? {}).some(Boolean);
  const next: ChapterProgress = {
    ...current,
    ...(ticked && current.status === 'todo' ? { status: 'doing' } : {}),
    ...patch,
    checklist: { ...current.checklist, ...patch.checklist },
    updatedAt: now.toISOString(),
  };
  return touch({ ...progress, chapters: { ...progress.chapters, [id]: next } }, now);
}

export function updateSprint(
  progress: ProgressPayload,
  sprint: Omit<SprintConfig, 'updatedAt'> | null,
  now: Date,
): ProgressPayload {
  return touch(
    {
      ...progress,
      sprint: sprint
        ? {
            startDate: sprint.startDate,
            durationDays: Math.max(1, Math.min(30, Math.round(sprint.durationDays || SPRINT_DURATION_DAYS))),
            dailyHours: Math.max(1, Math.min(16, Number(sprint.dailyHours || DEFAULT_DAILY_HOURS))),
            updatedAt: now.toISOString(),
          }
        : null,
    },
    now,
  );
}

export function evaluateChapterGate(chapter: Chapter, state: ChapterProgress): GateStatus {
  const items = chapterChecklist(chapter);
  const checklistTicked = items.filter((item) => state.checklist[item.id] === true).length;
  const checklistDone = items.length === 0 || checklistTicked === items.length;
  const challengeDone = state.challengePassed === true;
  const notesLength = state.notes.trim().length;
  const notesDone = notesLength >= MIN_ESSENCE_NOTES_LENGTH;

  const missing: string[] = [];
  if (!challengeDone) missing.push('Pass thử thách Code Arena bằng rustc thật');
  if (!notesDone) missing.push(`Viết giải thích bản chất tối thiểu ${MIN_ESSENCE_NOTES_LENGTH} ký tự (hiện có ${notesLength})`);
  if (!checklistDone) missing.push(`Hoàn thành checklist luyện tập (${checklistTicked}/${items.length})`);

  return {
    canComplete: checklistDone && challengeDone && notesDone,
    checklistDone,
    checklistTicked,
    checklistTotal: items.length,
    challengeDone,
    notesDone,
    notesLength,
    notesRequired: MIN_ESSENCE_NOTES_LENGTH,
    missing,
  };
}

export interface XpSummary {
  xp: number;
  level: number;
  rank: string;
  nextLevelXp: number;
  progressInLevel: number;
}

const RANKS = [
  'Cargo Rookie',
  'Borrow Fighter',
  'Ownership Architect',
  'Trait Tactician',
  'Lifetime Mage',
  'Concurrency Pilot',
  'Rustacean Sprint Master',
];

export function computeXp(progress: ProgressPayload): XpSummary {
  let xp = 0;
  for (const id of CHAPTER_IDS) {
    const c = progress.chapters[String(id)];
    if (!c) continue;
    if (c.challengePassed) xp += 150;
    if (c.status === 'done') xp += c.gateBypassed ? 40 : 200;
    if (c.notes.trim().length >= MIN_ESSENCE_NOTES_LENGTH) xp += 50;
  }
  for (const day of SPRINT_DAYS) {
    const allClean = day.chapterIds.every((id) => {
      const c = progress.chapters[String(id)];
      return c?.status === 'done' && !c.gateBypassed;
    });
    if (allClean) xp += 250;
  }
  const sessions = Object.values(progress.pomodoro.completedSessions).reduce((sum, n) => sum + n, 0);
  xp += sessions * 30;

  const step = 600;
  const level = Math.floor(xp / step) + 1;
  const rank = RANKS[Math.min(RANKS.length - 1, level - 1)] ?? 'Cargo Rookie';
  const progressInLevel = Math.round(((xp % step) / step) * 100);
  return { xp, level, rank, nextLevelXp: level * step, progressInLevel };
}

export function toggleProjectStep(progress: ProgressPayload, projectId: string, stepId: string, now: Date): ProgressPayload {
  const steps = progress.projects[projectId]?.steps ?? {};
  const next: ProjectProgress = { steps: { ...steps, [stepId]: !steps[stepId] }, updatedAt: now.toISOString() };
  return touch({ ...progress, projects: { ...progress.projects, [projectId]: next } }, now);
}

export function completePomodoro(progress: ProgressPayload, now: Date): ProgressPayload {
  const today = localDay(now);
  const { completedSessions } = progress.pomodoro;
  return touch(
    {
      ...progress,
      pomodoro: {
        ...progress.pomodoro,
        completedSessions: { ...completedSessions, [today]: (completedSessions[today] ?? 0) + 1 },
      },
    },
    now,
  );
}

export function countDone(progress: ProgressPayload, ids: readonly number[] = CHAPTER_IDS): number {
  return ids.filter((id) => progress.chapters[String(id)]?.status === 'done').length;
}

export function overallPercent(progress: ProgressPayload): number {
  return Math.round((countDone(progress) / CHAPTER_COUNT) * 100);
}

/** Chương "doing" sửa gần nhất, nếu không có thì chương chưa xong đầu tiên. */
export function nextChapterId(progress: ProgressPayload): number | null {
  const at = (id: number) => progress.chapters[String(id)] ?? EMPTY_CHAPTER;
  const doing = CHAPTER_IDS.filter((id) => at(id).status === 'doing').sort(
    (a, b) => timeOf(at(b).updatedAt) - timeOf(at(a).updatedAt),
  );
  return doing[0] ?? CHAPTER_IDS.find((id) => at(id).status !== 'done') ?? null;
}

export function currentStreak(activeDays: readonly string[], today: string): number {
  const days = new Set(activeDays);
  // Tính trên trưa UTC để không vướng giờ mùa hè.
  const cursor = new Date(`${today}T12:00:00Z`);
  const key = () => cursor.toISOString().slice(0, 10);
  const back = () => cursor.setUTCDate(cursor.getUTCDate() - 1);
  if (!days.has(key())) back();
  let streak = 0;
  while (days.has(key())) {
    streak += 1;
    back();
  }
  return streak;
}

export function timeOf(iso: string | null): number {
  const time = iso === null ? Number.NaN : Date.parse(iso);
  return Number.isNaN(time) ? 0 : time;
}

// ---- Kiểm tra dữ liệu từ bên ngoài (localStorage, file import, tài khoản) ----

type Dict = Record<string, unknown>;

const isDict = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value);
const asDict = (value: unknown): Dict => (isDict(value) ? value : {});
const asText = (value: unknown): string => (typeof value === 'string' ? value : '');
const asIso = (value: unknown): string | null =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;
const asTicks = (value: unknown): Record<string, boolean> =>
  Object.fromEntries(Object.entries(asDict(value)).filter((e): e is [string, boolean] => typeof e[1] === 'boolean'));

function normalizeChapter(raw: unknown): ChapterProgress {
  const c = asDict(raw);
  const base: ChapterProgress = {
    status: STATUSES.find((s) => s === c['status']) ?? 'todo',
    checklist: asTicks(c['checklist']),
    notes: asText(c['notes']),
    snippet: asText(c['snippet']),
    updatedAt: asIso(c['updatedAt']),
  };
  if (typeof c['challengePassed'] === 'boolean') base.challengePassed = c['challengePassed'];
  if (typeof c['challengeCode'] === 'string') base.challengeCode = c['challengeCode'];
  if (c['challengePassedAt'] === null || typeof c['challengePassedAt'] === 'string') {
    const at = asIso(c['challengePassedAt']);
    if (at !== null) base.challengePassedAt = at;
  }
  if (typeof c['gateBypassed'] === 'boolean') base.gateBypassed = c['gateBypassed'];
  return base;
}

function normalizeSprint(raw: unknown): SprintConfig | undefined {
  if (!isDict(raw)) return undefined;
  const startDate = raw['startDate'];
  if (typeof startDate !== 'string' || !DAY.test(startDate)) return undefined;
  const durationDays = typeof raw['durationDays'] === 'number' && Number.isFinite(raw['durationDays'])
    ? Math.max(1, Math.min(30, Math.round(raw['durationDays'])))
    : SPRINT_DURATION_DAYS;
  const dailyHours = typeof raw['dailyHours'] === 'number' && Number.isFinite(raw['dailyHours'])
    ? Math.max(1, Math.min(16, raw['dailyHours']))
    : DEFAULT_DAILY_HOURS;
  return {
    startDate,
    durationDays,
    dailyHours,
    updatedAt: asIso(raw['updatedAt']),
  };
}

function normalizePomodoro(raw: unknown): PomodoroState {
  const p = asDict(raw);
  const days = Array.isArray(p['activeDays']) ? p['activeDays'] : [];
  const last = p['lastActiveDate'];
  return {
    completedSessions: Object.fromEntries(
      Object.entries(asDict(p['completedSessions'])).filter(
        (e): e is [string, number] => DAY.test(e[0]) && Number.isInteger(e[1]) && (e[1] as number) > 0,
      ),
    ),
    activeDays: [...new Set(days.filter((d): d is string => typeof d === 'string' && DAY.test(d)))].sort(),
    lastActiveDate: typeof last === 'string' && DAY.test(last) ? last : null,
  };
}

/** Ném lỗi nếu không phải dữ liệu tiến độ v1, còn lại thì sửa các trường sai kiểu. */
export function normalizeProgress(raw: unknown): ProgressPayload {
  if (!isDict(raw) || raw['schemaVersion'] !== 1 || !isDict(raw['chapters'])) {
    throw new Error('Dữ liệu không phải tiến độ Rust Tracker phiên bản 1.');
  }
  const chapters = raw['chapters'];
  const sprint = normalizeSprint(raw['sprint']);
  const payload: ProgressPayload = {
    schemaVersion: 1,
    updatedAt: asIso(raw['updatedAt']),
    chapters: Object.fromEntries(CHAPTER_IDS.map((id) => [String(id), normalizeChapter(chapters[String(id)])])),
    projects: Object.fromEntries(
      Object.entries(asDict(raw['projects'])).map(([id, value]) => {
        const project = asDict(value);
        return [id, { steps: asTicks(project['steps']), updatedAt: asIso(project['updatedAt']) }];
      }),
    ),
    pomodoro: normalizePomodoro(raw['pomodoro']),
  };
  if (sprint) payload.sprint = sprint;
  return payload;
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!isDict(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(value[key])]),
  );
}

/** Dấu vân tay nội dung (cyrb53), không dùng cho mục đích bảo mật. */
export function fingerprint(progress: ProgressPayload): string {
  const text = JSON.stringify(canonical(progress));
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function saveProgress(progress: ProgressPayload, storage: StorageAdapter): boolean {
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function loadProgress(storage: StorageAdapter): { progress: ProgressPayload; warning: string | null } {
  const raw = storage.getItem(PROGRESS_KEY);
  if (raw === null) return { progress: createEmptyProgress(), warning: null };
  try {
    return { progress: normalizeProgress(JSON.parse(raw)), warning: null };
  } catch {
    const backupKey = `${PROGRESS_KEY}_corrupt`;
    try {
      storage.setItem(backupKey, raw);
    } catch {
      // Hết dung lượng: vẫn mở được app, chỉ là không giữ thêm được bản sao.
    }
    return {
      progress: createEmptyProgress(),
      warning: `Dữ liệu tiến độ trên máy bị hỏng. Bản gốc được giữ ở khóa ${backupKey}, hãy khôi phục từ tài khoản hoặc file JSON.`,
    };
  }
}
