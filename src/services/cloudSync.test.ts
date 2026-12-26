import { describe, expect, it } from 'vitest';
import type { ChapterProgress, CloudSnapshot, CloudStore, ProgressPayload, SyncResult } from '../types';
import { MARK_KEY, acceptMerge, clearLegacyGistKeys, loadSyncMark, syncProgress, type SyncDeps } from './cloudSync';
import { PROGRESS_KEY, createEmptyProgress, loadProgress } from './progress';
import { createMemoryStorage } from './storage';

const T1 = '2026-03-01T08:00:00.000Z';
const T2 = '2026-03-02T08:00:00.000Z';
const UID = 'user-1';

function withChapter(id: number, patch: Partial<ChapterProgress>, base = createEmptyProgress()): ProgressPayload {
  return { ...base, chapters: { ...base.chapters, [id]: { ...base.chapters[String(id)]!, ...patch } } };
}

/** Kho đám mây trong bộ nhớ, ghi theo kiểu so revision giống transaction của Firestore. */
function fakeCloud(initial: ProgressPayload | null = null) {
  const cloud = {
    doc: initial === null ? null : ({ revision: 1, progress: initial } as CloudSnapshot),
    writes: 0,
    beforeWrite: undefined as (() => void) | undefined,
    set(progress: ProgressPayload) {
      cloud.doc = { revision: (cloud.doc?.revision ?? 0) + 1, progress };
    },
  };
  const store: CloudStore = {
    read: async () => cloud.doc,
    write: async (progress, expected) => {
      const hook = cloud.beforeWrite;
      cloud.beforeWrite = undefined;
      hook?.();
      if ((cloud.doc?.revision ?? null) !== expected) return null;
      cloud.set(progress);
      cloud.writes += 1;
      return cloud.doc!.revision;
    },
  };
  return { cloud, store };
}

function device(store: CloudStore, initial = createEmptyProgress()) {
  const deps: SyncDeps = { storage: createMemoryStorage(), now: () => new Date(T2) };
  const self = {
    deps,
    local: initial,
    async sync(): Promise<SyncResult> {
      const result = await syncProgress(() => self.local, UID, store, deps);
      if (result.status === 'pulled') self.local = result.progress;
      return result;
    },
  };
  return self;
}

function expectConflict(result: SyncResult) {
  if (result.status !== 'conflict') throw new Error(`mong conflict, nhận ${result.status}`);
  return result.report;
}

describe('syncProgress', () => {
  it('tài khoản mới: đẩy tiến độ của máy lên', async () => {
    const { cloud, store } = fakeCloud();
    const a = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    expect((await a.sync()).status).toBe('pushed');
    expect(cloud.doc?.progress).toEqual(a.local);
    expect(loadSyncMark(UID, a.deps.storage)?.revision).toBe(1);
  });

  it('máy mới còn trống: nhận nguyên bản trên tài khoản', async () => {
    const remote = withChapter(5, { status: 'done', notes: 'n', updatedAt: T1 });
    const { cloud, store } = fakeCloud(remote);
    const b = device(store);
    expect(await b.sync()).toMatchObject({ status: 'pulled', progress: remote });
    expect(loadProgress(b.deps.storage).progress).toEqual(remote);
    expect(cloud.writes).toBe(0);
  });

  it('không có gì đổi: không ghi', async () => {
    const { cloud, store } = fakeCloud();
    const a = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    await a.sync();
    expect((await a.sync()).status).toBe('unchanged');
    expect(cloud.writes).toBe(1);
  });

  it('hai máy luân phiên sửa cùng một ghi chú: không hỏi, không gắn nhãn', async () => {
    const { store } = fakeCloud();
    const a = device(store, withChapter(1, { notes: 'v1', updatedAt: T1 }));
    const b = device(store);
    await a.sync();
    await b.sync();
    b.local = withChapter(1, { notes: 'v2', updatedAt: T2 }, b.local);
    expect((await b.sync()).status).toBe('pushed');
    expect((await a.sync()).status).toBe('pulled');
    expect(a.local.chapters['1']?.notes).toBe('v2');
  });

  it('hai bên cùng đổi: trả conflict kèm bản gộp, KHÔNG ghi và không đụng bản local', async () => {
    const { cloud, store } = fakeCloud();
    const a = device(store);
    await a.sync();
    const other = withChapter(5, { status: 'done', updatedAt: T1 });
    cloud.set(other);
    a.local = withChapter(6, { status: 'doing', updatedAt: T2 });
    const report = expectConflict(await a.sync());
    expect(report.merged.chapters['5']?.status).toBe('done');
    expect(report.merged.chapters['6']?.status).toBe('doing');
    expect(cloud.doc?.progress).toEqual(other);
    expect(loadProgress(a.deps.storage).progress).toEqual(a.local);
  });

  it('lần đầu đăng nhập trên máy đã có tiến độ khác: hỏi trước', async () => {
    const { cloud, store } = fakeCloud(withChapter(5, { status: 'done', updatedAt: T1 }));
    const b = device(store, withChapter(1, { status: 'done', updatedAt: T2 }));
    expectConflict(await b.sync());
    expect(cloud.writes).toBe(0);
  });

  it('tài khoản đang trống: không hỏi, đẩy luôn bản của máy', async () => {
    const { cloud, store } = fakeCloud(createEmptyProgress());
    const a = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    expect((await a.sync()).status).toBe('pushed');
    expect(cloud.doc?.progress).toEqual(a.local);
  });

  it('máy khác chen vào giữa lúc đọc và ghi: phát hiện được, không ghi đè', async () => {
    const { cloud, store } = fakeCloud();
    const a = device(store);
    await a.sync();
    a.local = withChapter(9, { status: 'done', updatedAt: T2 });
    cloud.beforeWrite = () => cloud.set(withChapter(8, { notes: 'từ máy khác', updatedAt: T1 }));
    const report = expectConflict(await a.sync());
    expect(report.merged.chapters['8']?.notes).toBe('từ máy khác');
    expect(report.merged.chapters['9']?.status).toBe('done');
    expect(cloud.writes).toBe(1);
  });

  it('mốc đồng bộ của tài khoản khác không được dùng lại', async () => {
    const { store } = fakeCloud();
    const a = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    await a.sync();
    expect(loadSyncMark('user-2', a.deps.storage)).toBeNull();
  });
});

describe('acceptMerge', () => {
  it('sau khi xác nhận: ghi bản gộp, gồm cả thay đổi local phát sinh thêm', async () => {
    const { cloud, store } = fakeCloud(withChapter(5, { status: 'done', updatedAt: T1 }));
    const b = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    const report = expectConflict(await b.sync());
    b.local = withChapter(6, { status: 'doing', updatedAt: T2 }, b.local);
    b.local = acceptMerge(report, () => b.local, UID, b.deps);
    expect((await b.sync()).status).toBe('pushed');
    const saved = cloud.doc!.progress.chapters;
    expect([saved['1']?.status, saved['5']?.status, saved['6']?.status]).toEqual(['done', 'done', 'doing']);
  });

  it('tài khoản lại đổi trong lúc chờ xác nhận: hỏi lại thay vì ghi đè', async () => {
    const { cloud, store } = fakeCloud(withChapter(5, { status: 'done', updatedAt: T1 }));
    const b = device(store, withChapter(1, { status: 'done', updatedAt: T1 }));
    const report = expectConflict(await b.sync());
    cloud.set(withChapter(7, { status: 'done', updatedAt: T2 }));
    b.local = acceptMerge(report, () => b.local, UID, b.deps);
    expectConflict(await b.sync());
    expect(cloud.writes).toBe(0);
  });
});

describe('fallback', () => {
  const local = withChapter(3, { notes: 'offline', updatedAt: T1 });

  it.each([
    [{ code: 'unavailable' }, /mạng/],
    [new TypeError('Failed to fetch'), /mạng/],
    [{ code: 'permission-denied' }, /quyền/],
    [{ code: 'unauthenticated' }, /[Đđ]ăng nhập/],
    [{ code: 'resource-exhausted' }, /hạn mức/],
  ])('lỗi %j: vẫn lưu local và trả warning rõ ràng', async (error, message) => {
    const a = device({ read: () => Promise.reject(error), write: () => Promise.reject(error) }, local);
    const result = await a.sync();
    expect(result).toMatchObject({ status: 'warning', progress: local });
    expect(result.message).toMatch(message);
    expect(loadProgress(a.deps.storage).progress).toEqual(local);
  });
});

describe('dọn cấu hình Gist cũ', () => {
  it('xóa PAT còn sót, giữ nguyên tiến độ', () => {
    const storage = createMemoryStorage({
      rust_tracker_gist_cfg_v1: '{"token":"x"}',
      rust_tracker_gist_etag_v1: '{}',
      [PROGRESS_KEY]: 'giữ',
      [MARK_KEY]: 'giữ',
    });
    clearLegacyGistKeys(storage);
    expect(storage.getItem('rust_tracker_gist_cfg_v1')).toBeNull();
    expect(storage.getItem('rust_tracker_gist_etag_v1')).toBeNull();
    expect([storage.getItem(PROGRESS_KEY), storage.getItem(MARK_KEY)]).toEqual(['giữ', 'giữ']);
  });
});
