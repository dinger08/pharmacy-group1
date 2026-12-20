import clsx from 'clsx';
import { ArrowLeft, Clock, Phone, Store } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Booking } from '../types';
import { servicePrice } from '../components/bookings/ServiceCard';
import { SlotPicker } from '../components/bookings/SlotPicker';
import { Button, ButtonLink } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Textarea } from '../components/ui/Input';
import { Card, EmptyState, InfoBox } from '../components/ui/misc';
import { services } from '../data/seed';
import { allowedModes, bookableDates, generateSlots } from '../lib/bookings';
import { formatDate, formatDateTime, formatTime } from '../lib/dates';
import { useCurrentUser } from '../store/authStore';
import { useBookingStore } from '../store/bookingStore';
import { toast } from '../store/uiStore';

export default function BookService() {
  const { serviceId } = useParams();
  const service = services.find((s) => s.id === serviceId);
  const user = useCurrentUser()!;
  const bookings = useBookingStore((s) => s.bookings);
  const create = useBookingStore((s) => s.create);
  const navigate = useNavigate();

  const dates = useMemo(() => bookableDates(), []);
  const [date, setDate] = useState(dates[0]);
  const [slot, setSlot] = useState<string | undefined>();
  const [mode, setMode] = useState<Booking['mode']>('in-store');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const slots = useMemo(() => (service ? generateSlots(date, service.durationMin, bookings) : []), [service, date, bookings]);

  if (!service) {
    return (
      <EmptyState title="Service not found" action={<ButtonLink to="/services">All services</ButtonLink>}>
        That service doesn't exist.
      </EmptyState>
    );
  }
  const svc = service;
  const modes = allowedModes(svc);

  function confirm() {
    if (!slot) {
      setError('Please choose a time.');
      return;
    }
    try {
      const b = create({ userId: user.id, serviceId: svc.id, start: slot, mode, notes });
      toast(`Booked: ${svc.name}, ${formatDateTime(b.start)}`, 'success', 6000);
      navigate('/bookings');
    } catch (e) {
      setError((e as Error).message);
      setSlot(undefined);
    }
  }

  return (
    <div className="max-w-4xl">
      <Link to="/services" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-upsa-blue-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All services
      </Link>
      <div className="mb-6 flex items-start gap-4">
        <div className="rounded-xl bg-upsa-blue-100 p-3 text-upsa-blue-700"><Icon name={svc.icon} className="h-7 w-7" /></div>
        <div>
          <h1 className="text-2xl font-semibold text-upsa-blue-900">Book: {svc.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden /> {svc.durationMin} min</span>
            <span className="font-semibold text-ink">{servicePrice(svc.pricePesewas)}</span>
            <span>Pay at the pharmacy</span>
          </p>
          <p className="mt-2 text-sm">{svc.description}</p>
        </div>
      </div>

      <div className="space-y-6">
        <Card as="section" className="p-5">
          <h2 className="mb-3 font-semibold text-upsa-blue-900">1. Pick a date</h2>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Date">
            {dates.map((d, i) => {
              const dt = new Date(`${d}T12:00:00Z`);
              const label = formatDate(dt);
              const [wd, rest] = [label.slice(0, 3), label.slice(5, label.lastIndexOf(' '))];
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={date === d}
                  aria-label={label}
                  onClick={() => {
                    setDate(d);
                    setSlot(undefined);
                    setError(null);
                  }}
                  className={clsx(
                    'flex w-16 shrink-0 flex-col items-center rounded-xl px-2 py-2 text-sm',
                    date === d ? 'bg-upsa-blue-900 text-white' : 'bg-white ring-1 ring-slate-300 hover:bg-upsa-blue-100',
                  )}
                >
                  <span className={clsx('text-xs', date === d ? 'text-upsa-gold-500' : 'text-muted')}>{i === 0 ? 'Today' : wd}</span>
                  <span className="font-semibold">{rest}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card as="section" className="p-5">
          <h2 className="mb-3 font-semibold text-upsa-blue-900">2. Pick a time</h2>
          <SlotPicker slots={slots} value={slot} onChange={(s) => { setSlot(s); setError(null); }} />
          <p className="mt-3 text-xs text-muted">One pharmacist, one appointment at a time. Lunch break 13:00–14:00.</p>
        </Card>

        <Card as="section" className="space-y-4 p-5">
          <h2 className="font-semibold text-upsa-blue-900">3. Details</h2>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">How would you like to attend?</legend>
            <div className="flex flex-wrap gap-2">
              {(['in-store', 'phone'] as const).map((m) => {
                const enabled = modes.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={clsx(
                      'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40',
                      mode === m ? 'border-upsa-blue-900 bg-upsa-blue-900 text-white' : 'border-slate-300 bg-white hover:bg-upsa-blue-100',
                    )}
                  >
                    {m === 'in-store' ? <Store className="h-4 w-4" aria-hidden /> : <Phone className="h-4 w-4" aria-hidden />}
                    {m === 'in-store' ? 'In store' : 'Phone call'}
                  </button>
                );
              })}
            </div>
            {!modes.includes('phone') && <p className="mt-1 text-xs text-muted">Health checks are in store only.</p>}
          </fieldset>
          <Textarea label="Notes for the pharmacist (optional)" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Card>

        {slot && (
          <InfoBox tone="gold">
            <strong>{svc.name}</strong> on <strong>{formatDate(slot)}</strong> at <strong>{formatTime(slot)}</strong> ({mode === 'phone' ? `we'll call ${user.phone}` : 'in store'}).
          </InfoBox>
        )}
        {error && <p className="text-sm font-medium text-rx-red" role="alert">{error}</p>}
        <Button variant="accent" size="lg" onClick={confirm} disabled={!slot}>Confirm booking</Button>
      </div>
    </div>
  );
}
