import type {
  ChapterProgress,
  ChapterStatus,
  ConflictReason,
  GistConfig,
  GistSnapshot,
  GistSyncMark,
  MergeChange,
  MergeOutcome,
  MergeReport,
  PomodoroState,
  ProgressPayload,
  ProjectProgress,
  StorageAdapter,
  SyncResult,
} from '../types';
import {
  EMPTY_CHAPTER,
  createEmptyProgress,
  fingerprint,
  normalizeProgress,
  saveProgress,
  timeOf,
} from './progress';

export const CONFIG_KEY = 'rust_tracker_gist_cfg_v1';
export const ETAG_KEY = 'rust_tracker_gist_etag_v1';
export const GIST_FILE = 'rust-progress.json';

const API = 'https://api.github.com/gists';
const RAW_HOST = 'https://gist.githubusercontent.com/';
const TIMEOUT_MS = 15_000;

export interface SyncDeps {
  storage: StorageAdapter;
  fetchFn: (url: string, init?: RequestInit) => Promise<Response>;
  now: () => Date;
}

/** Hàm lấy bản local mới nhất: người dùng có thể vẫn đang gõ trong lúc chờ mạng. */
type GetLocal = () => ProgressPayload;

// ---- Merge ----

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
    const merged: ChapterProgress = {
      status: mergeStatus(l, r),
      checklist: mergeTicks(l.checklist, r.checklist),
      notes: mergeText({ text: l.notes, at: l.updatedAt }, { text: r.notes, at: r.updatedAt }, ''),
      snippet: mergeText({ text: l.snippet, at: l.updatedAt }, { text: r.snippet, at: r.updatedAt }, '// '),
      updatedAt: latest(l.updatedAt, r.updatedAt),
    };
    chapters[id] = merged;
    const target = `Chương ${id}`;
    note(target, 'status', l.status, r.status, merged.status);
    note(target, 'checklist', countTicks(l.checklist), countTicks(r.checklist), countTicks(merged.checklist));
    note(target, 'notes', l.notes, r.notes, merged.notes);
    note(target, 'snippet', l.snippet, r.snippet, merged.snippet);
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

  return {
    merged: { schemaVersion: 1, updatedAt: latest(local.updatedAt, remote.updatedAt), chapters, projects, pomodoro },
    changes,
  };
}

// ---- Cấu hình và mốc đồng bộ ----

export function normalizeEtag(header: string | null): string | null {
  return header?.trim().replace(/^W\//, '').replace(/^"|"$/g, '') || null;
}

/** Nhận Gist ID hoặc URL gist, trả về '' nếu không nhận ra. */
export function parseGistId(input: string): string {
  return /^(?:https:\/\/gist\.github\.com\/(?:[\w-]+\/)?)?([0-9a-f]{20,40})(?:[/#?].*)?$/i.exec(input.trim())?.[1] ?? '';
}

function readJson(key: string, storage: StorageAdapter): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function writeJson(key: string, value: unknown, storage: StorageAdapter): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Không ghi được mốc thì lần sync sau sẽ hỏi xác nhận, dữ liệu vẫn an toàn.
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export function loadConfig(storage: StorageAdapter): GistConfig {
  const raw = readJson(CONFIG_KEY, storage);
  return { token: text(raw['token']), gistId: text(raw['gistId']), autoSync: raw['autoSync'] !== false };
}

export function saveConfig(config: GistConfig, storage: StorageAdapter): void {
  writeJson(CONFIG_KEY, config, storage);
}

export function loadSyncMark(gistId: string, storage: StorageAdapter): GistSyncMark | null {
  const raw = readJson(ETAG_KEY, storage);
  if (!gistId || raw['gistId'] !== gistId || typeof raw['fingerprint'] !== 'string') return null;
  return { gistId, etag: text(raw['etag']) || null, fingerprint: raw['fingerprint'], syncedAt: text(raw['syncedAt']) };
}

function saveSyncMark(gistId: string, etag: string | null, progress: ProgressPayload, deps: SyncDeps): void {
  const mark: GistSyncMark = { gistId, etag, fingerprint: fingerprint(progress), syncedAt: deps.now().toISOString() };
  writeJson(ETAG_KEY, mark, deps.storage);
}

// ---- Gọi GitHub ----

/** Lỗi đã có thông báo dành cho người dùng. */
class SyncError extends Error {}

interface GistResponse {
  id?: string;
  message?: string;
  files?: Record<string, { content?: string; truncated?: boolean; raw_url?: string } | null>;
}

function request(url: string, init: RequestInit, token: string, deps: SyncDeps): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/vnd.github+json');
  headers.set('X-GitHub-Api-Version', '2022-11-28');
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  // no-store: GitHub cho cache 60 giây, đọc phải bản cũ sẽ làm hỏng kiểm tra conflict.
  return deps.fetchFn(url, { ...init, headers, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
}

function httpError(response: Response): SyncError {
  const { status } = response;
  if (status === 401) return new SyncError('GitHub từ chối PAT (401). Token sai, hết hạn hoặc đã bị thu hồi.');
  if (status === 403 || status === 429) {
    return new SyncError(`GitHub từ chối yêu cầu (${status}): PAT thiếu quyền gist hoặc đã chạm giới hạn số lần gọi.`);
  }
  if (status === 404) return new SyncError('Không tìm thấy Gist (404). Kiểm tra Gist ID và quyền gist của PAT.');
  return new SyncError(`GitHub trả về lỗi HTTP ${status}. Hãy thử lại sau.`);
}

async function readRemote(config: GistConfig, deps: SyncDeps): Promise<GistSnapshot> {
  const response = await request(`${API}/${encodeURIComponent(config.gistId)}`, {}, config.token, deps);
  if (!response.ok) throw httpError(response);
  const etag = normalizeEtag(response.headers.get('ETag'));
  const file = ((await response.json()) as GistResponse).files?.[GIST_FILE];
  if (!file) return { gistId: config.gistId, etag, progress: null };

  let content = file.content ?? '';
  if (file.truncated) {
    if (!file.raw_url?.startsWith(RAW_HOST)) throw new SyncError('Gist quá lớn và không có đường dẫn tải đầy đủ.');
    // Không gửi PAT: raw_url nằm ở host khác và đã chứa mã bí mật của gist.
    const raw = await deps.fetchFn(file.raw_url, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!raw.ok) throw httpError(raw);
    content = await raw.text();
  }
  try {
    return { gistId: config.gistId, etag, progress: normalizeProgress(JSON.parse(content)) };
  } catch {
    throw new SyncError(`File ${GIST_FILE} trên Gist không đọc được nên đã dừng để tránh ghi đè. Hãy sửa file hoặc tạo Gist mới.`);
  }
}

function gistBody(progress: ProgressPayload): { files: Record<string, { content: string }> } {
  return { files: { [GIST_FILE]: { content: JSON.stringify(progress, null, 2) } } };
}

/** Lưu local trước, rồi mới chạy phần mạng; mọi lỗi đều thành warning chứ không ném ra UI. */
async function localFirst(
  getLocal: GetLocal,
  missing: string | null,
  deps: SyncDeps,
  run: () => Promise<SyncResult>,
): Promise<SyncResult> {
  saveProgress(getLocal(), deps.storage);
  if (missing) return { status: 'warning', progress: getLocal(), message: missing };
  try {
    return await run();
  } catch (error) {
    const message =
      error instanceof SyncError
        ? error.message
        : 'Không kết nối được GitHub (lỗi mạng, CORS hoặc quá thời gian chờ).';
    return { status: 'warning', progress: getLocal(), message: `${message} Tiến độ vẫn được lưu trên máy này.` };
  }
}

function missingConfig(config: GistConfig): string | null {
  if (!config.token) return 'Chưa có PAT nên chỉ lưu trên máy này.';
  if (!config.gistId) return 'Chưa có Gist ID nên chỉ lưu trên máy này.';
  return null;
}

function conflict(
  reason: ConflictReason,
  local: ProgressPayload,
  remote: GistSnapshot & { progress: ProgressPayload },
): SyncResult {
  return {
    status: 'conflict',
    progress: local,
    message: 'Gist có thay đổi từ nơi khác. Hãy xem bản gộp trước khi ghi đè.',
    report: { ...mergeProgress(local, remote.progress), reason, remote },
  };
}

function hasProgress(remote: GistSnapshot): remote is GistSnapshot & { progress: ProgressPayload } {
  return remote.progress !== null;
}

export function createGist(getLocal: GetLocal, token: string, deps: SyncDeps): Promise<SyncResult> {
  return localFirst(getLocal, token ? null : 'Cần nhập PAT trước khi tạo Gist.', deps, async () => {
    const local = getLocal();
    const body = { description: 'Personal Rust Learning Tracker', public: false, ...gistBody(local) };
    const response = await request(API, { method: 'POST', body: JSON.stringify(body) }, token, deps);
    if (!response.ok) throw httpError(response);
    const { id } = (await response.json()) as GistResponse;
    if (!id) throw new SyncError('GitHub không trả về Gist ID.');
    saveSyncMark(id, normalizeEtag(response.headers.get('ETag')), local, deps);
    return { status: 'synced', progress: local, message: 'Đã tạo Secret Gist và đẩy tiến độ lên.', gistId: id };
  });
}

export function pushProgress(getLocal: GetLocal, config: GistConfig, deps: SyncDeps): Promise<SyncResult> {
  return localFirst(getLocal, missingConfig(config), deps, async () => {
    const { gistId } = config;
    const remote = await readRemote(config, deps);
    const local = getLocal();

    if (hasProgress(remote)) {
      const remotePrint = fingerprint(remote.progress);
      if (remotePrint === fingerprint(local)) {
        saveSyncMark(gistId, remote.etag, local, deps);
        return { status: 'unchanged', progress: local, message: 'Gist đã là bản mới nhất.', gistId };
      }
      // So nội dung chứ không chỉ ETag: ETag có thể đổi dù nội dung vẫn vậy.
      if (loadSyncMark(gistId, deps.storage)?.fingerprint !== remotePrint) {
        return conflict('remote-changed', local, remote);
      }
    }

    const patch = (headers: Record<string, string>) =>
      request(
        `${API}/${encodeURIComponent(gistId)}`,
        { method: 'PATCH', headers, body: JSON.stringify(gistBody(local)) },
        config.token,
        deps,
      );
    let response = await patch(remote.etag ? { 'If-Match': `"${remote.etag}"` } : {});
    if (response.status === 400 && remote.etag) {
      const { message } = (await response.json()) as GistResponse;
      if (!/conditional request/i.test(message ?? '')) throw httpError(response);
      // Endpoint không nhận If-Match: bước GET so nội dung ngay phía trên là lớp bảo vệ còn lại.
      response = await patch({});
    }
    if (response.status === 409 || response.status === 412) {
      const fresh = await readRemote(config, deps);
      if (hasProgress(fresh)) return conflict(`http-${response.status}`, getLocal(), fresh);
    }
    if (!response.ok) throw httpError(response);
    saveSyncMark(gistId, normalizeEtag(response.headers.get('ETag')), local, deps);
    return { status: 'synced', progress: local, message: 'Đã đẩy tiến độ lên Gist.', gistId };
  });
}

export function pullProgress(getLocal: GetLocal, config: GistConfig, deps: SyncDeps): Promise<SyncResult> {
  return localFirst(getLocal, missingConfig(config), deps, async () => {
    const { gistId } = config;
    const remote = await readRemote(config, deps);
    if (!hasProgress(remote)) throw new SyncError(`Gist chưa có file ${GIST_FILE}. Hãy bấm Push để tạo.`);

    const local = getLocal();
    const localPrint = fingerprint(local);
    const remotePrint = fingerprint(remote.progress);
    const basePrint = loadSyncMark(gistId, deps.storage)?.fingerprint;

    if (remotePrint === localPrint || remotePrint === basePrint) {
      saveSyncMark(gistId, remote.etag, remote.progress, deps);
      return { status: 'unchanged', progress: local, message: 'Gist không có gì mới.', gistId };
    }
    // Máy này chưa sửa gì kể từ lần sync trước (hoặc còn trống): lấy thẳng bản remote.
    if (localPrint === basePrint || localPrint === fingerprint(createEmptyProgress())) {
      saveProgress(remote.progress, deps.storage);
      saveSyncMark(gistId, remote.etag, remote.progress, deps);
      return { status: 'synced', progress: remote.progress, message: 'Đã tải tiến độ mới từ Gist.', gistId };
    }
    return conflict('diverged', local, remote);
  });
}

/**
 * Người dùng đã xác nhận bản gộp: lưu local và ghi nhận đúng bản remote họ đã xem.
 * Gọi pushProgress ngay sau đó; nếu remote lại đổi, push sẽ báo conflict mới thay vì ghi đè.
 */
export function acceptMerge(report: MergeReport, getLocal: GetLocal, deps: SyncDeps): ProgressPayload {
  const { merged } = mergeProgress(getLocal(), report.remote.progress);
  saveProgress(merged, deps.storage);
  saveSyncMark(report.remote.gistId, report.remote.etag, report.remote.progress, deps);
  return merged;
}
