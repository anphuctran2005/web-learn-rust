import { motion } from 'framer-motion';
import { Cloud, CloudAlert, CloudOff, LoaderCircle, Menu } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ChapterDetail from './components/ChapterDetail';
import Dashboard from './components/Dashboard';
import PomodoroTimer from './components/PomodoroTimer';
import ProjectBoard from './components/ProjectBoard';
import Sidebar from './components/Sidebar';
import SyncModal, { type CloudPhase, type SyncNotice } from './components/SyncModal';
import TimelineView from './components/TimelineView';
import { FIREBASE_CONFIG } from './config/firebase';
import { RUST_BOOK } from './data/rustBook';
import { acceptMerge, clearLegacyGistKeys, syncProgress, type SyncDeps } from './services/cloudSync';
import type { CloudClient, CloudUser } from './services/firebase';
import { mergeProgress } from './services/merge';
import {
  PROGRESS_KEY,
  completePomodoro,
  loadProgress,
  localDay,
  saveProgress,
  toggleProjectStep,
  updateChapter,
} from './services/progress';
import { createBrowserStorage } from './services/storage';
import type { ChapterProgress, MergeReport, ProgressPayload, SyncResult } from './types';

const SYNC_DELAY_MS = 4000;

const { storage, persistent } = createBrowserStorage();
const deps: SyncDeps = { storage, now: () => new Date() };
clearLegacyGistKeys(storage);
const initial = loadProgress(storage);

type View = { name: 'dashboard' | 'timeline' | 'projects' } | { name: 'chapter'; id: number };

function parseHash(hash: string): View {
  const id = Number(/^#\/chapter\/(\d+)$/.exec(hash)?.[1]);
  if (RUST_BOOK.some((c) => c.id === id)) return { name: 'chapter', id };
  if (hash === '#/timeline') return { name: 'timeline' };
  if (hash === '#/projects') return { name: 'projects' };
  return { name: 'dashboard' };
}

function hrefOf(view: View): string {
  if (view.name === 'chapter') return `#/chapter/${view.id}`;
  return view.name === 'dashboard' ? '#/' : `#/${view.name}`;
}

export default function App() {
  const [progress, setProgress] = useState(initial.progress);
  const [phase, setPhase] = useState<CloudPhase>(FIREBASE_CONFIG ? 'loading' : 'off');
  const [user, setUser] = useState<CloudUser | null>(null);
  const [view, setView] = useState(() => parseHash(window.location.hash));
  const [conflict, setConflict] = useState<MergeReport | null>(null);
  const [notice, setNotice] = useState<SyncNotice | null>(
    initial.warning ? { tone: 'warning', message: initial.warning } : null,
  );
  const [saveFailed, setSaveFailed] = useState(!persistent);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  /** Tăng sau mỗi lần sửa tại tab này; là tín hiệu hẹn giờ auto-sync. */
  const [edits, setEdits] = useState(0);

  // Bản mới nhất cho các tác vụ bất đồng bộ, tránh dùng state cũ trong closure.
  const latest = useRef(progress);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const client = useRef<CloudClient | null>(null);
  const connecting = useRef(false);
  /** Còn thay đổi chưa đẩy lên tài khoản. */
  const dirty = useRef(false);

  const replace = useCallback((next: ProgressPayload) => {
    latest.current = next;
    setProgress(next);
  }, []);

  const commit = useCallback(
    (update: (current: ProgressPayload) => ProgressPayload) => {
      const next = update(latest.current);
      replace(next);
      setSaveFailed(!saveProgress(next, storage) || !persistent);
      dirty.current = true;
      setEdits((n) => n + 1);
    },
    [replace],
  );

  /** Chạy tuần tự để hai lần đồng bộ không giẫm lên nhau. */
  const enqueue = useCallback(
    (operation: () => Promise<SyncResult>) => {
      queue.current = queue.current.then(async () => {
        setBusy(true);
        dirty.current = false;
        const result = await operation();
        setBusy(false);
        if (result.status === 'pulled') replace(result.progress);
        if (result.status === 'warning') dirty.current = true;
        setNotice({ tone: result.status === 'warning' || result.status === 'conflict' ? 'warning' : 'ok', message: result.message });
        if (result.status === 'conflict') {
          setConflict(result.report);
          setSyncOpen(true);
        } else if (result.status !== 'warning') {
          setConflict(null);
        }
      });
      return queue.current;
    },
    [replace],
  );

  const sync = useCallback(
    (uid: string) => {
      const store = client.current?.storeFor(uid);
      return store ? enqueue(() => syncProgress(() => latest.current, uid, store, deps)) : Promise.resolve();
    },
    [enqueue],
  );

  // Tải SDK ngay khi mở app: chờ tới lúc bấm nút mới tải thì trình duyệt sẽ chặn cửa sổ đăng nhập.
  useEffect(() => {
    if (!FIREBASE_CONFIG || connecting.current) return;
    connecting.current = true;
    const config = FIREBASE_CONFIG;
    import('./services/firebase').then(
      ({ connectFirebase }) => {
        client.current = connectFirebase(config, setUser);
        setPhase('ready');
      },
      () => setPhase('failed'),
    );
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (uid) void sync(uid);
  }, [uid, sync]);

  useEffect(() => {
    if (edits === 0 || conflict || !uid) return;
    const timer = window.setTimeout(() => void sync(uid), SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [edits, conflict, uid, sync]);

  // Mở lại tab hoặc có mạng lại thì lấy bản mới; rời tab thì đẩy nốt phần chưa kịp gửi.
  useEffect(() => {
    if (!uid || conflict) return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible' || dirty.current) void sync(uid);
    };
    const onOnline = () => void sync(uid);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [uid, conflict, sync]);

  useEffect(() => {
    const onHash = () => {
      setView(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    // Tab khác vừa lưu: nhận bản đó để hai tab không ghi đè nhau.
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_KEY && event.newValue !== null) replace(loadProgress(storage).progress);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('storage', onStorage);
    };
  }, [replace]);

  const onChapterChange = useCallback(
    (id: number, patch: Partial<Omit<ChapterProgress, 'updatedAt'>>) => commit((p) => updateChapter(p, id, patch, new Date())),
    [commit],
  );
  const onToggleStep = useCallback(
    (projectId: string, stepId: string) => commit((p) => toggleProjectStep(p, projectId, stepId, new Date())),
    [commit],
  );
  const onPomodoro = useCallback(() => commit((p) => completePomodoro(p, new Date())), [commit]);

  const onSignIn = async () => {
    const error = (await client.current?.signIn()) ?? null;
    setNotice(error ? { tone: 'warning', message: error } : null);
  };

  const onSignOut = async () => {
    if (uid && dirty.current && !conflict) await sync(uid);
    await client.current?.signOut();
    setConflict(null);
    setNotice(null);
  };

  const onConfirmMerge = () => {
    const store = uid && client.current?.storeFor(uid);
    if (!conflict || !store) return;
    void enqueue(() => {
      replace(acceptMerge(conflict, () => latest.current, uid, deps));
      return syncProgress(() => latest.current, uid, store, deps);
    });
  };

  const onImport = (imported: ProgressPayload, mode: 'replace' | 'merge') => {
    commit((current) => (mode === 'replace' ? imported : mergeProgress(current, imported).merged));
    setNotice({ tone: 'ok', message: mode === 'replace' ? 'Đã khôi phục tiến độ từ file.' : 'Đã gộp file vào tiến độ hiện tại.' });
  };

  const attention = conflict !== null || notice?.tone === 'warning';
  const SyncIcon = busy ? LoaderCircle : attention ? CloudAlert : user ? Cloud : CloudOff;
  const syncLabel = busy
    ? 'Đang đồng bộ'
    : conflict
      ? 'Cần xác nhận'
      : attention
        ? 'Xem cảnh báo'
        : user
          ? 'Đã đồng bộ'
          : phase === 'ready'
            ? 'Đăng nhập'
            : 'Chỉ lưu trên máy';
  const chapter = view.name === 'chapter' ? RUST_BOOK.find((c) => c.id === view.id) : undefined;

  return (
    <div className="lg:flex">
      <Sidebar progress={progress} currentHref={hrefOf(view)} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-canvas px-4 py-2.5 sm:px-8">
          <button type="button" className="rounded p-1.5 text-muted hover:text-ink lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Mở menu">
            <Menu size={20} />
          </button>
          <PomodoroTimer sessionsToday={progress.pomodoro.completedSessions[localDay(new Date())] ?? 0} onComplete={onPomodoro} />
          <button
            type="button"
            onClick={() => setSyncOpen(true)}
            title={notice?.message}
            aria-label={`Đồng bộ: ${syncLabel}`}
            className={`btn ml-auto ${attention && !busy ? 'border-doing' : ''}`}
          >
            <SyncIcon size={16} className={busy ? 'animate-spin' : attention ? 'text-doing' : ''} aria-hidden />
            <span className="hidden sm:inline">{syncLabel}</span>
          </button>
        </header>

        {saveFailed && (
          <p role="alert" className="border-b border-doing bg-panel px-4 py-3 text-sm sm:px-8">
            Trình duyệt không cho lưu dữ liệu (chế độ riêng tư hoặc hết dung lượng). Hãy Export JSON trước khi đóng tab.
          </p>
        )}

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <motion.div key={hrefOf(view)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {chapter && <ChapterDetail chapter={chapter} progress={progress} onChange={onChapterChange} />}
            {view.name === 'dashboard' && <Dashboard progress={progress} />}
            {view.name === 'timeline' && <TimelineView progress={progress} />}
            {view.name === 'projects' && <ProjectBoard progress={progress} onToggleStep={onToggleStep} />}
          </motion.div>
        </main>
      </div>

      {syncOpen && (
        <SyncModal
          progress={progress}
          phase={phase}
          user={user}
          conflict={conflict}
          notice={notice}
          busy={busy}
          onClose={() => setSyncOpen(false)}
          onSignIn={() => void onSignIn()}
          onSignOut={() => void onSignOut()}
          onSync={() => uid && void sync(uid)}
          onConfirmMerge={onConfirmMerge}
          onImport={onImport}
        />
      )}
    </div>
  );
}
