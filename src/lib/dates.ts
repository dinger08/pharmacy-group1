/**
 * Date helpers. All dates are stored as ISO strings and displayed in Africa/Accra.
 * Accra is UTC+0 with no daylight saving, so day/time arithmetic is done in UTC.
 */
export const TIME_ZONE = 'Africa/Accra';
export const DAY_MS = 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;

function parts(iso: string | Date, opts: Intl.DateTimeFormatOptions) {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const map: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...opts }).formatToParts(d)) {
    map[p.type] = p.value;
  }
  return map;
}

/** "Sun, 20 Dec 2026, 10:30" */
export function formatDateTime(iso: string | Date): string {
  const p = parts(iso, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute}`;
}

/** "Sun, 20 Dec 2026" */
export function formatDate(iso: string | Date): string {
  const p = parts(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "10:30" */
export function formatTime(iso: string | Date): string {
  const p = parts(iso, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${p.hour}:${p.minute}`;
}

/** "20 Dec" */
export function formatShortDay(iso: string | Date): string {
  const p = parts(iso, { day: 'numeric', month: 'short' });
  return `${p.day} ${p.month}`;
}

/** Accra calendar day key "YYYY-MM-DD". */
export function dayKey(d: string | Date | number): string {
  return new Date(d).toISOString().slice(0, 10);
}

/** Midnight (Accra/UTC) of the given instant. */
export function startOfDay(d: Date | number | string): Date {
  return new Date(`${dayKey(d)}T00:00:00.000Z`);
}

export function addDays(d: Date | number | string, days: number): Date {
  return new Date(new Date(d).getTime() + days * DAY_MS);
}

/** Monday 00:00 of the week containing d. */
export function startOfWeek(d: Date | number | string): Date {
  const s = startOfDay(d);
  const dow = s.getUTCDay(); // 0 = Sun
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(s, diff);
}

/** "waiting 2 h", "waiting 15 min", "waiting 3 d" */
export function waitingLabel(fromIso: string, now: Date = new Date()): string {
  const ms = Math.max(0, now.getTime() - new Date(fromIso).getTime());
  if (ms < HOUR_MS) return `waiting ${Math.max(1, Math.floor(ms / MINUTE_MS))} min`;
  if (ms < DAY_MS) return `waiting ${Math.floor(ms / HOUR_MS)} h`;
  return `waiting ${Math.floor(ms / DAY_MS)} d`;
}
