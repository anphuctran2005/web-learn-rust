import { CheckCircle2, ExternalLink, HelpCircle, Loader2, Play, RotateCcw, ShieldAlert, Terminal } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildExecutableSource,
  playgroundShareUrl,
  runChallengeOnPlayground,
  type PlaygroundResult,
} from '../services/rustPlayground';
import type { ChallengeKind, ChapterChallenge } from '../types';

const KIND_META: Record<ChallengeKind, { label: string; tone: string }> = {
  fix_compiler: { label: 'Sửa lỗi Compiler', tone: 'border-danger text-danger' },
  essence: { label: 'Code Bản Chất', tone: 'border-ms-ink text-ms-ink' },
  ai_review: { label: 'Bắt lỗi Code AI', tone: 'border-warn text-warn' },
};

const COOLDOWN_MS = 1500;
const SAVE_DEBOUNCE_MS = 350;

interface CodeArenaProps {
  challenge: ChapterChallenge;
  savedCode?: string;
  passed: boolean;
  onCodeChange: (code: string) => void;
  onPass: (code: string) => void;
}

const CodeArena = memo(function CodeArena({ challenge, savedCode, passed, onCodeChange, onPass }: CodeArenaProps) {
  const [code, setCode] = useState(savedCode && savedCode.length > 0 ? savedCode : challenge.starterCode);
  const [running, setRunning] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showHarness, setShowHarness] = useState(false);
  const [result, setResult] = useState<PlaygroundResult | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimer = useRef<number | null>(null);
  const latestCode = useRef(code);
  const dirtyRef = useRef(false);
  const onCodeChangeRef = useRef(onCodeChange);
  onCodeChangeRef.current = onCodeChange;

  const flushCode = () => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (dirtyRef.current) {
      dirtyRef.current = false;
      onCodeChangeRef.current(latestCode.current);
    }
  };

  useEffect(() => {
    const initial = savedCode && savedCode.length > 0 ? savedCode : challenge.starterCode;
    setCode(initial);
    latestCode.current = initial;
    dirtyRef.current = false;
    setResult(null);
    setShowHint(false);
    setShowHarness(false);
    return () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [challenge.id]);

  // Flush pending code edits before unmount
  useEffect(() => () => flushCode(), []);

  const handleChange = (next: string) => {
    setCode(next);
    latestCode.current = next;
    dirtyRef.current = true;
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(flushCode, SAVE_DEBOUNCE_MS);
  };

  const handleReset = () => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    setCode(challenge.starterCode);
    latestCode.current = challenge.starterCode;
    dirtyRef.current = false;
    onCodeChangeRef.current(challenge.starterCode);
    setResult(null);
  };

  const handleRun = async () => {
    if (running || cooldown) return;
    flushCode();
    setRunning(true);
    setResult(null);
    const current = latestCode.current;
    const res = await runChallengeOnPlayground(current, challenge);
    setRunning(false);
    setResult(res);
    setCooldown(true);
    window.setTimeout(() => setCooldown(false), COOLDOWN_MS);
    if (res.ok) {
      onPass(current);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${code.slice(0, start)}    ${code.slice(end)}`;
      handleChange(next);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const lineCount = useMemo(() => {
    let lines = 1;
    for (let i = 0; i < code.length; i++) {
      if (code.charCodeAt(i) === 10) lines += 1;
    }
    return lines;
  }, [code]);

  const kind = KIND_META[challenge.kind];

  const handleOpenPlayground = () => {
    const url = playgroundShareUrl(buildExecutableSource(latestCode.current, challenge));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      aria-label="Đấu trường Code Rust"
      className={`border-2 ${passed ? 'border-ok' : 'border-ink'} bg-canvas`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Terminal size={18} className="text-ms-ink" />
          <h2 className="font-slab text-xl leading-6">Đấu trường Code</h2>
          <span className={`border px-2 py-0.5 font-mono text-xs font-bold uppercase ${kind.tone}`}>
            {kind.label}
          </span>
        </div>
        {passed ? (
          <span className="anim-toast-in inline-flex items-center gap-1.5 bg-ok px-2.5 py-1 font-mono text-xs font-bold text-white">
            <CheckCircle2 size={14} /> ĐÃ PASS RUSTC
          </span>
        ) : (
          <span className="font-mono text-xs text-muted">Bắt buộc để mở khóa Đã xong</span>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <h3 className="text-lg font-bold leading-6">{challenge.title}</h3>
          <p className="mt-1.5 leading-7 text-ink">{challenge.prompt}</p>
        </div>

        <div className="border-l-4 border-warn bg-surface px-3.5 py-2.5 text-[15px] leading-6">
          <p className="flex items-center gap-1.5 font-bold text-warn">
            <ShieldAlert size={16} /> Bản chất khi review code AI
          </p>
          <p className="mt-1 text-ink">{challenge.aiReviewFocus}</p>
        </div>

        <div className="border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-3 py-1.5 font-mono text-xs text-muted">
            <span>src/main.rs · Rust 2021 (stable)</span>
            <span>Tab = 4 spaces · Ctrl+Enter để chạy</span>
          </div>
          <div className="flex">
            <div
              aria-hidden
              className="select-none border-r border-line bg-canvas/50 px-2.5 py-3 text-right font-mono text-xs leading-6 text-muted"
            >
              {Array.from({ length: Math.max(lineCount, 8) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              aria-label="Trình soạn thảo code Rust"
              value={code}
              onChange={(e) => handleChange(e.target.value)}
              onBlur={flushCode}
              onKeyDown={handleKeyDown}
              rows={Math.max(lineCount + 1, 9)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="min-w-0 flex-1 resize-y bg-transparent p-3 font-mono text-[14px] leading-6 text-ink focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={running || cooldown}
            className="btn btn-primary"
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {running ? 'Đang biên dịch bằng rustc...' : 'Chạy & Kiểm tra'}
          </button>

          <button type="button" onClick={() => setShowHint((v) => !v)} className="btn">
            <HelpCircle size={16} />
            {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
          </button>

          <button type="button" onClick={() => setShowHarness((v) => !v)} className="btn">
            {showHarness ? 'Ẩn test' : 'Xem test chấm'}
          </button>

          <button type="button" onClick={handleReset} className="btn" title="Khôi phục code gốc">
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            onClick={handleOpenPlayground}
            className="link ml-auto inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
          >
            Mở Rust Playground <ExternalLink size={14} />
          </button>
        </div>

        {showHint && (
          <div className="border border-line bg-surface p-3 text-[15px] leading-6">
            <span className="font-bold text-ms-ink">Gợi ý: </span>
            {challenge.hint}
          </div>
        )}

        {showHarness && (
          <pre className="overflow-x-auto border border-line bg-surface p-3 font-mono text-xs leading-5 text-muted">
            {challenge.testHarness.trim()}
          </pre>
        )}

        {result && (
          <div
            className={`anim-toast-in border-2 p-3.5 font-mono text-xs leading-5 ${
              result.ok ? 'border-ok bg-surface' : 'border-danger bg-surface'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 font-sans text-sm font-bold">
              <span className={result.ok ? 'text-ok' : 'text-danger'}>
                {result.ok ? '✓ Biên dịch & vượt qua toàn bộ kiểm chứng!' : '✗ Chưa đạt — đọc kỹ thông báo từ rustc:'}
              </span>
              {result.errorCodes.length > 0 && (
                <span className="flex flex-wrap gap-1.5 font-mono text-xs">
                  {result.errorCodes.map((errCode) => (
                    <a
                      key={errCode}
                      href={`https://doc.rust-lang.org/error_codes/${errCode}.html`}
                      target="_blank"
                      rel="noreferrer"
                      className="border border-danger px-1.5 py-0.5 text-danger hover:bg-danger hover:text-white"
                    >
                      Tra {errCode}
                    </a>
                  ))}
                </span>
              )}
            </div>
            {result.stdout.trim() && (
              <pre className="mt-1 whitespace-pre-wrap break-words text-ok">{result.stdout.trim()}</pre>
            )}
            {result.stderr.trim() && (
              <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-ink">
                {result.stderr.trim()}
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );
});

export default CodeArena;
