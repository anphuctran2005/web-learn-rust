import { Hammer, LayoutDashboard, Map as MapIcon, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MILESTONES } from '../data/milestones';
import { RUST_BOOK } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, overallPercent } from '../services/progress';
import type { Chapter, ChapterStatus, ProgressPayload } from '../types';
import { ProgressBar, StatusIcon } from './ui';

type Filter = 'all' | ChapterStatus;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'todo', label: STATUS_LABEL.todo },
  { id: 'doing', label: STATUS_LABEL.doing },
  { id: 'done', label: STATUS_LABEL.done },
];

const NAV = [
  { href: '#/', label: 'Tổng quan', Icon: LayoutDashboard },
  { href: '#/timeline', label: 'Lộ trình 8 tuần', Icon: MapIcon },
  { href: '#/projects', label: 'Dự án', Icon: Hammer },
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

export default function Sidebar({ progress, currentHref, open, onClose }: SidebarProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const percent = overallPercent(progress);

  const groups = useMemo(
    () =>
      MILESTONES.map((milestone) => ({
        milestone,
        chapters: RUST_BOOK.filter(
          (c) =>
            milestone.chapterIds.includes(c.id) &&
            (filter === 'all' || progress.chapters[String(c.id)]?.status === filter) &&
            matches(c, query),
        ),
      })).filter((group) => group.chapters.length > 0),
    [filter, progress, query],
  );

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-80 max-w-[88vw] flex-col border-r border-line bg-panel lg:sticky lg:top-0 lg:z-0 lg:flex lg:h-dvh lg:shrink-0`}
      >
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between">
            <a href="#/" onClick={onClose} className="font-mono text-sm font-bold text-ink">
              rust<span className="text-rust">::</span>tracker
            </a>
            <button type="button" className="p-1 text-muted hover:text-ink lg:hidden" onClick={onClose} aria-label="Đóng menu">
              <X size={18} />
            </button>
          </div>
          <div className="mb-2 mt-4 flex items-baseline justify-between text-sm">
            <span className="text-muted">Tiến độ tổng</span>
            <span className="font-mono font-medium tabular-nums">{percent}%</span>
          </div>
          <ProgressBar value={countDone(progress)} max={RUST_BOOK.length} label="Tiến độ tổng" />
        </div>

        <nav aria-label="Trang chính" className="border-b border-line p-2">
          {NAV.map(({ href, label, Icon }) => (
            <a
              key={href}
              href={href}
              onClick={onClose}
              aria-current={currentHref === href ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                currentHref === href ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon size={16} aria-hidden />
              {label}
            </a>
          ))}
        </nav>

        <div className="space-y-2 border-b border-line p-3">
          <label className="relative block">
            <span className="sr-only">Tìm chương</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm chương, bài tập, mã lỗi"
              className="field pl-9"
            />
          </label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc theo trạng thái">
            {FILTERS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={`whitespace-nowrap rounded px-2 py-1 text-xs transition-colors ${
                  filter === id ? 'bg-ink font-medium text-panel' : 'text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="21 chương" className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:thin]">
          {groups.length === 0 && <p className="px-3 py-6 text-sm text-muted">Không có chương nào khớp bộ lọc.</p>}
          {groups.map(({ milestone, chapters }) => (
            <section key={milestone.id} className="mb-3">
              <h2 className="flex items-baseline justify-between px-3 py-1.5 text-xs font-semibold text-muted">
                {milestone.title}
                <span className="font-mono font-normal tabular-nums">
                  {countDone(progress, milestone.chapterIds)}/{milestone.chapterIds.length}
                </span>
              </h2>
              <ul>
                {chapters.map((chapter) => {
                  const href = `#/chapter/${chapter.id}`;
                  const status = progress.chapters[String(chapter.id)]?.status ?? 'todo';
                  return (
                    <li key={chapter.id}>
                      <a
                        href={href}
                        onClick={onClose}
                        aria-current={currentHref === href ? 'page' : undefined}
                        className={`flex items-center gap-2.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                          currentHref === href ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
                        }`}
                      >
                        <StatusIcon status={status} />
                        <span className="w-5 shrink-0 text-right font-mono text-xs tabular-nums">{chapter.id}</span>
                        <span className="truncate">{chapter.title}</span>
                        <span className="sr-only">({STATUS_LABEL[status]})</span>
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
}
