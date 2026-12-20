import { CalendarDays, Phone, Store } from 'lucide-react';
import type { Booking } from '../../types';
import { services } from '../../data/seed';
import { formatDate, formatTime } from '../../lib/dates';
import { BookingStatusBadge } from '../ui/Badge';
import { Icon } from '../ui/Icon';
import type { ReactNode } from 'react';

export function BookingCard({ booking, actions }: { booking: Booking; actions?: ReactNode }) {
  const svc = services.find((s) => s.id === booking.serviceId);
  return (
    <article className="flex flex-wrap items-start gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="rounded-xl bg-upsa-blue-100 p-2.5 text-upsa-blue-700">
        <Icon name={svc?.icon ?? 'Stethoscope'} className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{svc?.name ?? booking.serviceId}</h3>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden /> {formatDate(booking.start)}, {formatTime(booking.start)}–{formatTime(booking.end)}</span>
          <span className="inline-flex items-center gap-1">
            {booking.mode === 'phone' ? <Phone className="h-4 w-4" aria-hidden /> : <Store className="h-4 w-4" aria-hidden />}
            {booking.mode === 'phone' ? 'Phone call' : 'In store'}
          </span>
        </p>
        {booking.notes && <p className="mt-1 text-sm">“{booking.notes}”</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </article>
  );
}
