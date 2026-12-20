import clsx from 'clsx';
import { Check, X } from 'lucide-react';
import type { Order, OrderStatus, StatusEvent } from '../../types';
import { formatDateTime } from '../../lib/dates';
import { STATUS_LABEL, timelineSteps } from '../../lib/orderMachine';

interface Row {
  status: OrderStatus;
  state: 'done' | 'current' | 'upcoming' | 'stopped';
  event?: StatusEvent;
}

function buildRows(order: Order): Row[] {
  const lastEvent = (s: OrderStatus) => [...order.history].reverse().find((e) => e.status === s);
  const steps = timelineSteps(order);

  if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
    // Show what happened, then the stop.
    const reached = steps.filter((s) => s !== order.status && lastEvent(s));
    return [
      ...reached.map((s) => ({ status: s, state: 'done' as const, event: lastEvent(s) })),
      { status: order.status, state: 'stopped' as const, event: lastEvent(order.status) },
    ];
  }

  const currentIdx = steps.indexOf(order.status);
  return steps.map((s, i) => ({
    status: s,
    state: i < currentIdx ? 'done' : i === currentIdx ? (s === 'COMPLETED' ? 'done' : 'current') : 'upcoming',
    event: i <= currentIdx ? lastEvent(s) : undefined,
  }));
}

/** Timeline of the steps relevant to this order's fulfilment method, built from its history. */
export function OrderStatusTimeline({ order }: { order: Order }) {
  const rows = buildRows(order);
  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {rows.map((r, i) => (
        <li key={`${r.status}-${i}`} className="relative flex gap-3 pb-5 last:pb-0" aria-current={r.state === 'current' ? 'step' : undefined}>
          {i < rows.length - 1 && <span className={clsx('absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5', r.state === 'done' ? 'bg-upsa-blue-700' : 'bg-slate-200')} aria-hidden />}
          <span
            className={clsx(
              'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-4 ring-white',
              r.state === 'done' && 'bg-upsa-blue-700 text-white',
              r.state === 'current' && 'bg-upsa-gold-500 text-upsa-blue-900',
              r.state === 'upcoming' && 'bg-slate-200 text-slate-500',
              r.state === 'stopped' && 'bg-rx-red text-white',
            )}
            aria-hidden
          >
            {r.state === 'done' ? <Check className="h-4 w-4" /> : r.state === 'stopped' ? <X className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-current" />}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={clsx('font-semibold', r.state === 'upcoming' && 'text-muted', r.state === 'stopped' && 'text-rx-red')}>
              {STATUS_LABEL[r.status]}
              <span className="sr-only"> ({r.state})</span>
            </p>
            {r.event && (
              <p className="text-xs text-muted">
                {formatDateTime(r.event.at)}
                {r.event.note && <> · {r.event.note}</>}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
