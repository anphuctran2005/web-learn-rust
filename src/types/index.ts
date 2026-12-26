export type ChapterStatus = 'todo' | 'doing' | 'done';

export interface CompilerTrap {
  /** Mã lỗi rustc, ví dụ "E0382". Bỏ trống nếu là warning hoặc lỗi lúc chạy. */
  code?: string;
  title: string;
  detail: string;
}

export interface BookLink {
  label: string;
  url: string;
}

export interface Chapter {
  id: number;
  title: string;
  /** Trang chính trong The Rust Book. */
  url: string;
  /** Vị trí trong mục lục sách hiện hành (có thể lệch id từ chương 17 trở đi). */
  bookRef: string;
  focus: string;
  objectives: string[];
  traps: CompilerTrap[];
  tips: string[];
  rustlingsTopics: string[];
  extraLinks: BookLink[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  url?: string;
}

export interface Milestone {
  id: string;
  title: string;
  goal: string;
  chapterIds: number[];
  projectIds: string[];
  weeks: WeekPlan[];
}

export interface WeekPlan {
  week: number;
  title: string;
  chapterIds: number[];
  projectId?: string;
}

export interface ProjectStep {
  id: string;
  title: string;
  detail: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  crates: string[];
  chapterIds: number[];
  steps: ProjectStep[];
}

export interface ChapterProgress {
  status: ChapterStatus;
  checklist: Record<string, boolean>;
  notes: string;
  snippet: string;
  /** ISO timestamp của lần sửa cuối, null nếu chưa từng đụng tới. */
  updatedAt: string | null;
}

export interface ProjectProgress {
  steps: Record<string, boolean>;
  updatedAt: string | null;
}

export interface PomodoroState {
  /** Số phiên tập trung hoàn thành theo ngày địa phương, khóa YYYY-MM-DD. */
  completedSessions: Record<string, number>;
  /** Các ngày có hoạt động học (dùng để tính streak). */
  activeDays: string[];
  lastActiveDate: string | null;
}

export interface ProgressPayload {
  schemaVersion: 1;
  updatedAt: string | null;
  chapters: Record<string, ChapterProgress>;
  projects: Record<string, ProjectProgress>;
  pomodoro: PomodoroState;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface GistConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
}

/** Mốc đồng bộ gần nhất, lưu ở rust_tracker_gist_etag_v1. */
export interface GistSyncMark {
  gistId: string;
  etag: string | null;
  /** Dấu vân tay nội dung: phân biệt "ETag đổi" với "nội dung thật sự đổi". */
  fingerprint: string;
  syncedAt: string;
}

/** Trạng thái Gist đọc được tại một thời điểm. */
export interface GistSnapshot {
  gistId: string;
  etag: string | null;
  /** null khi Gist chưa có file rust-progress.json. */
  progress: ProgressPayload | null;
}

export type MergeField = 'status' | 'checklist' | 'notes' | 'snippet' | 'steps' | 'pomodoro';

export interface MergeChange {
  target: string;
  field: MergeField;
  local: string;
  remote: string;
  resolved: string;
}

export interface MergeOutcome {
  merged: ProgressPayload;
  changes: MergeChange[];
}

export type ConflictReason = 'http-409' | 'http-412' | 'remote-changed' | 'diverged';

export interface MergeReport extends MergeOutcome {
  reason: ConflictReason;
  remote: GistSnapshot & { progress: ProgressPayload };
}

export type SyncResult =
  | { status: 'synced' | 'unchanged'; progress: ProgressPayload; message: string; gistId: string }
  | { status: 'conflict'; progress: ProgressPayload; message: string; report: MergeReport }
  | { status: 'warning'; progress: ProgressPayload; message: string };
