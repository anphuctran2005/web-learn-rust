import { motion } from 'framer-motion';
import { Check, Circle, CircleCheck, CircleDot, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ChapterStatus, ChecklistItem } from '../types';

export function StatusIcon({ status, size = 16 }: { status: ChapterStatus; size?: number }) {
  if (status === 'done') return <CircleCheck size={size} className="shrink-0 text-done" aria-hidden />;
  if (status === 'doing') return <CircleDot size={size} className="shrink-0 text-doing" aria-hidden />;
  return <Circle size={size} className="shrink-0 text-muted" aria-hidden />;
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max === 0 ? 0 : (value / max) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="h-1.5 overflow-hidden rounded-full bg-line"
    >
      <motion.div
        className="h-full rounded-full bg-rust"
        initial={false}
        animate={{ width: `${percent}%` }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      />
    </div>
  );
}

export function DocLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-sm text-rust-soft underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLink size={13} className="shrink-0" aria-label="(mở tab mới)" />
    </a>
  );
}

interface CheckRowProps {
  item: ChecklistItem;
  detail?: string;
  checked: boolean;
  onToggle: () => void;
}

export function CheckRow({ item, detail, checked, onToggle }: CheckRowProps) {
  return (
    <li className="flex items-start gap-3 py-2">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={onToggle} className="peer sr-only" />
        <span
          aria-hidden
          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rust-soft ${
            checked ? 'border-done bg-done text-canvas' : 'border-muted'
          }`}
        >
          {checked && <Check size={14} strokeWidth={3} />}
        </span>
        <span className="min-w-0 text-sm leading-6">
          <span className={checked ? 'text-muted line-through decoration-muted/60' : 'text-ink'}>{item.label}</span>
          {detail && <span className="block text-muted">{detail}</span>}
        </span>
      </label>
      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Mở bài tập: ${item.label}`}
          className="mt-1 text-muted hover:text-rust-soft"
        >
          <ExternalLink size={15} />
        </a>
      )}
    </li>
  );
}
