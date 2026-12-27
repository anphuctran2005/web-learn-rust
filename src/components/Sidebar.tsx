import { X } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { MILESTONES } from '../data/milestones';
import { RUST_BOOK } from '../data/rustBook';
import { sprintDayOf } from '../data/sprint';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, overallPercent } from '../services/progress';
import type { Chapter, ChapterStatus, ProgressPayload } from '../types';
import { ChapterMark } from './ui';

type Filter = 'all' | ChapterStatus | 'debt';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'todo', label: STATUS_LABEL.todo },
  { id: 'doing', label: STATUS_LABEL.doing },
  { id: 'done', label: STATUS_LABEL.done },
  { id: 'debt', label: 'Nợ' },
];

export const NAV = [
  { href: '#/', label: 'Tổng quan' },
  { href: '#/timeline', label: 'Lộ trình' },
  { href: '#/projects', label: 'Dự án' },
];

/** Bỏ dấu để gõ "lap trinh" vẫn tìm được "Lập trình". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
}

function matches(chapter: Chapter, query: string): boolean {
  const haystack = [chapter.id, chapter.title, chapter.focus, ...chapter.rustlingsTopics, ...chapter.traps.map((t) => t.code)];
  return fold(haystack.join(' ')).includes(fold(query.trim()));
}

interface SidebarProps {
  progress: ProgressPayload;
  currentHref: string;
  open: boolean;
  onClose: () => void;
}

const Sidebar = memo(function Sidebar({ progress, currentHref, open, onClose }: SidebarProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const groups = useMemo(
    () =>
      MILESTONES.map((milestone) => ({
        milestone,
        chapters: RUST_BOOK.filter(
          (c) =>
            milestone.chapterIds.includes(c.id) &&
            (filter === 'all' ||
              (filter === 'debt'
                ? progress.chapters[String(c.id)]?.status === 'done' && progress.chapters[String(c.id)]?.gateBypassed === true
                : progress.chapters[String(c.id)]?.status === filter)) &&
            matches(c, query),
        ),
      })).filter((group) => group.chapters.length > 0),
    [filter, progress, query],
  );

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-80 max-w-[88vw] flex-col border-r border-line bg-canvas lg:sticky lg:top-14 lg:z-0 lg:flex lg:h-[calc(100dvh-3.5rem)] lg:shrink-0`}
      >
        <div className="border-b border-line lg:hidden">
          <button type="button" className="float-right p-4" onClick={onClose} aria-label="Đóng menu">
            <X size={20} />
          </button>
          <nav aria-label="Trang chính" className="flex flex-col p-2">
            {NAV.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                onClick={onClose}
                aria-current={currentHref === href ? 'page' : undefined}
                className={`px-2 py-2 ${currentHref === href ? 'font-bold' : ''}`}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-b border-line p-4">
          <p className="flex justify-between text-[15px]">
            <span>
              Đã xong {countDone(progress)} trong {RUST_BOOK.length} chương
            </span>
            <span className="font-mono tabular-nums">{overallPercent(progress)}%</span>
          </p>
          <input
            type="search"
            aria-label="Tìm chương"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên, bài tập, mã lỗi"
            className="field"
          />
          <div className="flex justify-between text-sm" role="group" aria-label="Lọc theo trạng thái">
            {FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`border-b-2 py-0.5 transition-colors ${
                  filter === id ? 'border-ink font-medium' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="21 chương" className="min-h-0 flex-1 overflow-y-auto pb-6 [scrollbar-width:thin]">
          {groups.length === 0 && <p className="p-4 text-muted">Không có chương nào khớp.</p>}
          {groups.map(({ milestone, chapters }) => (
            <section key={milestone.id} data-ms={milestone.id}>
              <h2 className="px-4 pb-1.5 pt-5 font-bold text-ms-ink">{milestone.title}</h2>
              <ul>
                {chapters.map((chapter) => {
                  const href = `#/chapter/${chapter.id}`;
                  const state = progress.chapters[String(chapter.id)];
                  const status = state?.status ?? 'todo';
                  const debt = status === 'done' && state?.gateBypassed === true;
                  const day = sprintDayOf(chapter.id);
                  const current = currentHref === href;
                  return (
                    <li key={chapter.id}>
                      <a
                        href={href}
                        onClick={onClose}
                        aria-current={current ? 'page' : undefined}
                        className={`flex items-center gap-3 px-4 py-1 text-[15px] leading-5 ${current ? 'bg-surface font-medium' : 'hover:bg-surface'}`}
                      >
                        <ChapterMark id={chapter.id} status={status} debt={debt} />
                        <span className="min-w-0 flex-1">
                          {chapter.title}
                          <span className="sr-only"> ({STATUS_LABEL[status]})</span>
                        </span>
                        {day && <span className="font-mono text-[11px] text-muted">N{day.day}</span>}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>
      </aside>
    </>
  );
});

export default Sidebar;
