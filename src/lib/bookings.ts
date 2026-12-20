import type { Booking, PharmacyService } from '../types';
import { DAY_MS, HOUR_MS, MINUTE_MS, addDays, dayKey, startOfDay } from './dates';

/** Opening hours by UTC day of week (Accra = UTC). Hours are [open, close). */
export const OPENING_HOURS: Record<number, { open: number; close: number }> = {
  0: { open: 12, close: 18 }, // Sun
  1: { open: 8, close: 20 },
  2: { open: 8, close: 20 },
  3: { open: 8, close: 20 },
  4: { open: 8, close: 20 },
  5: { open: 8, close: 20 },
  6: { open: 8, close: 20 },
};
export const LUNCH = { start: 13, end: 14 };
export const SLOT_STEP_MIN = 15;
export const BOOKING_WINDOW_DAYS = 14;
export const CANCEL_CUTOFF_MS = HOUR_MS;

export interface Slot {
  start: string;
  end: string;
  available: boolean;
}

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Bookings that still occupy the pharmacist's time. */
export function isBlocking(b: Booking): boolean {
  return b.status !== 'CANCELLED';
}

export function hasClash(start: Date, end: Date, bookings: Booking[], ignoreId?: string): boolean {
  const s = start.getTime();
  const e = end.getTime();
  return bookings.some(
    (b) => b.id !== ignoreId && isBlocking(b) && overlaps(s, e, new Date(b.start).getTime(), new Date(b.end).getTime()),
  );
}

/**
 * Candidate slots for a day (YYYY-MM-DD). Past slots, slots crossing lunch and slots running past
 * closing are excluded. Slots that clash with an existing booking are returned with available=false.
 */
export function generateSlots(
  date: string,
  durationMin: number,
  bookings: Booking[],
  now: Date = new Date(),
): Slot[] {
  const day = new Date(`${date}T00:00:00.000Z`);
  const hours = OPENING_HOURS[day.getUTCDay()];
  if (!hours) return [];
  const dur = durationMin * MINUTE_MS;
  const open = day.getTime() + hours.open * HOUR_MS;
  const close = day.getTime() + hours.close * HOUR_MS;
  const lunchS = day.getTime() + LUNCH.start * HOUR_MS;
  const lunchE = day.getTime() + LUNCH.end * HOUR_MS;

  const slots: Slot[] = [];
  for (let t = open; t + dur <= close; t += SLOT_STEP_MIN * MINUTE_MS) {
    if (t <= now.getTime()) continue;
    if (overlaps(t, t + dur, lunchS, lunchE)) continue;
    const start = new Date(t);
    const end = new Date(t + dur);
    slots.push({ start: start.toISOString(), end: end.toISOString(), available: !hasClash(start, end, bookings) });
  }
  return slots;
}

/** Is [start, start+duration) a bookable slot right now? (used to guard double-booking at submit time) */
export function isSlotBookable(startIso: string, durationMin: number, bookings: Booking[], now: Date = new Date()): boolean {
  return generateSlots(dayKey(startIso), durationMin, bookings, now).some((s) => s.start === startIso && s.available);
}

/** Today → today + 14 days, as YYYY-MM-DD. */
export function bookableDates(now: Date = new Date()): string[] {
  const today = startOfDay(now);
  return Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => dayKey(addDays(today, i)));
}

export function canCustomerCancel(b: Booking, now: Date = new Date()): boolean {
  if (b.status !== 'BOOKED' && b.status !== 'CONFIRMED') return false;
  return new Date(b.start).getTime() - now.getTime() >= CANCEL_CUTOFF_MS;
}

export function isUpcoming(b: Booking, now: Date = new Date()): boolean {
  return new Date(b.end).getTime() > now.getTime() && (b.status === 'BOOKED' || b.status === 'CONFIRMED');
}

export function allowedModes(service: Pick<PharmacyService, 'kind'>): Booking['mode'][] {
  return service.kind === 'consultation' ? ['in-store', 'phone'] : ['in-store'];
}

export const BOOKING_STATUS_LABEL: Record<Booking['status'], string> = {
  BOOKED: 'Booked',
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No-show',
};

export { DAY_MS };
