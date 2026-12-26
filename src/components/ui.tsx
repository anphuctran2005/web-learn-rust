import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { milestoneOf } from '../data/milestones';
import type { ChapterStatus, ChecklistItem } from '../types';

/** Ô số chương kiêm trạng thái: viền mảnh là chưa học, viền đậm là đang học, tô đầy là đã xong. */
export function ChapterMark({ id, status, className = 'size-7 text-sm' }: { id: number; status: ChapterStatus; className?: string }) {
  const look =
    status === 'done'
      ? 'border border-ms text-ms-on'
      : status === 'doing'
        ? 'border-[3px] border-ms-ink font-bold text-ink'
        : 'border border-line text-muted';
  return (
    <span
      data-ms={milestoneOf(id)?.id}
      aria-hidden
      className={`relative isolate grid shrink-0 place-items-center font-mono tabular-nums transition-colors ${look} ${className}`}
    >
      <motion.span
        className="absolute inset-0 -z-10 origin-bottom bg-ms"
        initial={false}
        animate={{ scaleY: status === 'done' ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      />
      {id}
    </span>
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
    <li className="border-b border-line py-3">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={onToggle} className="peer sr-only" />
        <span
          aria-hidden
          className={`mt-0.5 grid size-5 shrink-0 place-items-center border-2 transition-colors peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
            checked ? 'border-ms bg-ms text-ms-on' : 'border-muted'
          }`}
        >
          {checked && <Check size={14} strokeWidth={4} />}
        </span>
        <span className="min-w-0 leading-6">
          <span className={detail ? 'font-medium' : ''}>{item.label}</span>
          {detail && <span className="block text-[15px] text-muted">{detail}</span>}
        </span>
      </label>
      {item.url && (
        <a href={item.url} target="_blank" rel="noreferrer" className="link ml-8 text-[15px] text-ms-ink">
          Mở bài tập<span className="sr-only"> {item.label} (tab mới)</span>
        </a>
      )}
    </li>
  );
}
