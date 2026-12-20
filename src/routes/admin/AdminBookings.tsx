import clsx from 'clsx';
import { CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react';
import { useState } from 'react';
import type { Booking, BookingStatus } from '../../types';
import { BookingCalendar, KIND_STYLE } from '../../components/admin/BookingCalendar';
import { BookingCard } from '../../components/bookings/BookingCard';
import { BookingStatusBadge } from '../../components/ui/Badge';
import { Button, type ButtonVariant } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, PageHeader } from '../../components/ui/misc';
import { services } from '../../data/seed';
import { addDays, dayKey, formatDate, formatShortDay, formatTime, startOfWeek } from '../../lib/dates';
import { useAuthStore } from '../../store/authStore';
import { useBookingStore } from '../../store/bookingStore';
import { toast } from '../../store/uiStore';

const ACTIONS: { status: BookingStatus; label: string; variant: ButtonVariant; from: BookingStatus[] }[] = [
  { status: 'CONFIRMED', label: 'Confirm', variant: 'primary', from: ['BOOKED'] },
  { status: 'COMPLETED', label: 'Complete', variant: 'success', from: ['BOOKED', 'CONFIRMED'] },
  { status: 'NO_SHOW', label: 'No-show', variant: 'secondary', from: ['BOOKED', 'CONFIRMED'] },
  { status: 'CANCELLED', label: 'Cancel', variant: 'danger', from: ['BOOKED', 'CONFIRMED'] },
];

export default function AdminBookings() {
  const bookings = useBookingStore((s) => s.bookings);
  const setStatus = useBookingStore((s) => s.setStatus);
  const users = useAuthStore((s) => s.users);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [view, setView] = useState<'week' | 'list'>(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'week'));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = bookings.find((b) => b.id === selectedId) ?? null;

  const customerName = (id: string) => users.find((u) => u.id === id)?.name ?? 'Unknown';
  const weekEnd = addDays(weekStart, 7);
  const inWeek = bookings
    .filter((b) => new Date(b.start) >= weekStart && new Date(b.start) < weekEnd)
    .sort((a, b) => a.start.localeCompare(b.start));
  const svcOf = (b: Booking) => services.find((s) => s.id === b.serviceId);

  function act(status: BookingStatus) {
    if (!selected) return;
    setStatus(selected.id, status);
    toast(`Booking marked ${status.toLowerCase().replace('_', '-')}.`, 'success', 2500);
    setSelectedId(null);
  }

  return (
    <div>
      <PageHeader title="Bookings" subtitle={`Week of ${formatDate(weekStart)} · ${inWeek.filter((b) => b.status !== 'CANCELLED').length} active bookings`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="secondary" size="sm" onClick={() => setWeekStart(startOfWeek(new Date()))}>Today</Button>
        <Button variant="secondary" size="sm" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Next week"><ChevronRight className="h-4 w-4" /></Button>
        <span className="ml-1 text-sm font-medium">{formatShortDay(weekStart)} – {formatShortDay(addDays(weekStart, 6))}</span>
        <div className="ml-auto flex overflow-hidden rounded-lg ring-1 ring-slate-300" role="group" aria-label="View">
          {(['week', 'list'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={clsx('flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium', view === v ? 'bg-upsa-blue-900 text-white' : 'bg-white hover:bg-upsa-blue-100')}>
              {v === 'week' ? <CalendarDays className="h-4 w-4" aria-hidden /> : <List className="h-4 w-4" aria-hidden />} {v === 'week' ? 'Week' : 'List'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-4 text-xs" aria-label="Legend">
        <span className="flex items-center gap-1.5"><span className={clsx('h-3 w-5 rounded', KIND_STYLE.consultation)} aria-hidden /> Consultation</span>
        <span className="flex items-center gap-1.5"><span className={clsx('h-3 w-5 rounded', KIND_STYLE['health-check'])} aria-hidden /> Health check</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-slate-100 ring-1 ring-slate-200" aria-hidden /> Closed / lunch</span>
      </div>

      {view === 'week' ? (
        <BookingCalendar weekStart={weekStart} bookings={inWeek} services={services} customerName={customerName} onSelect={(b) => setSelectedId(b.id)} />
      ) : inWeek.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No bookings this week" />
      ) : (
        <ul className="space-y-3">
          {inWeek.map((b) => (
            <li key={b.id}>
              <BookingCard booking={b} actions={<Button size="sm" variant="secondary" onClick={() => setSelectedId(b.id)}>Open</Button>} />
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected ? svcOf(selected)?.name ?? 'Booking' : 'Booking'}
        size="sm"
        footer={
          selected && ACTIONS.some((a) => a.from.includes(selected.status)) ? (
            ACTIONS.filter((a) => a.from.includes(selected.status)).map((a) => (
              <Button key={a.status} variant={a.variant} size="sm" onClick={() => act(a.status)}>{a.label}</Button>
            ))
          ) : undefined
        }
      >
        {selected && (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd><BookingStatusBadge status={selected.status} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Customer</dt><dd className="text-right font-medium">{customerName(selected.userId)}<br /><span className="font-normal text-muted">{users.find((u) => u.id === selected.userId)?.phone}</span></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">When</dt><dd className="text-right font-medium">{formatDate(selected.start)}<br />{formatTime(selected.start)}–{formatTime(selected.end)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Mode</dt><dd className="font-medium">{selected.mode === 'phone' ? 'Phone call' : 'In store'}</dd></div>
            {selected.notes && <div><dt className="text-muted">Notes</dt><dd className="mt-1 rounded-lg bg-bg p-2">{selected.notes}</dd></div>}
            {dayKey(selected.start) < dayKey(new Date()) && selected.status === 'BOOKED' && <p className="text-xs text-warn-amber">This booking is in the past and still open.</p>}
          </dl>
        )}
      </Modal>
    </div>
  );
}
