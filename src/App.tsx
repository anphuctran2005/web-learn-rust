import { motion } from 'framer-motion';
import { Cloud, CloudAlert, CloudOff, LoaderCircle, Menu } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ChapterDetail from './components/ChapterDetail';
import Dashboard from './components/Dashboard';
import PomodoroTimer from './components/PomodoroTimer';
import ProjectBoard from './components/ProjectBoard';
import Sidebar from './components/Sidebar';
import SyncModal, { type SyncNotice } from './components/SyncModal';
import TimelineView from './components/TimelineView';
import { RUST_BOOK } from './data/rustBook';
import {
  CONFIG_KEY,
  acceptMerge,
  createGist,
  loadConfig,
  loadSyncMark,
  mergeProgress,
  pullProgress,
  pushProgress,
  saveConfig,
  type SyncDeps,
} from './services/gistSync';
import {
  PROGRESS_KEY,
  completePomodoro,
  fingerprint,
  loadProgress,
  localDay,
  saveProgress,
  toggleProjectStep,
  updateChapter,
} from './services/progress';
import { createBrowserStorage } from './services/storage';
import type { ChapterProgress, GistConfig, MergeReport, ProgressPayload, SyncResult } from './types';

const SYNC_DELAY_MS = 4000;

const { storage, persistent } = createBrowserStorage();
const deps: SyncDeps = { storage, fetchFn: (url, init) => fetch(url, init), now: () => new Date() };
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
  const [config, setConfig] = useState(() => loadConfig(storage));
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
  const started = useRef(false);

  const replace = useCallback((next: ProgressPayload) => {
    latest.current = next;
    setProgress(next);
  }, []);

  const commit = useCallback(
    (update: (current: ProgressPayload) => ProgressPayload) => {
      const next = update(latest.current);
      replace(next);
      setSaveFailed(!saveProgress(next, storage) || !persistent);
      setEdits((n) => n + 1);
    },
    [replace],
  );

  /** Chạy tuần tự mọi thao tác Gist để hai lần ghi không giẫm lên nhau. */
  const enqueue = useCallback(
    (operation: () => Promise<SyncResult>, onResult?: (result: SyncResult) => void) => {
      queue.current = queue.current.then(async () => {
        setBusy(true);
        const result = await operation();
        setBusy(false);
        setNotice({ tone: result.status === 'synced' || result.status === 'unchanged' ? 'ok' : 'warning', message: result.message });
        if (result.status === 'conflict') {
          setConflict(result.report);
          setSyncOpen(true);
        } else if (result.status !== 'warning') {
          setConflict(null);
        }
        onResult?.(result);
      });
    },
    [],
  );

  const push = useCallback(
    (target: GistConfig) => enqueue(() => pushProgress(() => latest.current, target, deps)),
    [enqueue],
  );

  const pull = useCallback(
    (target: GistConfig) =>
      enqueue(
        () => pullProgress(() => latest.current, target, deps),
        (result) => {
          if (result.status === 'synced') replace(result.progress);
          // Có thay đổi từ lúc offline chưa kịp đẩy lên.
          if (
            result.status === 'unchanged' &&
            target.autoSync &&
            loadSyncMark(target.gistId, storage)?.fingerprint !== fingerprint(latest.current)
          ) {
            push(target);
          }
        },
      ),
    [enqueue, push, replace],
  );

  const applyConfig = useCallback((next: GistConfig) => {
    saveConfig(next, storage);
    setConfig(next);
    setConflict(null);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (config.autoSync && config.token && config.gistId) pull(config);
  }, [config, pull]);

  useEffect(() => {
    if (edits === 0 || conflict || !config.autoSync || !config.token || !config.gistId) return;
    const timer = window.setTimeout(() => push(config), SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [edits, conflict, config, push]);

  useEffect(() => {
    const onHash = () => {
      setView(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    // Tab khác vừa lưu: nhận bản đó để hai tab không ghi đè nhau.
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_KEY && event.newValue !== null) replace(loadProgress(storage).progress);
      if (event.key === CONFIG_KEY) setConfig(loadConfig(storage));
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

  const onConfirmMerge = () => {
    if (!conflict) return;
    enqueue(() => {
      replace(acceptMerge(conflict, () => latest.current, deps));
      return pushProgress(() => latest.current, config, deps);
    });
  };

  const onImport = (imported: ProgressPayload, mode: 'replace' | 'merge') => {
    commit((current) => (mode === 'replace' ? imported : mergeProgress(current, imported).merged));
    setNotice({ tone: 'ok', message: mode === 'replace' ? 'Đã khôi phục tiến độ từ file.' : 'Đã gộp file vào tiến độ hiện tại.' });
  };

  const connected = config.token !== '' && config.gistId !== '';
  const attention = conflict !== null || notice?.tone === 'warning';
  const SyncIcon = busy ? LoaderCircle : attention ? CloudAlert : connected ? Cloud : CloudOff;
  const syncLabel = busy ? 'Đang đồng bộ' : conflict ? 'Cần xác nhận' : attention ? 'Xem cảnh báo' : connected ? 'Đã nối Gist' : 'Chỉ lưu trên máy';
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
          config={config}
          conflict={conflict}
          notice={notice}
          busy={busy}
          onClose={() => setSyncOpen(false)}
          onSaveConfig={applyConfig}
          onCreateGist={(draft) =>
            enqueue(
              () => createGist(() => latest.current, draft.token, deps),
              (result) => {
                if (result.status === 'synced') applyConfig({ ...draft, gistId: result.gistId });
              },
            )
          }
          onPull={() => pull(config)}
          onPush={() => push(config)}
          onConfirmMerge={onConfirmMerge}
          onImport={onImport}
        />
      )}
    </div>
  );
}
