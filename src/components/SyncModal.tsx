import { FileJson, FileText, FolderOpen, LogIn, LogOut, RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { STATUS_LABEL, downloadText, exportJson, exportMarkdown, parseImport } from '../services/exporter';
import type { CloudUser } from '../services/firebase';
import { countDone, localDay } from '../services/progress';
import type { MergeChange, MergeField, MergeReport, ProgressPayload } from '../types';

export interface SyncNotice {
  tone: 'ok' | 'warning';
  message: string;
}

/** off: app chưa cấu hình Firebase; failed: không tải được SDK. */
export type CloudPhase = 'off' | 'loading' | 'ready' | 'failed';

interface SyncModalProps {
  progress: ProgressPayload;
  phase: CloudPhase;
  user: CloudUser | null;
  conflict: MergeReport | null;
  notice: SyncNotice | null;
  busy: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSync: () => void;
  onConfirmMerge: () => void;
  onImport: (progress: ProgressPayload, mode: 'replace' | 'merge') => void;
}

const FIELD: Record<MergeField, string> = {
  status: 'Trạng thái',
  checklist: 'Checklist',
  notes: 'Ghi chú',
  snippet: 'Snippet',
  steps: 'Các bước',
  pomodoro: 'Phiên học',
};

function show(change: MergeChange, value: string): string {
  if (change.field === 'status') return STATUS_LABEL[value as keyof typeof STATUS_LABEL] ?? value;
  return value || '(trống)';
}

function ConflictView({ report, busy, onConfirm, onLater }: { report: MergeReport; busy: boolean; onConfirm: () => void; onLater: () => void }) {
  return (
    <section className="rounded-lg border border-doing p-4" aria-labelledby="conflict-title">
      <h3 id="conflict-title" className="font-semibold">Cần xác nhận trước khi ghi đè</h3>
      <p className="mt-1 text-sm text-muted">Cả máy này và tài khoản đều có thay đổi riêng. Chưa có gì bị ghi đè. Đây là bản gộp sẽ được lưu ở cả hai nơi:</p>
      {report.changes.length === 0 ? (
        <p className="mt-3 text-sm">Hai bản chỉ khác thời điểm cập nhật, nội dung học giống nhau.</p>
      ) : (
        <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto border-y border-line">
          {report.changes.map((change) => (
            <li key={`${change.target}-${change.field}`} className="py-3 text-sm">
              <p className="font-medium">{change.target}: {FIELD[change.field]}</p>
              <dl className="mt-1 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-1">
                <dt className="text-muted">Máy này</dt>
                <dd className="line-clamp-3 whitespace-pre-wrap break-words text-muted">{show(change, change.local)}</dd>
                <dt className="text-muted">Tài khoản</dt>
                <dd className="line-clamp-3 whitespace-pre-wrap break-words text-muted">{show(change, change.remote)}</dd>
                <dt className="text-rust-soft">Sau khi gộp</dt>
                <dd className="line-clamp-6 whitespace-pre-wrap break-words">{show(change, change.resolved)}</dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onConfirm}>Xác nhận ghi đè bằng bản gộp</button>
        <button type="button" className="btn" disabled={busy} onClick={onLater}>Để sau</button>
      </div>
    </section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export default function SyncModal(props: SyncModalProps) {
  const { progress, phase, user, conflict, notice, busy, onClose } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [imported, setImported] = useState<ProgressPayload | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    // <dialog> gốc lo sẵn việc giữ focus và phím Escape.
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const readFile = async (file: File) => {
    const result = parseImport(await file.text());
    setImported(result.ok ? result.progress : null);
    setFileError(result.ok ? null : result.error);
  };

  const finishImport = (mode: 'replace' | 'merge') => {
    if (imported) props.onImport(imported, mode);
    setImported(null);
  };

  const day = localDay(new Date());
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      aria-labelledby="sync-title"
      className="m-auto max-h-[92dvh] w-[min(42rem,calc(100vw-1.5rem))] rounded-xl border border-line bg-panel p-0 text-ink backdrop:bg-black/70"
    >
      <div className="space-y-7 p-5 sm:p-7">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="sync-title" className="text-xl font-semibold">Đồng bộ và sao lưu</h2>
            <p className="mt-1 text-sm text-muted">Tiến độ luôn được lưu trên máy này trước, đăng nhập để dùng trên nhiều máy.</p>
          </div>
          <button type="button" className="rounded p-1.5 text-muted hover:bg-raised hover:text-ink" onClick={() => dialog.current?.close()} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        <div role="status" aria-live="polite">
          {(fileError ?? notice?.message) && (
            <p className={`rounded-md border px-3 py-2 text-sm ${fileError || notice?.tone === 'warning' ? 'border-doing' : 'border-done'}`}>
              {fileError ?? notice?.message}
            </p>
          )}
        </div>

        {conflict && <ConflictView report={conflict} busy={busy} onConfirm={props.onConfirmMerge} onLater={() => dialog.current?.close()} />}

        <Section title="Tài khoản Google">
          {phase === 'off' && <p className="text-sm text-muted">Bản này chưa bật đăng nhập. Tiến độ chỉ lưu trên máy này.</p>}
          {phase === 'failed' && (
            <p className="text-sm text-muted">Không tải được phần đăng nhập. Kiểm tra mạng rồi tải lại trang.</p>
          )}
          {(phase === 'loading' || phase === 'ready') && !user && (
            <>
              <button type="button" className="btn btn-primary" disabled={phase === 'loading' || busy} onClick={props.onSignIn}>
                <LogIn size={16} aria-hidden /> Đăng nhập bằng Google
              </button>
              <p className="mt-4 text-sm leading-6 text-muted">
                Đăng nhập cùng một tài khoản trên mỗi máy, tiến độ sẽ tự đồng bộ. Ghi chú được lưu trên máy chủ Google (Firebase):
                không ghi mật khẩu hoặc thông tin nội bộ công ty.
              </p>
            </>
          )}
          {user && (
            <>
              <p className="mb-4 break-words text-sm">
                Đang đăng nhập: <span className="font-medium">{user.email}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn" disabled={busy} onClick={props.onSync}>
                  <RefreshCw size={16} aria-hidden /> Đồng bộ ngay
                </button>
                <button type="button" className="btn" disabled={busy} onClick={props.onSignOut}>
                  <LogOut size={16} aria-hidden /> Đăng xuất
                </button>
              </div>
              <p className="mt-4 text-sm leading-6 text-muted">
                Tự đồng bộ vài giây sau mỗi thay đổi và khi bạn mở lại tab. Đăng xuất không xóa tiến độ trên máy này.
              </p>
            </>
          )}
        </Section>

        <Section title="Sao lưu ra file">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => downloadText(`rust-progress-${day}.json`, exportJson(progress, new Date()), 'application/json')}>
              <FileJson size={16} aria-hidden /> Export JSON
            </button>
            <button type="button" className="btn" onClick={() => downloadText(`rust-progress-${day}.md`, exportMarkdown(progress, new Date()), 'text/markdown')}>
              <FileText size={16} aria-hidden /> Export Markdown
            </button>
            <label className="btn cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-rust-soft">
              <FolderOpen size={16} aria-hidden /> Import JSON
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void readFile(file);
                }}
              />
            </label>
          </div>
          {imported && (
            <div className="mt-4 rounded-lg border border-line bg-canvas p-4 text-sm">
              <p>File có {countDone(imported)}/21 chương đã xong. Máy này đang có {countDone(progress)}/21.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" onClick={() => finishImport('merge')}>Gộp vào tiến độ hiện tại</button>
                <button type="button" className="btn text-danger" onClick={() => finishImport('replace')}>Thay thế toàn bộ</button>
                <button type="button" className="btn" onClick={() => setImported(null)}>Hủy</button>
              </div>
            </div>
          )}
        </Section>
      </div>
    </dialog>
  );
}
