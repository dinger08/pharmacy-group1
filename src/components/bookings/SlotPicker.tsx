import clsx from 'clsx';
import type { Slot } from '../../lib/bookings';
import { formatTime } from '../../lib/dates';

export function SlotPicker({ slots, value, onChange }: { slots: Slot[]; value?: string; onChange: (start: string) => void }) {
  if (slots.length === 0) {
    return <p className="rounded-xl bg-bg p-4 text-sm text-muted">No times left on this day. Please choose another date.</p>;
  }
  const free = slots.filter((s) => s.available).length;
  return (
    <div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">{free} of {slots.length} times available</p>
      <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-4 sm:grid-cols-6" role="radiogroup" aria-label="Available times">
        {slots.map((s) => {
          const selected = value === s.start;
          return (
            <button
              key={s.start}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!s.available}
              onClick={() => onChange(s.start)}
              className={clsx(
                'rounded-lg px-2 py-2 text-sm font-semibold tabular-nums',
                selected && 'bg-upsa-blue-900 text-white',
                !selected && s.available && 'bg-white text-upsa-blue-900 ring-1 ring-slate-300 hover:bg-upsa-blue-100',
                !s.available && 'cursor-not-allowed bg-slate-100 text-slate-400 line-through',
              )}
              aria-label={`${formatTime(s.start)}${s.available ? '' : ', taken'}`}
            >
              {formatTime(s.start)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
