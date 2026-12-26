import { CHAPTER_COUNT } from '../data/validateBook';
import type {
  ChapterProgress,
  ChapterStatus,
  PomodoroState,
  ProgressPayload,
  ProjectProgress,
  StorageAdapter,
} from '../types';

export const PROGRESS_KEY = 'rust_tracker_progress_v1';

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
  return {
    status: STATUSES.find((s) => s === c['status']) ?? 'todo',
    checklist: asTicks(c['checklist']),
    notes: asText(c['notes']),
    snippet: asText(c['snippet']),
    updatedAt: asIso(c['updatedAt']),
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
  return {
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
