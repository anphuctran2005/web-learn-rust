import { AlertTriangle, BookOpen, Check, ChevronDown, ChevronUp, Lightbulb, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { challengeOf } from '../data/challenges';
import { milestoneOf } from '../data/milestones';
import { RUST_BOOK, chapterChecklist } from '../data/rustBook';
import { sprintDayOf } from '../data/sprint';
import { theoryOf } from '../data/theory';
import { STATUS_LABEL } from '../services/exporter';
import { EMPTY_CHAPTER, evaluateChapterGate } from '../services/progress';
import type { Chapter, ChapterProgress, ChapterStatus, CompilerTrap, ProgressPayload } from '../types';
import type { CelebrationEvent } from './Celebration';
import CodeArena from './CodeArena';
import { CheckRow } from './ui';

const STATUSES: ChapterStatus[] = ['todo', 'doing', 'done'];
const TEXT_DEBOUNCE_MS = 300;

interface ChapterDetailProps {
  chapter: Chapter;
  progress: ProgressPayload;
  onChange: (id: number, patch: Partial<Omit<ChapterProgress, 'updatedAt'>>) => void;
  onCelebrate: (event: Omit<CelebrationEvent, 'id'>) => void;
}

/** Trình bày theo đúng dạng thông báo của rustc để quen mắt trước khi gặp thật. */
function Diagnostic({ trap }: { trap: CompilerTrap }) {
  const isWarning = trap.title.startsWith('warning: ');
  return (
    <li className="border-b border-line py-4">
      <p className="font-mono text-[15px] leading-6">
        {trap.code ? (
          <a
            href={`https://doc.rust-lang.org/error_codes/${trap.code}.html`}
            target="_blank"
            rel="noreferrer"
            className="font-bold text-danger underline-offset-4 hover:underline"
          >
            error[{trap.code}]
          </a>
        ) : (
          <span className="font-bold text-warn">{isWarning ? 'warning' : 'chú ý'}</span>
        )}
        : {trap.title.replace(/^warning: /, '')}
      </p>
      <p className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 leading-7">
        <span className="font-mono text-[15px] text-ok">= help:</span>
        <span>{trap.detail}</span>
      </p>
    </li>
  );
}

export default function ChapterDetail({ chapter, progress, onChange, onCelebrate }: ChapterDetailProps) {
  const state = progress.chapters[String(chapter.id)] ?? EMPTY_CHAPTER;
  const [notes, setNotes] = useState(state.notes);
  const [snippet, setSnippet] = useState(state.snippet);
  const textRef = useRef({ notes: state.notes, snippet: state.snippet, dirtyNotes: false, dirtySnippet: false });
  const textTimer = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const flushText = useCallback(() => {
    if (textTimer.current !== null) {
      window.clearTimeout(textTimer.current);
      textTimer.current = null;
    }
    const patch: Partial<Omit<ChapterProgress, 'updatedAt'>> = {};
    if (textRef.current.dirtyNotes) {
      patch.notes = textRef.current.notes;
      textRef.current.dirtyNotes = false;
    }
    if (textRef.current.dirtySnippet) {
      patch.snippet = textRef.current.snippet;
      textRef.current.dirtySnippet = false;
    }
    if (Object.keys(patch).length > 0) {
      onChangeRef.current(chapter.id, patch);
    }
  }, [chapter.id]);

  // Đồng bộ lại nếu cloud sync/import cập nhật notes/snippet từ bên ngoài khi không đang gõ.
  useEffect(() => {
    if (!textRef.current.dirtyNotes && state.notes !== textRef.current.notes) {
      textRef.current.notes = state.notes;
      setNotes(state.notes);
    }
    if (!textRef.current.dirtySnippet && state.snippet !== textRef.current.snippet) {
      textRef.current.snippet = state.snippet;
      setSnippet(state.snippet);
    }
  }, [state.notes, state.snippet]);

  useEffect(() => () => flushText(), [flushText]);

  const scheduleFlush = () => {
    if (textTimer.current !== null) window.clearTimeout(textTimer.current);
    textTimer.current = window.setTimeout(flushText, TEXT_DEBOUNCE_MS);
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    textRef.current.notes = val;
    textRef.current.dirtyNotes = true;
    scheduleFlush();
  };

  const handleSnippetChange = (val: string) => {
    setSnippet(val);
    textRef.current.snippet = val;
    textRef.current.dirtySnippet = true;
    scheduleFlush();
  };

  const challenge = useMemo(() => challengeOf(chapter.id), [chapter.id]);
  const theory = useMemo(() => theoryOf(chapter.id), [chapter.id]);
  const sprintDay = useMemo(() => sprintDayOf(chapter.id), [chapter.id]);
  const [theoryOpen, setTheoryOpen] = useState(true);
  const gate = useMemo(
    () => evaluateChapterGate(chapter, { ...state, notes }),
    [chapter, state, notes],
  );
  const previous = RUST_BOOK.find((c) => c.id === chapter.id - 1);
  const next = RUST_BOOK.find((c) => c.id === chapter.id + 1);
  const heading = 'mb-3 font-slab text-2xl leading-8';
  const hasDebt = state.status === 'done' && state.gateBypassed === true;

  const handleStatusClick = (status: ChapterStatus) => {
    flushText();
    if (status === 'done') {
      if (!gate.canComplete) return;
      const wasDoneClean = state.status === 'done' && !state.gateBypassed;
      onChange(chapter.id, { status: 'done', gateBypassed: false });
      if (!wasDoneClean) {
        const dayCompleted =
          sprintDay !== undefined &&
          sprintDay.chapterIds.every((id) => {
            if (id === chapter.id) return true;
            const c = progress.chapters[String(id)];
            return c?.status === 'done' && !c.gateBypassed;
          });
        onCelebrate(
          dayCompleted && sprintDay
            ? {
                title: `Hoàn thành trọn Ngày ${sprintDay.day}/7!`,
                subtitle: `Bạn đã chinh phục sạch bản chất cả ${sprintDay.chapterIds.length} chương của Ngày ${sprintDay.day}.`,
                xp: 450,
                burst: true,
              }
            : {
                title: `Chinh phục xong Chương ${chapter.id}!`,
                subtitle: hasDebt ? 'Đã xóa sạch Nợ bản chất chương này.' : chapter.title,
                xp: hasDebt ? 160 : 200,
                burst: true,
              },
        );
      }
      return;
    }
    onChange(chapter.id, { status, gateBypassed: false });
  };

  const handleBypassGate = () => {
    onChange(chapter.id, { status: 'done', gateBypassed: true });
    onCelebrate({
      title: `Đã tạm vượt Chương ${chapter.id}`,
      subtitle: 'Đã gắn nhãn Nợ bản chất — hãy quay lại pass Code Arena & ghi chú để xóa nợ.',
      xp: 40,
      burst: false,
    });
  };

  const handleClearDebt = () => {
    if (!gate.canComplete) return;
    onChange(chapter.id, { status: 'done', gateBypassed: false });
    onCelebrate({
      title: `Đã xóa Nợ bản chất Chương ${chapter.id}!`,
      subtitle: 'Hiểu thật sự rồi — tiếp tục giữ nhịp 7 ngày nhé.',
      xp: 160,
      burst: true,
    });
  };

  const handleCodeChange = useCallback(
    (code: string) => onChangeRef.current(chapter.id, { challengeCode: code }),
    [chapter.id],
  );

  const handleChallengePass = useCallback(
    (code: string) => {
      const firstPass = !state.challengePassed;
      onChangeRef.current(chapter.id, {
        challengePassed: true,
        challengeCode: code,
        challengePassedAt: state.challengePassedAt ?? new Date().toISOString(),
        ...(state.status === 'todo' ? { status: 'doing' } : {}),
      });
      onCelebrate({
        title: firstPass ? `PASS Code Arena Chương ${chapter.id}!` : `Chạy thành công Chương ${chapter.id}`,
        subtitle: firstPass
          ? 'rustc xác nhận đúng bản chất. Hoàn tất ghi chú & checklist để mở khóa Đã xong.'
          : 'Mã nguồn biên dịch sạch và pass toàn bộ kiểm chứng.',
        xp: firstPass ? 150 : 0,
        burst: firstPass,
      });
    },
    [chapter.id, onCelebrate, state.challengePassed, state.challengePassedAt, state.status],
  );

  return (
    <article data-ms={milestoneOf(chapter.id)?.id}>
      <header className="bg-ms text-ms-on">
        <div className="wrap grid gap-x-8 py-9 sm:grid-cols-[auto_minmax(0,1fr)]">
          <span aria-hidden className="font-slab text-6xl leading-none sm:text-8xl sm:leading-none">{chapter.id}</span>
          <div className="mt-3 sm:mt-0">
            {sprintDay && (
              <p className="font-mono text-sm uppercase tracking-wider opacity-90">
                Sprint Ngày {sprintDay.day}/7 · {sprintDay.title}
              </p>
            )}
            <h1 className="mt-1 font-slab text-3xl leading-[1.3] sm:text-4xl sm:leading-[1.3]">{chapter.title}</h1>
            <p className="mt-2 text-lg">{chapter.focus}</p>
            <a
              href={chapter.url}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-block bg-ms-on px-5 py-2.5 font-medium text-ms underline-offset-4 hover:underline focus-visible:outline-ms-on"
            >
              Đọc trong The Rust Book: {chapter.bookRef.toLowerCase()}
            </a>
          </div>
        </div>
      </header>

      <div className="border-b border-line">
        <div className="wrap flex flex-wrap items-center justify-between gap-2" role="group" aria-label="Trạng thái chương">
          <div className="flex items-center">
            {STATUSES.map((status) => {
              const locked = status === 'done' && !gate.canComplete && state.status !== 'done';
              return (
                <button
                  key={status}
                  type="button"
                  disabled={locked}
                  aria-pressed={state.status === status}
                  title={locked ? 'Cần vượt qua Cổng bản chất trước khi đánh dấu Đã xong' : undefined}
                  onClick={() => handleStatusClick(status)}
                  className={`-mb-px mr-6 inline-flex items-center gap-1.5 border-b-4 py-3.5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    state.status === status ? 'border-ms-ink font-bold' : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  {locked && <Lock size={14} />}
                  {status === 'done' && gate.canComplete && state.status !== 'done' && <Unlock size={14} className="text-ok" />}
                  {STATUS_LABEL[status]}
                </button>
              );
            })}
          </div>
          {!gate.canComplete && state.status !== 'done' && (
            <button
              type="button"
              onClick={handleBypassGate}
              className="my-2 border border-warn px-2.5 py-1 text-xs font-medium text-warn hover:bg-warn hover:text-white"
            >
              Tạm vượt (Ghi nợ bản chất)
            </button>
          )}
        </div>
      </div>

      {/* Thanh Cổng bản chất (Hard Gate) */}
      <div className={`border-b border-line ${hasDebt ? 'bg-warn/10' : 'bg-surface'}`}>
        <div className="wrap py-3.5">
          {hasDebt ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-warn">
                <AlertTriangle size={16} />
                Chương này đang gắn nhãn <strong>Nợ bản chất</strong> (đã tạm vượt).
                {gate.canComplete
                  ? ' Bạn đã hoàn thành đủ điều kiện — bấm để xóa nợ!'
                  : ` Còn thiếu: ${gate.missing.join(' · ')}.`}
              </p>
              {gate.canComplete && (
                <button type="button" onClick={handleClearDebt} className="btn btn-primary py-1.5 text-sm">
                  <ShieldCheck size={16} /> Xóa nợ bản chất (+160 XP)
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                {gate.canComplete ? <ShieldCheck size={16} className="text-ok" /> : <Lock size={15} className="text-muted" />}
                Cổng bản chất để mở khóa Đã xong:
              </span>
              <span className={gate.challengeDone ? 'font-medium text-ok' : 'text-muted'}>
                {gate.challengeDone ? '✓' : '○'} Pass Code Arena
              </span>
              <span className={gate.notesDone ? 'font-medium text-ok' : 'text-muted'}>
                {gate.notesDone ? '✓' : '○'} Tự giải thích ({gate.notesLength}/{gate.notesRequired} ký tự)
              </span>
              <span className={gate.checklistDone ? 'font-medium text-ok' : 'text-muted'}>
                {gate.checklistDone ? '✓' : '○'} Checklist ({gate.checklistTicked}/{gate.checklistTotal})
              </span>
              {gate.canComplete && state.status !== 'done' && (
                <button
                  type="button"
                  onClick={() => handleStatusClick('done')}
                  className="btn btn-primary ml-auto py-1 text-xs"
                >
                  <Check size={14} /> Chốt Đã xong (+200 XP)
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="wrap grid gap-x-14 gap-y-12 pb-12 pt-10 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-12">
          {theory && (
            <section aria-label="Lý thuyết cô đặc" className="border-2 border-line bg-canvas">
              <button
                type="button"
                onClick={() => setTheoryOpen((v) => !v)}
                aria-expanded={theoryOpen}
                className="flex w-full items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 text-left hover:bg-surface/80"
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen size={18} className="text-ms-ink" />
                  <span className="font-slab text-xl leading-6">Lý thuyết cô đặc ({chapter.bookRef})</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-muted">
                  {theoryOpen ? 'Thu gọn' : 'Mở đọc'}
                  {theoryOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {theoryOpen && (
                <div className="space-y-6 p-4 sm:p-6">
                  <p className="text-lg leading-7 text-ink">{theory.summary}</p>

                  <div className="border-l-4 border-ms bg-surface px-4 py-3 text-[15px] leading-6">
                    <p className="flex items-center gap-1.5 font-bold text-ms-ink">
                      <Lightbulb size={16} /> Tư duy cốt lõi (Mental Model)
                    </p>
                    <p className="mt-1 text-ink">{theory.mentalModel}</p>
                  </div>

                  <div className="space-y-6">
                    {theory.sections.map((sec) => (
                      <div key={sec.heading} className="border-t border-line pt-5 first:border-t-0 first:pt-0">
                        <h3 className="text-lg font-bold leading-6 text-ink">{sec.heading}</h3>
                        <p className="mt-2 whitespace-pre-line text-[16px] leading-7 text-ink">{sec.essence}</p>
                        {sec.code && (
                          <pre className="mt-3 overflow-x-auto border border-line bg-surface p-3.5 font-mono text-[13.5px] leading-6 text-ink">
                            <code>{sec.code}</code>
                          </pre>
                        )}
                        <p className="mt-2.5 text-[15px] leading-6 text-ms-ink">
                          <strong>Chốt nhanh:</strong> {sec.keyTakeaway}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {challenge && (
            <CodeArena
              challenge={challenge}
              savedCode={state.challengeCode}
              passed={state.challengePassed === true}
              onCodeChange={handleCodeChange}
              onPass={handleChallengePass}
            />
          )}

          <section>
            <h2 className={heading}>Học xong chương này, bạn làm được</h2>
            <ul className="max-w-[65ch] list-[square] space-y-2 pl-5 text-lg leading-7 marker:text-ms-ink">
              {chapter.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className={heading}>Compiler sẽ mắng bạn vì</h2>
            <ul className="border-t border-line">
              {chapter.traps.map((trap) => (
                <Diagnostic key={trap.title} trap={trap} />
              ))}
            </ul>
          </section>

          <section>
            <h2 className={heading}>Vở ghi bản chất</h2>
            <label className="block">
              <span className="mb-2 flex items-baseline justify-between gap-2 text-muted">
                <span>Diễn đạt lại bản chất bằng lời của bạn (dùng để review code AI)</span>
                <span className={`font-mono text-xs ${gate.notesDone ? 'font-bold text-ok' : 'text-warn'}`}>
                  {gate.notesLength}/{gate.notesRequired} ký tự
                </span>
              </span>
              <textarea
                value={notes}
                onChange={(e) => handleNotesChange(e.target.value)}
                onBlur={flushText}
                rows={8}
                className="field ruled resize-y text-lg leading-8"
                placeholder="Viết lại bằng lời của bạn: cơ chế cốt lõi là gì? Khi AI sinh code sai phần này thì dấu hiệu là gì?"
              />
            </label>
            <label className="mt-6 block">
              <span className="mb-2 block text-muted">Đoạn code đáng nhớ</span>
              <textarea
                value={snippet}
                onChange={(e) => handleSnippetChange(e.target.value)}
                onBlur={flushText}
                rows={9}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                className="field resize-y bg-surface font-mono leading-6"
                placeholder={'fn main() {\n    println!("Hello");\n}'}
              />
            </label>
            <p className="mt-2 text-[15px] text-muted">Tự lưu. Đừng ghi mật khẩu hoặc thông tin nội bộ công ty.</p>
          </section>
        </div>

        <aside className="space-y-10">
          <section>
            <h2 className={heading}>Luyện tập</h2>
            <ul className="border-t border-line">
              {chapterChecklist(chapter).map((item) => (
                <CheckRow
                  key={item.id}
                  item={item}
                  checked={state.checklist[item.id] === true}
                  onToggle={() => onChange(chapter.id, { checklist: { [item.id]: !state.checklist[item.id] } })}
                />
              ))}
            </ul>
            {chapter.rustlingsTopics.length > 0 && (
              <p className="mt-3 text-[15px] leading-6 text-muted">
                Gõ <code className="font-mono text-ink">rustlings</code> trong thư mục bài tập để bật chế độ watch, lưu file là tự kiểm tra lại.
              </p>
            )}
          </section>
          <section>
            <h2 className={heading}>Mẹo</h2>
            <ul className="space-y-3 leading-6">
              {chapter.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className={heading}>Đọc thêm</h2>
            <ul className="space-y-2">
              {chapter.extraLinks.map((link) => (
                <li key={link.url}>
                  <a href={link.url} target="_blank" rel="noreferrer" className="link">{link.label}</a>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <nav aria-label="Chuyển chương" className="border-t border-line">
        <div className="wrap flex justify-between gap-6 py-6">
          {previous ? (
            <a href={`#/chapter/${previous.id}`} className="link">Chương {previous.id}: {previous.title}</a>
          ) : (
            <span />
          )}
          {next && <a href={`#/chapter/${next.id}`} className="link text-right">Chương {next.id}: {next.title}</a>}
        </div>
      </nav>
    </article>
  );
}
