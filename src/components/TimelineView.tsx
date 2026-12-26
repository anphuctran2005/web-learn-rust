import { Hammer } from 'lucide-react';
import { MILESTONES } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, nextChapterId } from '../services/progress';
import type { ProgressPayload } from '../types';
import { StatusIcon } from './ui';

export default function TimelineView({ progress }: { progress: ProgressPayload }) {
  const nextId = nextChapterId(progress);
  return (
    <div>
      <h1 className="text-2xl font-semibold sm:text-3xl">Lộ trình 8 tuần</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Nếu một tuần quá tải, hãy lùi lịch thay vì bỏ bài tập.
      </p>
      <div className="mt-8 space-y-10">
        {MILESTONES.map((milestone) => (
          <section key={milestone.id}>
            <header className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
              <h2 className="text-lg font-semibold">{milestone.title}</h2>
              <span className="text-sm text-muted">
                {countDone(progress, milestone.chapterIds)}/{milestone.chapterIds.length} chương
              </span>
              <p className="w-full text-sm text-muted">{milestone.goal}</p>
            </header>
            <ol className="grid gap-4 xl:grid-cols-2">
              {milestone.weeks.map((week) => {
                const current = nextId !== null && week.chapterIds.includes(nextId);
                const project = PROJECTS.find((p) => p.id === week.projectId);
                return (
                  <li key={week.week} className={`panel p-4 ${current ? 'border-rust' : ''}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-medium">
                        <span className="font-mono text-rust">Tuần {week.week}</span> {week.title}
                      </h3>
                      {current && <span className="shrink-0 text-xs font-medium text-rust-soft">Bạn đang ở đây</span>}
                    </div>
                    <ul className="mt-3">
                      {week.chapterIds.map((id) => {
                        const status = progress.chapters[String(id)]?.status ?? 'todo';
                        return (
                          <li key={id}>
                            <a href={`#/chapter/${id}`} className="flex items-center gap-3 rounded py-1.5 text-sm hover:text-rust-soft">
                              <StatusIcon status={status} />
                              <span className="w-5 text-right font-mono text-xs tabular-nums text-muted">{id}</span>
                              <span className="min-w-0 flex-1">{RUST_BOOK.find((c) => c.id === id)?.title}</span>
                              <span className="text-xs text-muted">{STATUS_LABEL[status]}</span>
                            </a>
                          </li>
                        );
                      })}
                      {project && (
                        <li>
                          <a href="#/projects" className="mt-1 flex items-center gap-3 border-t border-line pt-3 text-sm hover:text-rust-soft">
                            <Hammer size={16} className="text-muted" aria-hidden />
                            Dự án: {project.title}
                          </a>
                        </li>
                      )}
                    </ul>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
