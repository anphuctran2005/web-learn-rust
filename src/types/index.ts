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
  /** Đã vượt qua bài code thực hành trong Code Arena chưa. */
  challengePassed?: boolean;
  /** Đoạn code đang làm dở hoặc đã pass trong Code Arena. */
  challengeCode?: string;
  /** Thời điểm pass Code Arena lần đầu. */
  challengePassedAt?: string | null;
  /** true nếu người học chọn "Tạm vượt (Ghi nợ bản chất)" khi chưa đủ điều kiện Hard Gate. */
  gateBypassed?: boolean;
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

export interface SprintConfig {
  /** Ngày bắt đầu sprint theo giờ địa phương (YYYY-MM-DD). */
  startDate: string;
  /** Tổng số ngày của sprint (mặc định 7). */
  durationDays: number;
  /** Mục tiêu số giờ học mỗi ngày (mặc định 3). */
  dailyHours: number;
  /** ISO timestamp lần chỉnh gần nhất (dùng để merge khi sync). */
  updatedAt: string | null;
}

export interface ProgressPayload {
  schemaVersion: 1;
  updatedAt: string | null;
  chapters: Record<string, ChapterProgress>;
  projects: Record<string, ProjectProgress>;
  pomodoro: PomodoroState;
  sprint?: SprintConfig | null;
}

export type ChallengeKind = 'fix_compiler' | 'essence' | 'ai_review';

export interface ChapterChallenge {
  id: string;
  chapterId: number;
  kind: ChallengeKind;
  title: string;
  prompt: string;
  aiReviewFocus: string;
  starterCode: string;
  /** Phần kiểm chứng ghép sau code người học trước khi gửi tới rustc. */
  testHarness: string;
  /** Chạy ở chế độ `cargo test` (`#[test]`) thay vì `fn main()`. */
  runAsTests?: boolean;
  hint: string;
}

export interface TheorySection {
  heading: string;
  essence: string;
  code?: string;
  keyTakeaway: string;
}

export interface ChapterTheory {
  chapterId: number;
  summary: string;
  mentalModel: string;
  sections: TheorySection[];
}

export interface GateStatus {
  canComplete: boolean;
  checklistDone: boolean;
  checklistTicked: number;
  checklistTotal: number;
  challengeDone: boolean;
  notesDone: boolean;
  notesLength: number;
  notesRequired: number;
  missing: string[];
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Mốc đồng bộ gần nhất với một tài khoản. */
export interface SyncMark {
  uid: string;
  revision: number;
  /** Dấu vân tay nội dung lúc đồng bộ, để biết máy này đã sửa gì từ đó chưa. */
  fingerprint: string;
  syncedAt: string;
}

/** Bản tiến độ trên tài khoản tại một thời điểm. */
export interface CloudSnapshot {
  revision: number;
  progress: ProgressPayload;
}

export interface CloudStore {
  read(): Promise<CloudSnapshot | null>;
  /** Chỉ ghi khi revision trên máy chủ còn đúng bằng expected; trả revision mới, hoặc null nếu đã đổi. */
  write(progress: ProgressPayload, expected: number | null): Promise<number | null>;
}

export type MergeField = 'status' | 'checklist' | 'notes' | 'snippet' | 'challenge' | 'steps' | 'pomodoro' | 'sprint';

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

export interface MergeReport extends MergeOutcome {
  remote: CloudSnapshot;
}

export type SyncResult =
  | { status: 'pushed' | 'pulled' | 'unchanged' | 'warning'; progress: ProgressPayload; message: string }
  | { status: 'conflict'; progress: ProgressPayload; message: string; report: MergeReport };
