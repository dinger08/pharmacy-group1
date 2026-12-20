import clsx from 'clsx';
import type { Booking, PharmacyService } from '../../types';
import { LUNCH, OPENING_HOURS } from '../../lib/bookings';
import { addDays, dayKey, formatShortDay, formatTime, HOUR_MS } from '../../lib/dates';

const START_HOUR = 8;
const END_HOUR = 20;
const ROWS = (END_HOUR - START_HOUR) * 4; // 15-minute rows
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const KIND_STYLE: Record<PharmacyService['kind'], string> = {
  consultation: 'bg-upsa-blue-700 text-white hover:bg-upsa-blue-900',
  'health-check': 'bg-upsa-gold-100 text-upsa-blue-900 ring-1 ring-inset ring-upsa-gold-500 hover:bg-upsa-gold-500',
};

interface Props {
  weekStart: Date;
  bookings: Booking[];
  services: PharmacyService[];
  customerName: (id: string) => string;
  onSelect: (b: Booking) => void;
}

/** Week view built with CSS grid: Mon–Sun columns, 15-minute rows from 08:00 to 20:00. */
export function BookingCalendar({ weekStart, bookings, services, customerName, onSelect }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = dayKey(new Date());

  function rowOf(iso: string) {
    const d = new Date(iso);
    return Math.round((d.getUTCHours() - START_HOUR) * 4 + d.getUTCMinutes() / 15) + 2; // +1 header, +1 base
  }

  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div
        className="grid min-w-[56rem]"
        style={{ gridTemplateColumns: '3.5rem repeat(7, minmax(0, 1fr))', gridTemplateRows: `2.75rem repeat(${ROWS}, 1.25rem)` }}
        role="grid"
        aria-label="Bookings this week"
      >
        <div className="sticky left-0 z-10 border-b border-slate-200 bg-white" />
        {days.map((d, i) => (
          <div key={i} role="columnheader" className={clsx('border-b border-l border-slate-200 px-2 py-1 text-center text-sm', dayKey(d) === today && 'bg-upsa-gold-100')}>
            <span className="font-semibold">{DAY_NAMES[i]}</span> <span className="text-muted">{formatShortDay(d)}</span>
          </div>
        ))}

        {/* Hour labels and lines */}
        {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
          <div key={h} className="sticky left-0 z-10 border-t border-slate-200 bg-white pr-1 text-right text-[11px] text-muted" style={{ gridColumn: 1, gridRow: `${h * 4 + 2} / span 4` }}>
            {String(START_HOUR + h).padStart(2, '0')}:00
          </div>
        ))}
        {days.map((d, i) =>
          Array.from({ length: END_HOUR - START_HOUR }, (_, h) => {
            const hour = START_HOUR + h;
            const hours = OPENING_HOURS[d.getUTCDay()];
            const closed = hour < hours.open || hour >= hours.close;
            const lunch = hour >= LUNCH.start && hour < LUNCH.end;
            return (
              <div
                key={`${i}-${h}`}
                aria-hidden
                className={clsx('border-l border-t border-slate-100', closed && 'bg-slate-100', lunch && !closed && 'bg-[repeating-linear-gradient(45deg,#f1f5f9_0_6px,#fff_6px_12px)]')}
                style={{ gridColumn: i + 2, gridRow: `${h * 4 + 2} / span 4` }}
              />
            );
          }),
        )}

        {/* Booking blocks */}
        {days.map((d, i) =>
          bookings
            .filter((b) => dayKey(b.start) === dayKey(d))
            .map((b) => {
              const svc = services.find((s) => s.id === b.serviceId);
              const start = Math.max(2, rowOf(b.start));
              const end = Math.min(ROWS + 2, rowOf(b.end));
              const cancelled = b.status === 'CANCELLED' || b.status === 'NO_SHOW';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelect(b)}
                  className={clsx(
                    'relative z-20 mx-0.5 my-px overflow-hidden rounded-md px-1.5 text-left text-[11px] leading-tight shadow-sm',
                    svc ? KIND_STYLE[svc.kind] : 'bg-slate-200',
                    cancelled && 'opacity-50 line-through',
                  )}
                  style={{ gridColumn: i + 2, gridRow: `${start} / ${Math.max(start + 1, end)}` }}
                  aria-label={`${svc?.name}, ${customerName(b.userId)}, ${formatTime(b.start)} to ${formatTime(b.end)}, ${b.status.toLowerCase()}`}
                >
                  <span className="font-semibold">{formatTime(b.start)}</span> {svc?.name}
                  {new Date(b.end).getTime() - new Date(b.start).getTime() >= 0.75 * HOUR_MS && <span className="block truncate opacity-80">{customerName(b.userId)}</span>}
                </button>
              );
            }),
        )}
      </div>
    </div>
  );
}
