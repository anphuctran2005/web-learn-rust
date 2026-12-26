import { ArrowLeft, ArrowRight, BookOpen, TriangleAlert } from 'lucide-react';
import { RUST_BOOK, chapterChecklist } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { EMPTY_CHAPTER } from '../services/progress';
import type { Chapter, ChapterProgress, ChapterStatus, ProgressPayload } from '../types';
import { CheckRow, DocLink, StatusIcon } from './ui';

const STATUSES: ChapterStatus[] = ['todo', 'doing', 'done'];

interface ChapterDetailProps {
  chapter: Chapter;
  progress: ProgressPayload;
  onChange: (id: number, patch: Partial<Omit<ChapterProgress, 'updatedAt'>>) => void;
}

export default function ChapterDetail({ chapter, progress, onChange }: ChapterDetailProps) {
  const state = progress.chapters[String(chapter.id)] ?? EMPTY_CHAPTER;
  const checklist = chapterChecklist(chapter);
  const previous = RUST_BOOK.find((c) => c.id === chapter.id - 1);
  const next = RUST_BOOK.find((c) => c.id === chapter.id + 1);

  return (
    <article>
      <header className="border-b border-line pb-6">
        <p className="text-sm text-muted">Trong sách: {chapter.bookRef}</p>
        <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
          <span className="font-mono text-rust">{chapter.id}.</span> {chapter.title}
        </h1>
        <p className="mt-2 text-muted">{chapter.focus}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a href={chapter.url} target="_blank" rel="noreferrer" className="btn btn-primary">
            <BookOpen size={16} aria-hidden /> Mở The Rust Book
          </a>
          <div className="flex rounded-md border border-line p-0.5" role="group" aria-label="Trạng thái chương">
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={state.status === status}
                onClick={() => onChange(chapter.id, { status })}
                className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm transition-colors ${
                  state.status === status ? 'bg-raised font-medium text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <StatusIcon status={status} size={14} />
                {STATUS_LABEL[status]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="mb-3 text-lg font-semibold">Mục tiêu</h2>
            <ul className="list-disc space-y-2 pl-5 leading-7 marker:text-rust">
              {chapter.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <TriangleAlert size={18} className="text-doing" aria-hidden /> Bẫy compiler
            </h2>
            <dl className="panel divide-y divide-line">
              {chapter.traps.map((trap) => (
                <div key={trap.title} className="p-4">
                  <dt className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-medium">
                    {trap.code && (
                      <a
                        href={`https://doc.rust-lang.org/error_codes/${trap.code}.html`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-sm text-danger underline-offset-4 hover:underline"
                      >
                        {trap.code}
                      </a>
                    )}
                    {trap.title}
                  </dt>
                  <dd className="mt-1 text-sm leading-6 text-muted">{trap.detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="space-y-5">
            <h2 className="text-lg font-semibold">Ghi chú của bạn</h2>
            <label className="block">
              <span className="mb-2 block text-sm text-muted">Hiểu được gì, còn vướng gì</span>
              <textarea
                value={state.notes}
                onChange={(e) => onChange(chapter.id, { notes: e.target.value })}
                rows={7}
                className="field resize-y leading-6"
                placeholder="Diễn đạt lại bằng lời của bạn, không chép từ sách."
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-muted">Snippet Rust</span>
              <textarea
                value={state.snippet}
                onChange={(e) => onChange(chapter.id, { snippet: e.target.value })}
                rows={9}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                className="field resize-y font-mono leading-6"
                placeholder={'fn main() {\n    println!("Hello");\n}'}
              />
            </label>
            <p className="text-sm text-muted">Tự lưu trên máy này. Không ghi thông tin nội bộ công ty hoặc mật khẩu.</p>
          </section>
        </div>

        <aside className="space-y-8">
          <section>
            <h2 className="mb-1 text-lg font-semibold">Luyện tập No-AI</h2>
            <ul className="divide-y divide-line">
              {checklist.map((item) => (
                <CheckRow
                  key={item.id}
                  item={item}
                  checked={state.checklist[item.id] === true}
                  onToggle={() => onChange(chapter.id, { checklist: { [item.id]: !state.checklist[item.id] } })}
                />
              ))}
            </ul>
            {chapter.rustlingsTopics.length > 0 && (
              <p className="mt-3 text-sm leading-6 text-muted">
                Chạy <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-ink">rustlings</code> trong thư mục bài tập
                để vào chế độ watch: lưu file là tự kiểm tra lại.
              </p>
            )}
          </section>
          <section>
            <h2 className="mb-3 text-lg font-semibold">Mẹo</h2>
            <ul className="space-y-3 text-sm leading-6 text-muted">
              {chapter.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="mb-3 text-lg font-semibold">Đọc thêm</h2>
            <ul className="space-y-2">
              {chapter.extraLinks.map((link) => (
                <li key={link.url}>
                  <DocLink href={link.url}>{link.label}</DocLink>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <nav aria-label="Chuyển chương" className="mt-12 flex justify-between gap-4 border-t border-line pt-5 text-sm">
        {previous ? (
          <a href={`#/chapter/${previous.id}`} className="flex items-center gap-2 text-muted hover:text-ink">
            <ArrowLeft size={16} aria-hidden /> {previous.id}. {previous.title}
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={`#/chapter/${next.id}`} className="flex items-center gap-2 text-right text-muted hover:text-ink">
            {next.id}. {next.title} <ArrowRight size={16} aria-hidden />
          </a>
        )}
      </nav>
    </article>
  );
}
