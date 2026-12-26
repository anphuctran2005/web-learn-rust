import { MILESTONES, milestoneOf } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK } from '../data/rustBook';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, currentStreak, localDay, nextChapterId, overallPercent } from '../services/progress';
import type { ProgressPayload } from '../types';
import { ChapterMark } from './ui';

export default function Dashboard({ progress }: { progress: ProgressPayload }) {
  const today = localDay(new Date());
  const done = countDone(progress);
  const statusOf = (id: number) => progress.chapters[String(id)]?.status ?? 'todo';
  const next = RUST_BOOK.find((c) => c.id === nextChapterId(progress));
  const resuming = next !== undefined && statusOf(next.id) === 'doing';
  const week = MILESTONES.flatMap((m) => m.weeks).find((w) => next && w.chapterIds.includes(next.id));
  const streak = currentStreak(progress.pomodoro.activeDays, today);
  const studiedToday = progress.pomodoro.activeDays.includes(today);
  const sessions = progress.pomodoro.completedSessions[today] ?? 0;

  return (
    <>
      <section data-ms={next ? milestoneOf(next.id)?.id : 'foundation'} className="bg-ms text-ms-on">
        <div className="wrap py-10 sm:py-14">
          {next ? (
            <>
              <p className="text-lg">
                {resuming ? 'Đang học dở' : done === 0 ? 'Bắt đầu từ' : 'Tiếp theo'} chương {next.id}
                {week && `, tuần ${week.week}`}
              </p>
              <h1 className="mt-2 max-w-3xl font-slab text-4xl leading-[1.25] sm:text-5xl sm:leading-[1.25]">{next.title}</h1>
              <p className="mt-3 max-w-xl text-lg">{next.focus}</p>
              <a
                href={`#/chapter/${next.id}`}
                className="mt-7 inline-block bg-ms-on px-6 py-3 text-lg font-medium text-ms underline-offset-4 hover:underline focus-visible:outline-ms-on"
              >
                {done === 0 && !resuming ? 'Bắt đầu học' : 'Học tiếp'}
              </a>
            </>
          ) : (
            <>
              <h1 className="max-w-3xl font-slab text-4xl leading-[1.25] sm:text-5xl sm:leading-[1.25]">Bạn đã học xong cả 21 chương</h1>
              <a href="#/projects" className="mt-7 inline-block bg-ms-on px-6 py-3 text-lg font-medium text-ms underline-offset-4 hover:underline focus-visible:outline-ms-on">
                Làm tiếp các dự án
              </a>
            </>
          )}
        </div>
      </section>

      <div className="wrap pb-16">
        <section aria-label="Tiến độ 21 chương" className="flex flex-wrap gap-x-5 gap-y-6 pt-10 xl:flex-nowrap">
          {MILESTONES.map((m) => (
            <div key={m.id} data-ms={m.id} style={{ flexGrow: m.chapterIds.length }} className="basis-64 xl:basis-0">
              <h2 className="mb-2 flex items-baseline justify-between gap-2 whitespace-nowrap font-bold text-ms-ink">
                {m.title}
                <span className="font-mono text-sm font-normal tabular-nums">
                  {countDone(progress, m.chapterIds)}/{m.chapterIds.length}
                </span>
              </h2>
              <ol className="flex gap-1">
                {m.chapterIds.map((id) => {
                  const title = RUST_BOOK.find((c) => c.id === id)?.title;
                  return (
                    <li key={id} className="flex-1">
                      <a href={`#/chapter/${id}`} title={title} aria-label={`Chương ${id}: ${title} (${STATUS_LABEL[statusOf(id)]})`} className="block hover:bg-surface">
                        <ChapterMark id={id} status={statusOf(id)} className="h-14 w-full" />
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </section>

        <p className="mt-8 max-w-3xl text-xl leading-8">
          Đã xong <strong>{done}/{RUST_BOOK.length} chương</strong> ({overallPercent(progress)}%).{' '}
          {streak > 0 ? (
            <>
              Chuỗi học <strong>{streak} ngày</strong>, {studiedToday ? 'hôm nay đã tính.' : 'học hôm nay để giữ chuỗi.'}
            </>
          ) : (
            'Tick một mục bất kỳ để bắt đầu chuỗi ngày học.'
          )}{' '}
          {sessions > 0 && (
            <>
              Hôm nay <strong>{sessions} phiên</strong> tập trung.
            </>
          )}
        </p>

        <section className="mt-14">
          <h2 className="border-b-2 border-ink pb-2 font-slab text-2xl">Bốn dự án</h2>
          <ul>
            {PROJECTS.map((project) => {
              const steps = progress.projects[project.id]?.steps ?? {};
              const count = project.steps.filter((s) => steps[s.id]).length;
              return (
                <li
                  key={project.id}
                  data-ms={MILESTONES.find((m) => m.projectIds.includes(project.id))?.id}
                  className="grid gap-x-8 gap-y-2 border-b border-line py-4 sm:grid-cols-[16rem_minmax(0,1fr)_auto] sm:items-center"
                >
                  <a href="#/projects" className="link text-lg font-bold">{project.title}</a>
                  <p className="text-muted">{project.summary}</p>
                  <div className="flex items-center gap-1" role="img" aria-label={`Xong ${count} trong ${project.steps.length} bước`}>
                    {project.steps.map((s) => (
                      <span key={s.id} className={`size-3.5 border ${steps[s.id] ? 'border-ms bg-ms' : 'border-line'}`} />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
