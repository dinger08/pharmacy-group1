import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import type { Booking } from '../types';
import { BookingCard } from '../components/bookings/BookingCard';
import { Button, ButtonLink } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { EmptyState, PageHeader } from '../components/ui/misc';
import { services } from '../data/seed';
import { canCustomerCancel, isUpcoming } from '../lib/bookings';
import { formatDateTime } from '../lib/dates';
import { useCurrentUser } from '../store/authStore';
import { useBookingStore } from '../store/bookingStore';
import { toast } from '../store/uiStore';

export default function Bookings() {
  const user = useCurrentUser()!;
  const all = useBookingStore((s) => s.bookings);
  const setStatus = useBookingStore((s) => s.setStatus);
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [now] = useState(() => new Date());

  const mine = all.filter((b) => b.userId === user.id);
  const upcoming = mine.filter((b) => isUpcoming(b, now)).sort((a, b) => a.start.localeCompare(b.start));
  const past = mine.filter((b) => !isUpcoming(b, now)).sort((a, b) => b.start.localeCompare(a.start));

  function cancel() {
    if (!toCancel) return;
    if (!canCustomerCancel(toCancel)) {
      toast('Bookings can only be cancelled up to 1 hour before the start time.', 'error');
    } else {
      setStatus(toCancel.id, 'CANCELLED');
      toast('Booking cancelled. That time is free for others again.', 'success');
    }
    setToCancel(null);
  }

  return (
    <div className="max-w-4xl">
      <PageHeader title="My bookings" actions={<ButtonLink to="/services" variant="accent">Book a service</ButtonLink>} />
      {mine.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No bookings yet" action={<ButtonLink to="/services">See services</ButtonLink>}>
          Book a pharmacist consultation or a quick health check.
        </EmptyState>
      ) : (
        <div className="space-y-8">
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="mb-3 text-lg text-upsa-blue-900">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted">No upcoming bookings.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((b) => (
                  <li key={b.id}>
                    <BookingCard
                      booking={b}
                      actions={
                        canCustomerCancel(b, now) ? (
                          <Button variant="secondary" size="sm" onClick={() => setToCancel(b)}>Cancel</Button>
                        ) : (
                          <span className="text-xs text-muted">Too late to cancel online</span>
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="past">
            <h2 id="past" className="mb-3 text-lg text-upsa-blue-900">Past and cancelled</h2>
            {past.length === 0 ? (
              <p className="text-sm text-muted">Nothing here yet.</p>
            ) : (
              <ul className="space-y-3">
                {past.map((b) => (
                  <li key={b.id}><BookingCard booking={b} /></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      <Modal
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        title="Cancel booking?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setToCancel(null)}>Keep booking</Button>
            <Button variant="danger" onClick={cancel}>Yes, cancel</Button>
          </>
        }
      >
        {toCancel && (
          <p className="text-sm">
            {services.find((s) => s.id === toCancel.serviceId)?.name} on {formatDateTime(toCancel.start)}.
          </p>
        )}
      </Modal>
    </div>
  );
}
