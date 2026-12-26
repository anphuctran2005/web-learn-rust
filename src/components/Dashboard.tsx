import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { MILESTONES } from '../data/milestones';
import { PROJECTS } from '../data/projects';
import { RUST_BOOK } from '../data/rustBook';
import { countDone, currentStreak, localDay, nextChapterId, overallPercent } from '../services/progress';
import type { ProgressPayload } from '../types';
import { ProgressBar } from './ui';

function Stat({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold">{value}</dd>
      <dd className="mt-1 text-sm text-muted">{note}</dd>
    </div>
  );
}

export default function Dashboard({ progress }: { progress: ProgressPayload }) {
  const today = localDay(new Date());
  const done = countDone(progress);
  const nextId = nextChapterId(progress);
  const next = RUST_BOOK.find((c) => c.id === nextId);
  const resuming = next && progress.chapters[String(next.id)]?.status === 'doing';
  const streak = currentStreak(progress.pomodoro.activeDays, today);
  const studiedToday = progress.pomodoro.activeDays.includes(today);

  return (
    <div className="space-y-8">
      <section className="panel p-5 sm:p-7">
        {next ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-muted">{resuming ? 'Đang học dở' : done === 0 ? 'Bắt đầu từ đây' : 'Chương tiếp theo'}</p>
              <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
                <span className="font-mono text-rust">{next.id}.</span> {next.title}
              </h1>
              <p className="mt-2 text-muted">{next.focus}</p>
            </div>
            <a href={`#/chapter/${next.id}`} className="btn btn-primary shrink-0 px-5 py-2.5">
              {done === 0 && !resuming ? 'Bắt đầu học' : 'Học tiếp'}
              <ArrowRight size={16} aria-hidden />
            </a>
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">Bạn đã hoàn thành cả 21 chương</h1>
            <p className="mt-2 text-muted">
              Hãy hoàn thiện các bước còn lại trong <a className="text-rust-soft underline" href="#/projects">4 dự án</a>.
            </p>
          </div>
        )}
      </section>

      <dl className="panel grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
        <Stat label="Tiến độ" value={`${overallPercent(progress)}%`} note="tính theo số chương đã xong" />
        <Stat label="Chương đã xong" value={`${done}/${RUST_BOOK.length}`} note={`còn ${RUST_BOOK.length - done} chương`} />
        <Stat
          label="Streak"
          value={`${streak} ngày`}
          note={studiedToday ? 'hôm nay đã học' : streak > 0 ? 'học hôm nay để giữ chuỗi' : 'tick một mục để bắt đầu chuỗi'}
        />
        <Stat label="Pomodoro hôm nay" value={progress.pomodoro.completedSessions[today] ?? 0} note="phiên tập trung 25 phút" />
      </dl>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Bốn cột mốc</h2>
          <ul className="space-y-5">
            {MILESTONES.map((m) => {
              const count = countDone(progress, m.chapterIds);
              return (
                <li key={m.id}>
                  <div className="mb-2 flex items-baseline justify-between gap-4">
                    <span className="font-medium">{m.title}</span>
                    <span className="font-mono text-sm tabular-nums text-muted">
                      {count}/{m.chapterIds.length}
                    </span>
                  </div>
                  <ProgressBar value={count} max={m.chapterIds.length} label={`Cột mốc ${m.title}`} />
                  <p className="mt-2 text-sm text-muted">{m.goal}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 text-lg font-semibold">Dự án CLI &amp; Systems</h2>
          <ul className="space-y-5">
            {PROJECTS.map((p) => {
              const steps = progress.projects[p.id]?.steps ?? {};
              const count = p.steps.filter((s) => steps[s.id]).length;
              return (
                <li key={p.id}>
                  <div className="mb-2 flex items-baseline justify-between gap-4">
                    <a href="#/projects" className="font-medium hover:text-rust-soft">
                      {p.title}
                    </a>
                    <span className="font-mono text-sm tabular-nums text-muted">
                      {count}/{p.steps.length}
                    </span>
                  </div>
                  <ProgressBar value={count} max={p.steps.length} label={`Dự án ${p.title}`} />
                  <p className="mt-2 text-sm text-muted">{p.summary}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
