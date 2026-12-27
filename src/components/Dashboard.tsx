import { MILESTONES, milestoneOf } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK } from '../data/rustBook';
import { getSprintStats, sprintDayOf } from '../data/sprint';
import { STATUS_LABEL } from '../services/exporter';
import { countDone, currentStreak, localDay, nextChapterId, overallPercent } from '../services/progress';
import type { ProgressPayload, SprintConfig } from '../types';
import SprintBanner from './SprintBanner';
import { ChapterMark } from './ui';

interface DashboardProps {
  progress: ProgressPayload;
  onStartSprint: (config: Omit<SprintConfig, 'updatedAt'>) => void;
}

export default function Dashboard({ progress, onStartSprint }: DashboardProps) {
  const now = new Date();
  const today = localDay(now);
  const done = countDone(progress);
  const statusOf = (id: number) => progress.chapters[String(id)]?.status ?? 'todo';
  const debtOf = (id: number) => progress.chapters[String(id)]?.status === 'done' && progress.chapters[String(id)]?.gateBypassed === true;
  const next = RUST_BOOK.find((c) => c.id === nextChapterId(progress));
  const resuming = next !== undefined && statusOf(next.id) === 'doing';
  const sprintDay = next ? sprintDayOf(next.id) : undefined;
  const sprint = getSprintStats(progress, now);
  const streak = currentStreak(progress.pomodoro.activeDays, today);
  const studiedToday = progress.pomodoro.activeDays.includes(today);
  const sessions = progress.pomodoro.completedSessions[today] ?? 0;

  return (
    <>
      <SprintBanner progress={progress} onStartSprint={onStartSprint} />

      <section data-ms={next ? milestoneOf(next.id)?.id : 'foundation'} className="bg-ms text-ms-on">
        <div className="wrap py-10 sm:py-14">
          {next ? (
            <>
              <p className="text-lg">
                {resuming ? 'Đang học dở' : done === 0 ? 'Bắt đầu từ' : 'Tiếp theo'} chương {next.id}
                {sprintDay && ` · Ngày ${sprintDay.day}/7`}
              </p>
              <h1 className="mt-2 max-w-3xl font-slab text-4xl leading-[1.25] sm:text-5xl sm:leading-[1.25]">{next.title}</h1>
              <p className="mt-3 max-w-xl text-lg">{next.focus}</p>
              <a
                href={`#/chapter/${next.id}`}
                className="mt-7 inline-block bg-ms-on px-6 py-3 text-lg font-medium text-ms underline-offset-4 hover:underline focus-visible:outline-ms-on"
              >
                {done === 0 && !resuming ? 'Vào học & Code ngay' : 'Vào Code Arena tiếp'}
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
        <section aria-label="Nhiệm vụ hôm nay" className="pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
            <h2 className="font-slab text-2xl">
              {sprint.active
                ? `Mục tiêu Ngày ${Math.min(Math.max(1, sprint.currentDay), sprint.durationDays)}/${sprint.durationDays}`
                : 'Mục tiêu Ngày 1/7'}
            </h2>
            <a href="#/timeline" className="link text-sm text-muted hover:text-ink">
              Xem đủ lộ trình 7 ngày
            </a>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {sprint.todayChapterIds.map((id) => {
              const ch = RUST_BOOK.find((c) => c.id === id);
              if (!ch) return null;
              const st = statusOf(id);
              const passed = progress.chapters[String(id)]?.challengePassed === true;
              const debt = debtOf(id);
              return (
                <li key={id} data-ms={milestoneOf(id)?.id}>
                  <a
                    href={`#/chapter/${id}`}
                    className={`block h-full border p-4 transition-colors hover:bg-surface ${
                      debt ? 'border-warn' : st === 'done' ? 'border-ok' : 'border-line'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <ChapterMark id={id} status={st} debt={debt} />
                      <span className="font-mono text-xs">
                        {debt ? (
                          <span className="font-bold text-warn">Nợ bản chất</span>
                        ) : passed ? (
                          <span className="font-bold text-ok">Arena PASS</span>
                        ) : (
                          <span className="text-muted">{STATUS_LABEL[st]}</span>
                        )}
                      </span>
                    </div>
                    <p className="mt-3 font-bold leading-5">{ch.title}</p>
                    <p className="mt-1 text-sm text-muted">{ch.focus}</p>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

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
                  const debt = debtOf(id);
                  return (
                    <li key={id} className="flex-1">
                      <a
                        href={`#/chapter/${id}`}
                        title={debt ? `${title} (Nợ bản chất)` : title}
                        aria-label={`Chương ${id}: ${title} (${STATUS_LABEL[statusOf(id)]}${debt ? ', nợ bản chất' : ''})`}
                        className="block hover:bg-surface"
                      >
                        <ChapterMark id={id} status={statusOf(id)} debt={debt} className="h-14 w-full" />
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
            'Pass một thử thách hoặc tick checklist để bắt đầu chuỗi ngày học.'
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
