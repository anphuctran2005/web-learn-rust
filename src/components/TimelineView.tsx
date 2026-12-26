import { MILESTONES } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { nextChapterId } from '../services/progress';
import type { ProgressPayload } from '../types';
import { ChapterMark } from './ui';

export default function TimelineView({ progress }: { progress: ProgressPayload }) {
  const nextId = nextChapterId(progress);
  return (
    <div className="wrap pb-16 pt-10">
      <h1 className="font-slab text-4xl leading-tight">Lộ trình 8 tuần</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">Nếu một tuần quá tải, hãy lùi lịch thay vì bỏ bài tập.</p>

      {MILESTONES.map((milestone) => (
        <section key={milestone.id} data-ms={milestone.id} className="mt-12">
          <header className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b-2 border-ms">
            <h2 className="bg-ms px-4 py-2 font-slab text-xl text-ms-on">{milestone.title}</h2>
            <p className="py-1">{milestone.goal}</p>
          </header>
          <ol>
            {milestone.weeks.map((week) => {
              const current = nextId !== null && week.chapterIds.includes(nextId);
              const project = PROJECTS.find((p) => p.id === week.projectId);
              return (
                <li
                  key={week.week}
                  className={`grid gap-x-8 gap-y-3 border-b border-line px-4 py-6 sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.3fr)] ${current ? 'bg-surface' : ''}`}
                >
                  <span className="font-slab text-5xl leading-none text-ms-ink">
                    <span className="sr-only">Tuần </span>
                    {week.week}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold leading-6">{week.title}</h3>
                    {current && <p className="mt-1 text-ms-ink">Bạn đang ở tuần này</p>}
                    {project && (
                      <p className="mt-2 text-[15px]">
                        Dự án: <a href="#/projects" className="link">{project.title}</a>
                      </p>
                    )}
                  </div>
                  <ul className="space-y-1.5">
                    {week.chapterIds.map((id) => {
                      const status = progress.chapters[String(id)]?.status ?? 'todo';
                      return (
                        <li key={id}>
                          <a href={`#/chapter/${id}`} className="group flex items-center gap-3">
                            <ChapterMark id={id} status={status} />
                            <span className="underline-offset-4 group-hover:underline">{RUST_BOOK.find((c) => c.id === id)?.title}</span>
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
        </section>
      ))}
    </div>
  );
}
