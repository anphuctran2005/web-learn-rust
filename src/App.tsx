import { Menu, Moon, Sun } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Celebration, { type CelebrationEvent } from './components/Celebration';
import Dashboard from './components/Dashboard';
import PomodoroTimer from './components/PomodoroTimer';
import Sidebar, { NAV } from './components/Sidebar';
import { SprintHeaderPill } from './components/SprintBanner';
import type { CloudPhase, SyncNotice } from './components/SyncModal';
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
  updateSprint,
} from './services/progress';
import { createBrowserStorage } from './services/storage';
import { THEME_KEY, loadTheme, saveTheme, type Theme } from './services/theme';
import type { ChapterProgress, MergeReport, ProgressPayload, SprintConfig, SyncResult } from './types';

const ChapterDetail = lazy(() => import('./components/ChapterDetail'));
const TimelineView = lazy(() => import('./components/TimelineView'));
const ProjectBoard = lazy(() => import('./components/ProjectBoard'));
const SyncModal = lazy(() => import('./components/SyncModal'));

const SYNC_DELAY_MS = 4000;

const { storage, persistent } = createBrowserStorage();
const deps: SyncDeps = { storage, now: () => new Date() };
clearLegacyGistKeys(storage);
const initial = loadProgress(storage);
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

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
  const [theme, setTheme] = useState<Theme>(() => loadTheme(storage, systemDark.matches));
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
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

  // Tải SDK sau khi render khung đầu (idle) để không chặn FCP nhưng vẫn kịp trước khi người dùng bấm đăng nhập.
  useEffect(() => {
    if (!FIREBASE_CONFIG || connecting.current) return;
    connecting.current = true;
    const config = FIREBASE_CONFIG;
    const load = () => {
      import('./services/firebase').then(
        ({ connectFirebase }) => {
          client.current = connectFirebase(config, setUser);
          setPhase('ready');
        },
        () => setPhase('failed'),
      );
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(load, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = globalThis.setTimeout(load, 800);
    return () => globalThis.clearTimeout(timer);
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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Đọc lại từ storage nên chỉ đổi theo hệ điều hành khi người dùng chưa tự chọn.
  useEffect(() => {
    const refresh = () => setTheme(loadTheme(storage, systemDark.matches));
    const onThemeStorage = (event: StorageEvent) => event.key === THEME_KEY && refresh();
    systemDark.addEventListener('change', refresh);
    window.addEventListener('storage', onThemeStorage);
    return () => {
      systemDark.removeEventListener('change', refresh);
      window.removeEventListener('storage', onThemeStorage);
    };
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next, storage);
    setTheme(next);
  };

  const triggerCelebration = useCallback((event: Omit<CelebrationEvent, 'id'>) => {
    setCelebration({ ...event, id: Date.now() });
  }, []);

  const onChapterChange = useCallback(
    (id: number, patch: Partial<Omit<ChapterProgress, 'updatedAt'>>) => commit((p) => updateChapter(p, id, patch, new Date())),
    [commit],
  );
  const onStartSprint = useCallback(
    (config: Omit<SprintConfig, 'updatedAt'>) => {
      commit((p) => updateSprint(p, config, new Date()));
      triggerCelebration({
        title: 'Đã kích hoạt Deadline 7 ngày!',
        subtitle: `Bắt đầu từ ${config.startDate} · Cam kết ${config.dailyHours}h+/ngày.`,
        burst: true,
      });
    },
    [commit, triggerCelebration],
  );
  const onToggleStep = useCallback(
    (projectId: string, stepId: string) => commit((p) => toggleProjectStep(p, projectId, stepId, new Date())),
    [commit],
  );
  const onPomodoro = useCallback(() => {
    commit((p) => completePomodoro(p, new Date()));
    triggerCelebration({
      title: 'Xong 1 phiên Pomodoro!',
      subtitle: 'Nghỉ ngắn 5 phút rồi quay lại Code Arena.',
      xp: 30,
      burst: false,
    });
  }, [commit, triggerCelebration]);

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

  const href = hrefOf(view);
  const themeLabel = theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
  const hasSprintPill = Boolean(progress.sprint);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-line bg-canvas px-2 sm:gap-3 sm:px-4">
        <button type="button" className="p-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Mở menu">
          <Menu size={22} />
        </button>
        <a href="#/" className="hidden whitespace-nowrap font-slab text-xl sm:block lg:w-[18.5rem]">Sổ học Rust</a>
        <nav aria-label="Trang chính" className="hidden h-full lg:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={href === item.href ? 'page' : undefined}
              className={`mr-6 flex items-center border-b-4 border-t-4 border-t-transparent ${
                href === item.href ? 'border-b-ink font-bold' : 'border-b-transparent text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <SprintHeaderPill progress={progress} />
        <div className={hasSprintPill ? 'ml-auto md:ml-0' : 'ml-auto'}>
          <PomodoroTimer sessionsToday={progress.pomodoro.completedSessions[localDay(new Date())] ?? 0} onComplete={onPomodoro} />
        </div>
        <button type="button" className="p-2 text-muted hover:text-ink" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button
          type="button"
          onClick={() => setSyncOpen(true)}
          title={notice?.message}
          aria-label={`Đồng bộ: ${syncLabel}`}
          className={`btn whitespace-nowrap px-2.5 py-1.5 sm:px-3.5 ${attention && !busy ? 'border-2 border-warn' : ''}`}
        >
          {syncLabel}
        </button>
      </header>

      <div className="lg:flex">
        <Sidebar progress={progress} currentHref={href} open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="min-w-0 flex-1">
          {saveFailed && (
            <p role="alert" className="border-b-4 border-warn px-4 py-3 sm:px-8">
              Trình duyệt không cho lưu dữ liệu (chế độ riêng tư hoặc hết dung lượng). Hãy Export JSON trước khi đóng tab.
            </p>
          )}
          <Suspense fallback={<div className="wrap py-12 font-mono text-sm text-muted">Đang tải...</div>}>
            {chapter && (
              <ChapterDetail
                key={chapter.id}
                chapter={chapter}
                progress={progress}
                onChange={onChapterChange}
                onCelebrate={triggerCelebration}
              />
            )}
            {view.name === 'dashboard' && <Dashboard progress={progress} onStartSprint={onStartSprint} />}
            {view.name === 'timeline' && <TimelineView progress={progress} />}
            {view.name === 'projects' && <ProjectBoard progress={progress} onToggleStep={onToggleStep} />}
          </Suspense>
        </main>
      </div>

      <Celebration event={celebration} onDismiss={() => setCelebration(null)} />

      {syncOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}
    </>
  );
}
