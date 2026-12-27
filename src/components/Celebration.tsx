import { Award, Sparkles, X } from 'lucide-react';
import { type CSSProperties, useEffect } from 'react';

export interface CelebrationEvent {
  id: number;
  title: string;
  subtitle?: string;
  xp?: number;
  burst?: boolean;
}

const PARTICLES = [
  { x: '-120px', y: '-90px', r: '-28deg', color: 'bg-ms' },
  { x: '-75px', y: '-125px', r: '24deg', color: 'bg-ok' },
  { x: '-20px', y: '-140px', r: '-14deg', color: 'bg-warn' },
  { x: '35px', y: '-135px', r: '30deg', color: 'bg-ms' },
  { x: '90px', y: '-115px', r: '-22deg', color: 'bg-danger' },
  { x: '130px', y: '-80px', r: '18deg', color: 'bg-ok' },
  { x: '-105px', y: '-35px', r: '40deg', color: 'bg-warn' },
  { x: '110px', y: '-30px', r: '-35deg', color: 'bg-ms' },
  { x: '-55px', y: '-70px', r: '15deg', color: 'bg-danger' },
  { x: '60px', y: '-75px', r: '-18deg', color: 'bg-warn' },
  { x: '0px', y: '-105px', r: '45deg', color: 'bg-ok' },
  { x: '-145px', y: '-55px', r: '-42deg', color: 'bg-ms' },
];

export default function Celebration({
  event,
  onDismiss,
}: {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!event) return;
    const ms = event.burst ? 4800 : 3400;
    const timer = window.setTimeout(onDismiss, ms);
    return () => window.clearTimeout(timer);
  }, [event, onDismiss]);

  if (!event) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col items-end"
    >
      {event.burst && (
        <div aria-hidden className="relative h-0 w-full">
          {PARTICLES.map((p, idx) => (
            <span
              key={`${event.id}-${idx}`}
              style={
                {
                  '--px': p.x,
                  '--py': p.y,
                  '--pr': p.r,
                  animationDelay: `${idx * 15}ms`,
                } as CSSProperties
              }
              className={`anim-particle absolute bottom-4 right-20 size-2.5 ${p.color}`}
            />
          ))}
        </div>
      )}

      <div
        key={event.id}
        className="anim-toast-in pointer-events-auto flex w-full items-start gap-3 border-2 border-ms bg-canvas p-4 shadow-lg"
      >
        <div className="grid size-10 shrink-0 place-items-center bg-ms text-ms-on">
          {event.burst ? <Award size={20} /> : <Sparkles size={20} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-slab text-base leading-5 text-ink">{event.title}</p>
            {typeof event.xp === 'number' && event.xp > 0 && (
              <span className="bg-ok px-1.5 py-0.5 font-mono text-xs font-bold text-white">
                +{event.xp} XP
              </span>
            )}
          </div>
          {event.subtitle && <p className="mt-1 text-sm leading-5 text-muted">{event.subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="p-1 text-muted hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
