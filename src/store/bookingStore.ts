import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Booking, BookingStatus } from '../types';
import { seedBookings, services } from '../data/seed';
import { allowedModes, isSlotBookable } from '../lib/bookings';
import { generateId } from '../lib/ids';
import { MINUTE_MS } from '../lib/dates';
import { safeStorage, SCHEMA_VERSION } from '../lib/storage';

interface BookingState {
  bookings: Booking[];
  create: (input: { userId: string; serviceId: string; start: string; mode: Booking['mode']; notes?: string }) => Booking;
  setStatus: (id: string, status: BookingStatus) => void;
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      bookings: seedBookings(),
      create: ({ userId, serviceId, start, mode, notes }) => {
        const svc = services.find((s) => s.id === serviceId);
        if (!svc) throw new Error('Unknown service');
        if (!allowedModes(svc).includes(mode)) throw new Error('Phone appointments are only available for consultations.');
        if (!isSlotBookable(start, svc.durationMin, get().bookings)) {
          throw new Error('Sorry, that time was just taken or is no longer available. Please pick another slot.');
        }
        const now = new Date().toISOString();
        const b: Booking = {
          id: generateId('bk'),
          userId,
          serviceId,
          start,
          end: new Date(new Date(start).getTime() + svc.durationMin * MINUTE_MS).toISOString(),
          mode,
          notes: notes?.trim() || undefined,
          status: 'BOOKED',
          createdAt: now,
        };
        set((s) => ({ bookings: [...s.bookings, b] }));
        return b;
      },
      setStatus: (id, status) => set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)) })),
    }),
    { name: 'group1:bookings', version: SCHEMA_VERSION, storage: createJSONStorage(() => safeStorage) },
  ),
);
