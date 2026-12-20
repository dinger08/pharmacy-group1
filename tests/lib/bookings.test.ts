import { bookableDates, canCustomerCancel, generateSlots, hasClash, isSlotBookable, overlaps } from '../../src/lib/bookings';
import type { Booking } from '../../src/types';

const NOW = new Date('2026-12-20T10:00:00.000Z'); // Sunday
const MONDAY = '2026-12-21';

function booking(start: string, mins: number, over: Partial<Booking> = {}): Booking {
  const s = new Date(start);
  return {
    id: `b-${start}`,
    userId: 'u1',
    serviceId: 'bp-check',
    start: s.toISOString(),
    end: new Date(s.getTime() + mins * 60000).toISOString(),
    mode: 'in-store',
    status: 'BOOKED',
    createdAt: NOW.toISOString(),
    ...over,
  };
}
const times = (slots: { start: string }[]) => slots.map((s) => s.start.slice(11, 16));

describe('bookings', () => {
  it('generates 15-minute slots within opening hours (Mon–Sat 8–20)', () => {
    const slots = generateSlots(MONDAY, 15, [], NOW);
    expect(times(slots)[0]).toBe('08:00');
    expect(times(slots).at(-1)).toBe('19:45');
    expect(times(slots)).toContain('08:15');
    // 12h open - 1h lunch = 11h = 44 slots
    expect(slots).toHaveLength(44);
  });

  it('uses Sunday hours (12–18)', () => {
    const slots = generateSlots('2026-12-27', 15, [], NOW);
    expect(times(slots)[0]).toBe('12:00');
    expect(times(slots).at(-1)).toBe('17:45');
  });

  it('blocks the 13:00–14:00 lunch break, including slots that would run into it', () => {
    const t = times(generateSlots(MONDAY, 30, [], NOW));
    expect(t).toContain('12:30');
    expect(t).not.toContain('12:45');
    expect(t).not.toContain('13:00');
    expect(t).not.toContain('13:45');
    expect(t).toContain('14:00');
  });

  it('ensures the last slot ends by closing time', () => {
    const t = times(generateSlots(MONDAY, 30, [], NOW));
    expect(t.at(-1)).toBe('19:30');
    expect(t).not.toContain('19:45');
  });

  it('excludes past slots', () => {
    const now = new Date('2026-12-21T09:05:00.000Z');
    const t = times(generateSlots(MONDAY, 15, [], now));
    expect(t[0]).toBe('09:15');
    expect(t).not.toContain('09:00');
  });

  it('marks overlapping slots unavailable (single pharmacist)', () => {
    const existing = [booking(`${MONDAY}T10:00:00.000Z`, 30)];
    const slots = generateSlots(MONDAY, 20, existing, NOW);
    const avail = (hhmm: string) => slots.find((s) => s.start.slice(11, 16) === hhmm)?.available;
    expect(avail('09:30')).toBe(true); // 09:30–09:50
    expect(avail('09:45')).toBe(false); // 09:45–10:05 overlaps
    expect(avail('10:00')).toBe(false);
    expect(avail('10:15')).toBe(false);
    expect(avail('10:30')).toBe(true); // touching end is fine
  });

  it('ignores cancelled bookings', () => {
    const existing = [booking(`${MONDAY}T10:00:00.000Z`, 30, { status: 'CANCELLED' })];
    expect(isSlotBookable(`${MONDAY}T10:00:00.000Z`, 15, existing, NOW)).toBe(true);
  });

  it('detects overlaps', () => {
    expect(overlaps(0, 10, 10, 20)).toBe(false);
    expect(overlaps(0, 11, 10, 20)).toBe(true);
    expect(overlaps(5, 6, 0, 20)).toBe(true);
    const ex = [booking(`${MONDAY}T10:00:00.000Z`, 15)];
    expect(hasClash(new Date(`${MONDAY}T10:10:00Z`), new Date(`${MONDAY}T10:25:00Z`), ex)).toBe(true);
    expect(hasClash(new Date(`${MONDAY}T10:10:00Z`), new Date(`${MONDAY}T10:25:00Z`), ex, ex[0].id)).toBe(false);
  });

  it('offers today through +14 days', () => {
    const d = bookableDates(NOW);
    expect(d).toHaveLength(15);
    expect(d[0]).toBe('2026-12-20');
    expect(d.at(-1)).toBe('2027-01-03');
  });

  it('lets customers cancel up to 1 hour before', () => {
    const b = booking('2026-12-20T11:00:00.000Z', 15);
    expect(canCustomerCancel(b, NOW)).toBe(true);
    expect(canCustomerCancel(b, new Date('2026-12-20T10:01:00.000Z'))).toBe(false);
    expect(canCustomerCancel({ ...b, status: 'COMPLETED' }, NOW)).toBe(false);
  });
});
