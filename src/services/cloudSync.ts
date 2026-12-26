import type { CloudSnapshot, CloudStore, MergeReport, ProgressPayload, StorageAdapter, SyncMark, SyncResult } from '../types';
import { mergeProgress } from './merge';
import { createEmptyProgress, fingerprint, saveProgress } from './progress';

export const MARK_KEY = 'rust_tracker_cloud_mark_v1';

const TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;

export interface SyncDeps {
  storage: StorageAdapter;
  now: () => Date;
}

/** Hàm lấy bản local mới nhất: người dùng có thể vẫn đang gõ trong lúc chờ mạng. */
type GetLocal = () => ProgressPayload;

/** Lỗi đã có thông báo dành cho người dùng. */
export class SyncError extends Error {}

/** Phiên bản cũ đồng bộ qua Gist và có thể đã lưu PAT: xóa để không để sót bí mật không còn dùng. */
export function clearLegacyGistKeys(storage: StorageAdapter): void {
  storage.removeItem('rust_tracker_gist_cfg_v1');
  storage.removeItem('rust_tracker_gist_etag_v1');
}

export function loadSyncMark(uid: string, storage: StorageAdapter): SyncMark | null {
  try {
    const mark = JSON.parse(storage.getItem(MARK_KEY) ?? 'null') as Partial<SyncMark> | null;
    if (mark?.uid !== uid || typeof mark.revision !== 'number' || typeof mark.fingerprint !== 'string') return null;
    return { uid, revision: mark.revision, fingerprint: mark.fingerprint, syncedAt: String(mark.syncedAt ?? '') };
  } catch {
    return null;
  }
}

function saveSyncMark(uid: string, snapshot: CloudSnapshot, deps: SyncDeps): void {
  const mark: SyncMark = {
    uid,
    revision: snapshot.revision,
    fingerprint: fingerprint(snapshot.progress),
    syncedAt: deps.now().toISOString(),
  };
  try {
    deps.storage.setItem(MARK_KEY, JSON.stringify(mark));
  } catch {
    // Không ghi được mốc thì lần sau sẽ hỏi xác nhận, dữ liệu vẫn an toàn.
  }
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new SyncError('Máy chủ không phản hồi kịp.')), TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

function describe(error: unknown): string {
  if (error instanceof SyncError) return error.message;
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'permission-denied':
      return 'Tài khoản không có quyền đọc ghi dữ liệu. Kiểm tra Firestore Rules.';
    case 'unauthenticated':
      return 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục đồng bộ.';
    case 'resource-exhausted':
      return 'Đã hết hạn mức miễn phí của Firebase trong hôm nay.';
    case 'not-found':
      return 'Không tìm thấy cơ sở dữ liệu. Kiểm tra đã tạo Firestore chưa.';
    default:
      return 'Không kết nối được máy chủ (lỗi mạng).';
  }
}

/**
 * Một lần đồng bộ hai chiều. So với mốc lần trước để biết bên nào đã đổi:
 * chỉ máy này đổi thì đẩy lên, chỉ tài khoản đổi thì tải về, cả hai cùng đổi thì hỏi người dùng.
 */
export async function syncProgress(getLocal: GetLocal, uid: string, store: CloudStore, deps: SyncDeps): Promise<SyncResult> {
  saveProgress(getLocal(), deps.storage);
  try {
    const empty = fingerprint(createEmptyProgress());
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const remote = await withTimeout(store.read());
      const local = getLocal();
      const localPrint = fingerprint(local);
      const mark = loadSyncMark(uid, deps.storage);

      if (remote) {
        const remotePrint = fingerprint(remote.progress);
        if (remotePrint === localPrint) {
          saveSyncMark(uid, remote, deps);
          return { status: 'unchanged', progress: local, message: 'Mọi thứ đã được đồng bộ.' };
        }
        const remoteChanged = mark ? mark.revision !== remote.revision : remotePrint !== empty;
        const localChanged = mark ? mark.fingerprint !== localPrint : localPrint !== empty;
        if (remoteChanged && localChanged) {
          return {
            status: 'conflict',
            progress: local,
            message: 'Tài khoản có thay đổi từ máy khác. Hãy xem bản gộp trước khi ghi đè.',
            report: { ...mergeProgress(local, remote.progress), remote },
          };
        }
        if (remoteChanged) {
          saveProgress(remote.progress, deps.storage);
          saveSyncMark(uid, remote, deps);
          return { status: 'pulled', progress: remote.progress, message: 'Đã tải tiến độ mới từ tài khoản.' };
        }
      }

      const revision = await withTimeout(store.write(local, remote?.revision ?? null));
      if (revision !== null) {
        saveSyncMark(uid, { revision, progress: local }, deps);
        return { status: 'pushed', progress: local, message: 'Đã lưu tiến độ lên tài khoản.' };
      }
      // Máy khác vừa ghi xen vào giữa lúc đọc và ghi: đọc lại rồi xét từ đầu.
    }
    throw new SyncError('Máy khác đang ghi liên tục nên chưa đồng bộ được.');
  } catch (error) {
    return { status: 'warning', progress: getLocal(), message: `${describe(error)} Tiến độ vẫn được lưu trên máy này.` };
  }
}

/**
 * Người dùng đã xác nhận bản gộp: lưu local và ghi nhận đúng bản trên tài khoản mà họ đã xem.
 * Gọi syncProgress ngay sau đó; nếu tài khoản lại đổi thì sẽ hỏi lại chứ không ghi đè.
 */
export function acceptMerge(report: MergeReport, getLocal: GetLocal, uid: string, deps: SyncDeps): ProgressPayload {
  const { merged } = mergeProgress(getLocal(), report.remote.progress);
  saveProgress(merged, deps.storage);
  saveSyncMark(uid, report.remote, deps);
  return merged;
}
