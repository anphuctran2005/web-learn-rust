import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useState } from 'react';

type Mode = 'focus' | 'break';

const DURATION: Record<Mode, number> = { focus: 25 * 60_000, break: 5 * 60_000 };
const LABEL: Record<Mode, string> = { focus: 'Tập trung', break: 'Nghỉ' };
const TITLE = 'Personal Rust Learning Tracker';

function format(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function beep(): void {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    volume.gain.value = 0.08;
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.4);
    tone.onended = () => void audio.close();
  } catch {
    // Trình duyệt chặn âm thanh thì tiêu đề tab vẫn cho biết đã hết giờ.
  }
}

interface PomodoroTimerProps {
  sessionsToday: number;
  onComplete: () => void;
}

export default function PomodoroTimer({ sessionsToday, onComplete }: PomodoroTimerProps) {
  const [mode, setMode] = useState<Mode>('focus');
  const [remaining, setRemaining] = useState(DURATION.focus);
  // Đếm theo mốc kết thúc thay vì trừ dần, nên không trễ khi tab chạy nền.
  const [endsAt, setEndsAt] = useState<number | null>(null);

  const switchTo = (next: Mode) => {
    setEndsAt(null);
    setMode(next);
    setRemaining(DURATION[next]);
  };

  useEffect(() => {
    if (endsAt === null) return;
    const timer = window.setInterval(() => {
      const left = endsAt - Date.now();
      if (left > 0) {
        setRemaining(left);
        return;
      }
      window.clearInterval(timer);
      const next: Mode = mode === 'focus' ? 'break' : 'focus';
      setEndsAt(null);
      setMode(next);
      setRemaining(DURATION[next]);
      beep();
      if (mode === 'focus') onComplete();
    }, 250);
    return () => window.clearInterval(timer);
  }, [endsAt, mode, onComplete]);

  const running = endsAt !== null;
  const clock = format(remaining);

  useEffect(() => {
    document.title = running ? `${clock} ${LABEL[mode]}` : TITLE;
  }, [clock, mode, running]);

  const iconButton = 'rounded p-1.5 text-muted transition-colors hover:bg-raised hover:text-ink';
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Pomodoro">
      <span className="hidden text-sm text-muted sm:inline">{LABEL[mode]}</span>
      <span className={`mx-1 font-mono text-base font-medium tabular-nums ${mode === 'break' ? 'text-done' : 'text-ink'}`}>{clock}</span>
      <button
        type="button"
        className={iconButton}
        onClick={() => setEndsAt(running ? null : Date.now() + remaining)}
        aria-label={running ? 'Tạm dừng' : 'Bắt đầu'}
        title={running ? 'Tạm dừng' : 'Bắt đầu'}
      >
        {running ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <button type="button" className={iconButton} onClick={() => switchTo(mode)} aria-label="Đặt lại" title="Đặt lại">
        <RotateCcw size={16} />
      </button>
      <button
        type="button"
        className={iconButton}
        onClick={() => switchTo(mode === 'focus' ? 'break' : 'focus')}
        aria-label={mode === 'focus' ? 'Chuyển sang nghỉ 5 phút' : 'Chuyển sang tập trung 25 phút'}
        title={mode === 'focus' ? 'Chuyển sang nghỉ 5 phút' : 'Chuyển sang tập trung 25 phút'}
      >
        <SkipForward size={16} />
      </button>
      <span className="ml-1 hidden whitespace-nowrap text-sm text-muted md:inline">{sessionsToday} phiên hôm nay</span>
    </div>
  );
}
