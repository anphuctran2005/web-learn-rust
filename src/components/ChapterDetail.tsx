import { milestoneOf } from '../data/milestones';
import { RUST_BOOK, chapterChecklist } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { EMPTY_CHAPTER } from '../services/progress';
import type { Chapter, ChapterProgress, ChapterStatus, CompilerTrap, ProgressPayload } from '../types';
import { CheckRow } from './ui';

const STATUSES: ChapterStatus[] = ['todo', 'doing', 'done'];

interface ChapterDetailProps {
  chapter: Chapter;
  progress: ProgressPayload;
  onChange: (id: number, patch: Partial<Omit<ChapterProgress, 'updatedAt'>>) => void;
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

export default function ChapterDetail({ chapter, progress, onChange }: ChapterDetailProps) {
  const state = progress.chapters[String(chapter.id)] ?? EMPTY_CHAPTER;
  const previous = RUST_BOOK.find((c) => c.id === chapter.id - 1);
  const next = RUST_BOOK.find((c) => c.id === chapter.id + 1);
  const heading = 'mb-3 font-slab text-2xl leading-8';

  return (
    <article data-ms={milestoneOf(chapter.id)?.id}>
      <header className="bg-ms text-ms-on">
        <div className="wrap grid gap-x-8 py-9 sm:grid-cols-[auto_minmax(0,1fr)]">
          <span aria-hidden className="font-slab text-6xl leading-none sm:text-8xl sm:leading-none">{chapter.id}</span>
          <div className="mt-3 sm:mt-0">
            <h1 className="font-slab text-3xl leading-[1.3] sm:text-4xl sm:leading-[1.3]">{chapter.title}</h1>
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
        <div className="wrap flex" role="group" aria-label="Trạng thái chương">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={state.status === status}
              onClick={() => onChange(chapter.id, { status })}
              className={`-mb-px mr-6 border-b-4 py-3.5 transition-colors ${
                state.status === status ? 'border-ms-ink font-bold' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {STATUS_LABEL[status]}
            </button>
          ))}
        </div>
      </div>

      <div className="wrap grid gap-x-14 gap-y-12 pb-12 pt-10 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-12">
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
            <h2 className={heading}>Vở ghi</h2>
            <label className="block">
              <span className="mb-2 block text-muted">Hiểu được gì, còn vướng gì</span>
              <textarea
                value={state.notes}
                onChange={(e) => onChange(chapter.id, { notes: e.target.value })}
                rows={8}
                className="field ruled resize-y text-lg leading-8"
                placeholder="Diễn đạt lại bằng lời của bạn, không chép từ sách."
              />
            </label>
            <label className="mt-6 block">
              <span className="mb-2 block text-muted">Đoạn code đáng nhớ</span>
              <textarea
                value={state.snippet}
                onChange={(e) => onChange(chapter.id, { snippet: e.target.value })}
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
