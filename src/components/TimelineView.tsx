import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { RUST_BOOK } from '../data/rustBook';
import { SPRINT_DAYS, getSprintStats } from '../data/sprint';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, nextChapterId } from '../services/progress';
import type { ProgressPayload } from '../types';
import { ChapterMark } from './ui';

export default function TimelineView({ progress }: { progress: ProgressPayload }) {
  const nextId = nextChapterId(progress);
  const sprint = getSprintStats(progress, new Date());

  return (
    <div className="wrap pb-16 pt-10">
      <h1 className="font-slab text-4xl leading-tight">Lộ trình Sprint 7 ngày</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        21 chương chia gọn thành 7 ngày (3 chương/ngày, ~3.5–4 giờ/ngày). Mỗi chương đều có bài Code Arena chạy{' '}
        <code className="font-mono text-ink">rustc</code> thật và Cổng bản chất bắt buộc.
      </p>

      <ol className="mt-10 border-t-2 border-ink">
        {SPRINT_DAYS.map((day) => {
          const doneInDay = countDone(progress, day.chapterIds);
          const allDone = doneInDay === day.chapterIds.length;
          const isToday = sprint.active && sprint.currentDay === day.day;
          const isPastAndIncomplete = sprint.active && sprint.currentDay > day.day && !allDone;
          const isCurrentFocus = nextId !== null && day.chapterIds.includes(nextId);

          return (
            <li
              key={day.day}
              data-ms={day.milestoneId}
              className={`grid gap-x-8 gap-y-4 border-b border-line px-4 py-6 sm:grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1.35fr)] ${
                isToday || isCurrentFocus ? 'bg-surface' : ''
              }`}
            >
              <div>
                <span className="font-mono text-xs font-bold uppercase text-muted">Ngày</span>
                <div className="font-slab text-5xl leading-none text-ms-ink">{day.day}</div>
                <p className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-muted">
                  <Clock size={12} /> ~{day.estimatedHours}h
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold leading-6">{day.title}</h2>
                  {isToday && (
                    <span className="bg-ms px-2 py-0.5 font-mono text-xs font-bold text-ms-on">HÔM NAY</span>
                  )}
                  {allDone && (
                    <span className="inline-flex items-center gap-1 bg-ok px-2 py-0.5 font-mono text-xs font-bold text-white">
                      <CheckCircle2 size={12} /> XONG NGÀY
                    </span>
                  )}
                  {isPastAndIncomplete && (
                    <span className="inline-flex items-center gap-1 bg-danger px-2 py-0.5 font-mono text-xs font-bold text-white">
                      <AlertTriangle size={12} /> TRỄ HẠN
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[15px] leading-6 text-muted">{day.focus}</p>
                <p className="mt-2 font-mono text-xs text-ms-ink">
                  Tiến độ ngày: {doneInDay}/{day.chapterIds.length} chương
                </p>
              </div>

              <ul className="space-y-2">
                {day.chapterIds.map((id) => {
                  const state = progress.chapters[String(id)];
                  const status = state?.status ?? 'todo';
                  const debt = status === 'done' && state?.gateBypassed === true;
                  const passed = state?.challengePassed === true;
                  return (
                    <li key={id}>
                      <a href={`#/chapter/${id}`} className="group flex items-center gap-3">
                        <ChapterMark id={id} status={status} debt={debt} />
                        <span className="min-w-0 flex-1 underline-offset-4 group-hover:underline">
                          {RUST_BOOK.find((c) => c.id === id)?.title}
                        </span>
                        {debt ? (
                          <span className="font-mono text-xs font-bold text-warn">Nợ bản chất</span>
                        ) : passed ? (
                          <span className="font-mono text-xs font-bold text-ok">PASS</span>
                        ) : null}
                        <span className="sr-only">({STATUS_LABEL[status]})</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
