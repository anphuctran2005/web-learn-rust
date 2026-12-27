import { AlertTriangle, Flame, Play, RotateCcw, Trophy } from 'lucide-react';
import { memo, useEffect, useMemo, useState } from 'react';
import { DEFAULT_DAILY_HOURS, SPRINT_DURATION_DAYS, formatCountdown, getSprintStats } from '../data/sprint';
import { computeXp, localDay } from '../services/progress';
import type { ProgressPayload, SprintConfig } from '../types';

/** Leaf component tự tick mỗi 1 giây — không làm re-render component cha. */
function CountdownClock({ deadlineIso, isFinished }: { deadlineIso: string | null; isFinished: boolean }) {
  const [remainingMs, setRemainingMs] = useState(() =>
    !deadlineIso || isFinished ? 0 : Math.max(0, Date.parse(deadlineIso) - Date.now()),
  );

  useEffect(() => {
    if (!deadlineIso || isFinished) {
      setRemainingMs(0);
      return;
    }
    const deadlineMs = Date.parse(deadlineIso);
    const update = () => setRemainingMs(Math.max(0, deadlineMs - Date.now()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [deadlineIso, isFinished]);

  return <>{isFinished ? '0d 00:00:00' : formatCountdown(remainingMs)}</>;
}

/** Pill đếm ngược gọn trên Header: chỉ tick bên trong CountdownClock, không re-render App. */
export const SprintHeaderPill = memo(function SprintHeaderPill({ progress }: { progress: ProgressPayload }) {
  const stats = useMemo(() => getSprintStats(progress, new Date()), [progress]);
  if (!stats.active || stats.isFinished) return null;
  return (
    <a
      href="#/timeline"
      title="Hạn chót Sprint 7 ngày"
      className={`ml-auto hidden items-center gap-1.5 border px-2.5 py-1 font-mono text-xs font-bold tabular-nums md:inline-flex ${
        stats.paceDelta < 0 || stats.isExpired ? 'border-danger text-danger' : 'border-ms-ink text-ms-ink'
      }`}
    >
      <Flame size={13} />
      N{Math.min(Math.max(1, stats.currentDay), stats.durationDays)}/7 ·{' '}
      <CountdownClock deadlineIso={stats.deadlineIso} isFinished={stats.isFinished} />
    </a>
  );
});

interface SprintBannerProps {
  progress: ProgressPayload;
  onStartSprint: (config: Omit<SprintConfig, 'updatedAt'>) => void;
}

const SprintBanner = memo(function SprintBanner({ progress, onStartSprint }: SprintBannerProps) {
  const [editing, setEditing] = useState(false);
  const [startDate, setStartDate] = useState(() => progress.sprint?.startDate ?? localDay(new Date()));
  const [dailyHours, setDailyHours] = useState(() => progress.sprint?.dailyHours ?? DEFAULT_DAILY_HOURS);

  useEffect(() => {
    if (progress.sprint) {
      setStartDate(progress.sprint.startDate);
      setDailyHours(progress.sprint.dailyHours);
    }
  }, [progress.sprint]);

  const stats = useMemo(() => getSprintStats(progress, new Date()), [progress]);
  const xp = useMemo(() => computeXp(progress), [progress]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartSprint({ startDate, durationDays: SPRINT_DURATION_DAYS, dailyHours });
    setEditing(false);
  };

  if (!stats.active || editing) {
    return (
      <section className="border-b-2 border-ink bg-surface">
        <div className="wrap py-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-ms-ink">
                <Flame size={15} /> Chế độ kỷ luật 7 ngày · 21 chương
              </p>
              <h2 className="mt-1 font-slab text-2xl leading-tight">
                {stats.active ? 'Chỉnh lại hạn chót Sprint 7 ngày' : 'Kích hoạt Deadline 7 ngày chinh phục Rust'}
              </h2>
              <p className="mt-1.5 text-[15px] leading-6 text-muted">
                Mỗi ngày 3 chương (~3.5–4h). Nút <strong className="text-ink">Đã xong</strong> bị khóa cứng cho tới khi
                bạn pass Code Arena bằng <code className="font-mono text-ink">rustc</code> thật và tự viết giải thích bản chất.
              </p>
            </div>
            <div className="text-right font-mono text-sm">
              <div className="font-bold text-ms-ink">Lv.{xp.level} · {xp.rank}</div>
              <div className="text-muted">{xp.xp} XP</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Ngày bắt đầu</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="field w-44"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Cam kết (giờ/ngày)</span>
              <input
                type="number"
                min={1}
                max={12}
                step={0.5}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value) || DEFAULT_DAILY_HOURS)}
                className="field w-28 font-mono"
              />
            </label>
            <button type="submit" className="btn btn-primary">
              <Play size={16} /> {stats.active ? 'Cập nhật deadline' : 'Bắt đầu đếm ngược 7 ngày'}
            </button>
            {stats.active && (
              <button type="button" onClick={() => setEditing(false)} className="btn">
                Hủy
              </button>
            )}
          </form>
        </div>
      </section>
    );
  }

  const paceText = stats.isFinished
    ? 'Hoàn thành 21/21 chương!'
    : stats.isExpired
      ? `Quá hạn! Còn thiếu ${21 - stats.actualDone} chương`
      : stats.paceDelta > 0
        ? `Vượt nhịp +${stats.paceDelta} chương`
        : stats.paceDelta === 0
          ? 'Đang đúng nhịp 7 ngày'
          : `Trễ nhịp ${Math.abs(stats.paceDelta)} chương — tăng tốc ngay!`;

  const paceTone = stats.isFinished || stats.paceDelta > 0
    ? 'text-ok'
    : stats.paceDelta === 0
      ? 'text-ms-ink'
      : 'text-danger';

  return (
    <section className={`border-b-2 ${stats.paceDelta < 0 || stats.isExpired ? 'border-danger' : 'border-ink'} bg-surface`}>
      <div className="wrap py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-ms-ink">
              {stats.isFinished ? <Trophy size={15} /> : <Flame size={15} />}
              Sprint ngày {Math.min(Math.max(1, stats.currentDay), stats.durationDays)}/{stats.durationDays}
            </span>
            <span className="font-mono text-2xl font-bold tabular-nums tracking-tight text-ink">
              <CountdownClock deadlineIso={stats.deadlineIso} isFinished={stats.isFinished} />
            </span>
            <span className={`text-sm font-bold ${paceTone}`}>{paceText}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-right">
              <div className="font-mono text-sm font-bold text-ink">
                Lv.{xp.level} · {xp.rank} <span className="text-ms-ink">({xp.xp} XP)</span>
              </div>
              <div className="mt-1 h-1.5 w-40 bg-line">
                <div className="h-full bg-ms transition-all duration-300" style={{ width: `${xp.progressInLevel}%` }} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn px-2.5 py-1.5 text-xs"
              title="Đổi ngày bắt đầu sprint"
            >
              <RotateCcw size={14} /> Đổi lịch
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm text-muted">
          <span>
            Mục tiêu tới hết hôm nay: <strong className="text-ink">{stats.expectedDone}/21</strong> chương · Đã xong:{' '}
            <strong className="text-ink">{stats.actualDone}/21</strong> (chuẩn bản chất:{' '}
            <strong className="text-ok">{stats.cleanDone}</strong>)
          </span>
          <span>Cam kết: <strong className="text-ink">{stats.dailyHours}h+/ngày</strong></span>
          {stats.debtChapterIds.length > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-warn">
              <AlertTriangle size={15} />
              Nợ bản chất:{' '}
              {stats.debtChapterIds.map((id, idx) => (
                <span key={id}>
                  <a href={`#/chapter/${id}`} className="link font-mono font-bold text-warn">
                    Ch.{id}
                  </a>
                  {idx < stats.debtChapterIds.length - 1 ? ', ' : ''}
                </span>
              ))}
            </span>
          )}
        </div>
      </div>
    </section>
  );
});

export default SprintBanner;
