import { describe, expect, it, vi } from 'vitest';
import type { ChapterProgress, GistConfig, ProgressPayload, StorageAdapter } from '../types';
import {
  CONFIG_KEY,
  ETAG_KEY,
  GIST_FILE,
  acceptMerge,
  createGist,
  loadConfig,
  loadSyncMark,
  mergeProgress,
  normalizeEtag,
  parseGistId,
  pullProgress,
  pushProgress,
  saveConfig,
  type SyncDeps,
} from './gistSync';
import { PROGRESS_KEY, createEmptyProgress, loadProgress, updateChapter } from './progress';
import { createMemoryStorage } from './storage';

const T1 = '2026-03-01T08:00:00.000Z';
const T2 = '2026-03-02T08:00:00.000Z';
const GIST_ID = 'abcdef0123456789abcdef0123456789';
const CONFIG: GistConfig = { token: 'ghp_test', gistId: GIST_ID, autoSync: true };

function withChapter(id: number, patch: Partial<ChapterProgress>, base = createEmptyProgress()): ProgressPayload {
  const current = base.chapters[String(id)]!;
  return { ...base, chapters: { ...base.chapters, [id]: { ...current, ...patch } } };
}

/** Máy chủ Gist giả lập trong bộ nhớ: ETag đổi theo mỗi lần ghi, có thể ép lỗi từng PATCH. */
function fakeGitHub(initial: ProgressPayload | string | null) {
  const server = {
    content: initial === null ? null : typeof initial === 'string' ? initial : JSON.stringify(initial),
    version: 1,
    patchFailures: [] as { status: number; message: string }[],
    onPatch: undefined as (() => void) | undefined,
    requests: [] as { method: string; url: string; headers: Headers; body: string | null }[],
    set(progress: ProgressPayload) {
      server.content = JSON.stringify(progress);
      server.version += 1;
    },
    stored(): ProgressPayload {
      return JSON.parse(server.content ?? 'null') as ProgressPayload;
    },
    patches: () => server.requests.filter((r) => r.method === 'PATCH'),
  };
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ETag: `W/"v${server.version}"` } });
  const fetchFn = vi.fn(async (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? init.body : null;
    server.requests.push({ method, url: String(url), headers: new Headers(init?.headers), body });
    if (method === 'PATCH') {
      server.onPatch?.();
      const failure = server.patchFailures.shift();
      if (failure) return reply(failure.status, { message: failure.message });
    }
    if (method !== 'GET') {
      const parsed = JSON.parse(body ?? '{}') as { files: Record<string, { content: string }> };
      server.content = parsed.files[GIST_FILE]!.content;
      server.version += 1;
    }
    const files = server.content === null ? {} : { [GIST_FILE]: { content: server.content, truncated: false } };
    return reply(method === 'POST' ? 201 : 200, { id: GIST_ID, files });
  });
  return { server, fetchFn };
}

function deps(fetchFn: SyncDeps['fetchFn'], storage: StorageAdapter = createMemoryStorage()): SyncDeps {
  return { storage, fetchFn, now: () => new Date(T2) };
}

describe('mergeProgress', () => {
  it('status: updatedAt mới hơn thắng, kể cả khi lùi từ done về doing', () => {
    const local = withChapter(4, { status: 'done', updatedAt: T1 });
    const remote = withChapter(4, { status: 'doing', updatedAt: T2 });
    const { merged } = mergeProgress(local, remote);
    expect(merged.chapters['4']).toMatchObject({ status: 'doing', updatedAt: T2 });
    expect(mergeProgress(remote, local).merged.chapters['4']?.status).toBe('doing');
  });

  it.each([
    ['done', 'doing', 'done'],
    ['todo', 'doing', 'doing'],
    ['todo', 'done', 'done'],
  ] as const)('status: timestamp bằng nhau, %s vs %s -> %s', (a, b, expected) => {
    const left = withChapter(4, { status: a, updatedAt: T1 });
    const right = withChapter(4, { status: b, updatedAt: T1 });
    expect(mergeProgress(left, right).merged.chapters['4']?.status).toBe(expected);
    expect(mergeProgress(right, left).merged.chapters['4']?.status).toBe(expected);
  });

  it('các chương được merge độc lập', () => {
    const local = withChapter(1, { status: 'done', updatedAt: T2 });
    const remote = withChapter(2, { status: 'done', updatedAt: T1 });
    const { merged } = mergeProgress(local, remote);
    expect([merged.chapters['1']?.status, merged.chapters['2']?.status]).toEqual(['done', 'done']);
  });

  it('checklist: union theo OR, true thắng false', () => {
    const local = withChapter(3, { checklist: { a: true, b: false }, updatedAt: T1 });
    const remote = withChapter(3, { checklist: { a: false, b: true, c: true }, updatedAt: T2 });
    expect(mergeProgress(local, remote).merged.chapters['3']?.checklist).toEqual({ a: true, b: true, c: true });
  });

  it('project steps: union theo OR', () => {
    const local = { ...createEmptyProgress(), projects: { p: { steps: { x: true, y: false }, updatedAt: T1 } } };
    const remote = { ...createEmptyProgress(), projects: { p: { steps: { x: false, y: true }, updatedAt: T2 } } };
    expect(mergeProgress(local, remote).merged.projects['p']).toEqual({ steps: { x: true, y: true }, updatedAt: T2 });
  });

  it('notes khác nhau: giữ cả hai kèm nhãn và timestamp', () => {
    const local = withChapter(4, { notes: 'move xảy ra khi gán', updatedAt: T1 });
    const remote = withChapter(4, { notes: '&mut là độc quyền', updatedAt: T2 });
    const notes = mergeProgress(local, remote).merged.chapters['4']!.notes;
    expect(notes).toContain(`[local] ${T1}\nmove xảy ra khi gán`);
    expect(notes).toContain(`[remote] ${T2}\n&mut là độc quyền`);
  });

  it('notes: một bên rỗng thì lấy bên còn lại, giống nhau thì không gắn nhãn', () => {
    const filled = withChapter(4, { notes: 'abc', updatedAt: T1 });
    const empty = withChapter(4, { notes: '', updatedAt: T2 });
    expect(mergeProgress(empty, filled).merged.chapters['4']?.notes).toBe('abc');
    expect(mergeProgress(filled, empty).merged.chapters['4']?.notes).toBe('abc');
    expect(mergeProgress(filled, filled).merged.chapters['4']?.notes).toBe('abc');
  });

  it('snippet cũng được giữ cả hai bản', () => {
    const local = withChapter(4, { snippet: 'let a = 1;', updatedAt: T1 });
    const remote = withChapter(4, { snippet: 'let b = 2;', updatedAt: T1 });
    const snippet = mergeProgress(local, remote).merged.chapters['4']!.snippet;
    expect(snippet).toContain('let a = 1;');
    expect(snippet).toContain('let b = 2;');
  });

  it('merge lại với bản đã merge không lồng thêm nhãn', () => {
    const local = withChapter(4, { notes: 'A', snippet: 'a', updatedAt: T1 });
    const remote = withChapter(4, { notes: 'B', snippet: 'b', updatedAt: T2 });
    const once = mergeProgress(local, remote).merged;
    expect(mergeProgress(local, once).merged).toEqual(once);
    expect(mergeProgress(once, remote).merged).toEqual(once);
  });

  it('pomodoro: max theo ngày, giữ lastActiveDate mới nhất, gộp ngày hoạt động', () => {
    const local: ProgressPayload = {
      ...createEmptyProgress(),
      pomodoro: { completedSessions: { '2026-03-01': 4, '2026-03-02': 1 }, activeDays: ['2026-03-01', '2026-03-02'], lastActiveDate: '2026-03-02' },
    };
    const remote: ProgressPayload = {
      ...createEmptyProgress(),
      pomodoro: { completedSessions: { '2026-03-01': 2, '2026-03-03': 3 }, activeDays: ['2026-03-01', '2026-03-03'], lastActiveDate: '2026-03-03' },
    };
    expect(mergeProgress(local, remote).merged.pomodoro).toEqual({
      completedSessions: { '2026-03-01': 4, '2026-03-02': 1, '2026-03-03': 3 },
      activeDays: ['2026-03-01', '2026-03-02', '2026-03-03'],
      lastActiveDate: '2026-03-03',
    });
  });

  it('báo cáo liệt kê đúng chỗ khác nhau', () => {
    const local = withChapter(4, { status: 'done', updatedAt: T1 });
    const remote = withChapter(4, { status: 'doing', updatedAt: T2 });
    expect(mergeProgress(local, remote).changes).toEqual([
      { target: 'Chương 4', field: 'status', local: 'done', remote: 'doing', resolved: 'doing' },
    ]);
    expect(mergeProgress(local, local).changes).toEqual([]);
  });
});

describe('cấu hình', () => {
  it('chuẩn hóa ETag: bỏ W/ và dấu ngoặc kép', () => {
    expect(normalizeEtag('W/"abc"')).toBe('abc');
    expect(normalizeEtag('"abc"')).toBe('abc');
    expect(normalizeEtag(null)).toBeNull();
  });
  it('nhận Gist ID hoặc URL gist, từ chối chuỗi lạ', () => {
    expect(parseGistId(` ${GIST_ID} `)).toBe(GIST_ID);
    expect(parseGistId(`https://gist.github.com/someone/${GIST_ID}#file-x`)).toBe(GIST_ID);
    expect(parseGistId('../user')).toBe('');
  });
  it('lưu và đọc lại config, tách khỏi khóa tiến độ', () => {
    const storage = createMemoryStorage();
    saveConfig(CONFIG, storage);
    expect(loadConfig(storage)).toEqual(CONFIG);
    expect(storage.getItem(CONFIG_KEY)).toContain('ghp_test');
    expect(storage.getItem(PROGRESS_KEY)).toBeNull();
  });
  it('mốc ETag chỉ có hiệu lực với đúng gistId', async () => {
    const { fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    await pushProgress(() => createEmptyProgress(), CONFIG, d);
    expect(loadSyncMark(GIST_ID, d.storage)?.etag).toBe('v2');
    expect(loadSyncMark('khac', d.storage)).toBeNull();
    expect(d.storage.getItem(ETAG_KEY)).not.toBeNull();
  });
});

describe('createGist', () => {
  it('tạo gist secret chứa rust-progress.json và lưu ETag', async () => {
    const { server, fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    const local = withChapter(1, { status: 'done', updatedAt: T1 });
    const result = await createGist(() => local, 'ghp_test', d);
    expect(result).toMatchObject({ status: 'synced', gistId: GIST_ID });
    expect(JSON.parse(server.requests[0]!.body!)).toMatchObject({ public: false });
    expect(server.stored()).toEqual(local);
    expect(loadSyncMark(GIST_ID, d.storage)?.etag).toBe('v2');
  });
});

describe('pushProgress', () => {
  it('push kèm If-Match là ETag mới nhất khi remote chưa đổi', async () => {
    const { server, fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    await pushProgress(() => createEmptyProgress(), CONFIG, d);
    const local = withChapter(2, { status: 'done', updatedAt: T1 });
    const result = await pushProgress(() => local, CONFIG, d);
    expect(result.status).toBe('synced');
    expect(server.patches()[1]!.headers.get('If-Match')).toBe('"v2"');
    expect(server.stored()).toEqual(local);
  });

  it('remote đổi nội dung: trả conflict kèm preview và KHÔNG ghi', async () => {
    const { server, fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    await pushProgress(() => createEmptyProgress(), CONFIG, d);
    const other = withChapter(5, { status: 'done', updatedAt: T1 });
    server.set(other);
    const local = withChapter(6, { status: 'doing', updatedAt: T2 });
    const result = await pushProgress(() => local, CONFIG, d);
    if (result.status !== 'conflict') throw new Error(`mong conflict, nhận ${result.status}`);
    expect(result.report.reason).toBe('remote-changed');
    expect(result.report.merged.chapters['5']?.status).toBe('done');
    expect(result.report.merged.chapters['6']?.status).toBe('doing');
    expect(server.patches()).toHaveLength(1);
    expect(server.stored()).toEqual(other);
  });

  it('ETag đổi nhưng nội dung không đổi: vẫn push bình thường', async () => {
    const { server, fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    await pushProgress(() => createEmptyProgress(), CONFIG, d);
    server.version += 5;
    const result = await pushProgress(() => withChapter(1, { status: 'done', updatedAt: T1 }), CONFIG, d);
    expect(result.status).toBe('synced');
  });

  it('máy mới chưa có ETag mà Gist đã có dữ liệu khác: conflict, không ghi đè', async () => {
    const { server, fetchFn } = fakeGitHub(withChapter(5, { status: 'done', updatedAt: T1 }));
    const result = await pushProgress(() => createEmptyProgress(), CONFIG, deps(fetchFn));
    expect(result.status).toBe('conflict');
    expect(server.patches()).toHaveLength(0);
  });

  it.each([409, 412])('HTTP %i lúc ghi: conflict với bản remote mới nhất', async (status) => {
    const { server, fetchFn } = fakeGitHub(null);
    const d = deps(fetchFn);
    await pushProgress(() => createEmptyProgress(), CONFIG, d);
    // Thiết bị khác chen vào đúng giữa GET kiểm tra và PATCH.
    server.patchFailures.push({ status, message: 'conflict' });
    server.onPatch = () => server.set(withChapter(8, { notes: 'từ máy khác', updatedAt: T1 }));
    const result = await pushProgress(() => withChapter(9, { status: 'done', updatedAt: T2 }), CONFIG, d);
    if (result.status !== 'conflict') throw new Error(`mong conflict, nhận ${result.status}`);
    expect(result.report.reason).toBe(`http-${status}`);
    expect(result.report.merged.chapters['8']?.notes).toBe('từ máy khác');
    expect(result.report.merged.chapters['9']?.status).toBe('done');
  });

  it('GitHub từ chối header If-Match (400): thử lại không kèm header', async () => {
    const { server, fetchFn } = fakeGitHub(createEmptyProgress());
    const d = deps(fetchFn);
    await pullProgress(() => createEmptyProgress(), CONFIG, d);
    server.patchFailures.push({ status: 400, message: 'Conditional request headers are not allowed in unsafe requests unless supported by the endpoint' });
    const result = await pushProgress(() => withChapter(1, { status: 'done', updatedAt: T1 }), CONFIG, d);
    expect(result.status).toBe('synced');
    expect(server.patches().map((r) => r.headers.has('If-Match'))).toEqual([true, false]);
  });

  it('nội dung giống remote: không gọi PATCH', async () => {
    const same = withChapter(1, { status: 'done', updatedAt: T1 });
    const { server, fetchFn } = fakeGitHub(same);
    const result = await pushProgress(() => same, CONFIG, deps(fetchFn));
    expect(result.status).toBe('unchanged');
    expect(server.patches()).toHaveLength(0);
  });

  it('file trên Gist không đọc được: cảnh báo, không ghi đè', async () => {
    const { server, fetchFn } = fakeGitHub('không phải json');
    const result = await pushProgress(() => createEmptyProgress(), CONFIG, deps(fetchFn));
    expect(result.status).toBe('warning');
    expect(server.patches()).toHaveLength(0);
  });
});

describe('acceptMerge', () => {
  it('ghi bản merged sau khi người dùng xác nhận, gồm cả thay đổi local phát sinh thêm', async () => {
    const { server, fetchFn } = fakeGitHub(withChapter(5, { status: 'done', updatedAt: T1 }));
    const d = deps(fetchFn);
    const conflict = await pushProgress(() => createEmptyProgress(), CONFIG, d);
    if (conflict.status !== 'conflict') throw new Error('mong conflict');
    const newer = withChapter(6, { status: 'doing', updatedAt: T2 });
    const merged = acceptMerge(conflict.report, () => newer, d);
    const result = await pushProgress(() => merged, CONFIG, d);
    expect(result.status).toBe('synced');
    expect(server.stored().chapters['5']?.status).toBe('done');
    expect(server.stored().chapters['6']?.status).toBe('doing');
    expect(loadProgress(d.storage).progress).toEqual(server.stored());
  });

  it('remote lại đổi trong lúc chờ xác nhận: trả conflict mới thay vì ghi đè', async () => {
    const { server, fetchFn } = fakeGitHub(withChapter(5, { status: 'done', updatedAt: T1 }));
    const d = deps(fetchFn);
    const conflict = await pushProgress(() => createEmptyProgress(), CONFIG, d);
    if (conflict.status !== 'conflict') throw new Error('mong conflict');
    server.set(withChapter(7, { status: 'done', updatedAt: T2 }));
    const merged = acceptMerge(conflict.report, () => createEmptyProgress(), d);
    const result = await pushProgress(() => merged, CONFIG, d);
    expect(result.status).toBe('conflict');
    expect(server.patches()).toHaveLength(0);
  });
});

describe('pullProgress', () => {
  it('máy mới còn trống: nhận nguyên bản remote', async () => {
    const remote = withChapter(5, { status: 'done', notes: 'n', updatedAt: T1 });
    const { fetchFn } = fakeGitHub(remote);
    const d = deps(fetchFn);
    const result = await pullProgress(() => createEmptyProgress(), CONFIG, d);
    expect(result).toMatchObject({ status: 'synced', progress: remote });
    expect(loadProgress(d.storage).progress).toEqual(remote);
    expect(loadSyncMark(GIST_ID, d.storage)?.etag).toBe('v1');
  });

  it('remote chưa đổi từ lần sync trước: giữ nguyên bản local mới hơn', async () => {
    const { fetchFn } = fakeGitHub(createEmptyProgress());
    const d = deps(fetchFn);
    await pullProgress(() => createEmptyProgress(), CONFIG, d);
    const local = withChapter(1, { notes: 'mới viết', updatedAt: T2 });
    expect(await pullProgress(() => local, CONFIG, d)).toMatchObject({ status: 'unchanged', progress: local });
  });

  it('chỉ remote đổi: lấy thẳng remote, không gắn nhãn vào ghi chú cũ', async () => {
    const v1 = withChapter(1, { notes: 'cũ', updatedAt: T1 });
    const { server, fetchFn } = fakeGitHub(v1);
    const d = deps(fetchFn);
    await pullProgress(() => createEmptyProgress(), CONFIG, d);
    const v2 = withChapter(1, { notes: 'mới', updatedAt: T2 });
    server.set(v2);
    expect(await pullProgress(() => v1, CONFIG, d)).toMatchObject({ status: 'synced', progress: v2 });
  });

  it('hai bên cùng đổi: trả conflict để xác nhận, không đụng bản local đã lưu', async () => {
    const { fetchFn } = fakeGitHub(withChapter(1, { notes: 'remote', updatedAt: T1 }));
    const local = withChapter(1, { notes: 'local', updatedAt: T2 });
    const d = deps(fetchFn);
    const result = await pullProgress(() => local, CONFIG, d);
    expect(result).toMatchObject({ status: 'conflict', progress: local, report: { reason: 'diverged' } });
    expect(loadProgress(d.storage).progress).toEqual(local);
  });

  it('file lớn bị cắt: tải đầy đủ qua raw_url và không gửi PAT sang host khác', async () => {
    const remote = withChapter(1, { status: 'done', updatedAt: T1 });
    const raw = 'https://gist.githubusercontent.com/raw/x';
    const fetchFn = vi.fn(async (url: string | URL | Request, _init?: RequestInit) =>
      String(url) === raw
        ? new Response(JSON.stringify(remote))
        : new Response(JSON.stringify({ id: GIST_ID, files: { [GIST_FILE]: { content: '{"sch', truncated: true, raw_url: raw } } })),
    );
    const result = await pullProgress(() => createEmptyProgress(), CONFIG, deps(fetchFn));
    expect(result).toMatchObject({ status: 'synced', progress: remote });
    expect(new Headers(fetchFn.mock.calls[1]![1]?.headers).has('Authorization')).toBe(false);
  });
});

describe('fallback', () => {
  const local = updateChapter(createEmptyProgress(), 3, { notes: 'offline' }, new Date(T1));

  it.each([pushProgress, pullProgress])('lỗi mạng/CORS: vẫn lưu local và trả warning', async (operation) => {
    const d = deps(vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const result = await operation(() => local, CONFIG, d);
    expect(result).toMatchObject({ status: 'warning', progress: local });
    expect(result.message).toMatch(/mạng/i);
    expect(loadProgress(d.storage).progress).toEqual(local);
  });

  it.each([
    [{ ...CONFIG, token: '' }, /PAT/],
    [{ ...CONFIG, gistId: '' }, /Gist ID/],
  ])('thiếu cấu hình: lưu local, không gọi mạng', async (config, message) => {
    const fetchFn = vi.fn();
    const d = deps(fetchFn);
    const result = await pushProgress(() => local, config, d);
    expect(result.status).toBe('warning');
    expect(result.message).toMatch(message);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(loadProgress(d.storage).progress).toEqual(local);
  });

  it.each([
    [401, /PAT/],
    [403, /quyền|giới hạn/],
    [404, /Gist/],
    [500, /500/],
  ])('HTTP %i: warning rõ ràng', async (status, message) => {
    const d = deps(vi.fn(async () => new Response('{}', { status })));
    const result = await pushProgress(() => local, CONFIG, d);
    expect(result.status).toBe('warning');
    expect(result.message).toMatch(message);
    expect(loadProgress(d.storage).progress).toEqual(local);
  });
});
