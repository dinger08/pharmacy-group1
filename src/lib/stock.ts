import type { Medicine, OrderLine } from '../types';
import { DAY_MS } from './dates';

export const EXPIRY_WARNING_DAYS = 90;
export const DEFAULT_LOW_STOCK_THRESHOLD = 10;

type StockLine = Pick<OrderLine, 'medicineId' | 'qty'>;

/** Expiry dates are calendar dates; an item expires at the end of its expiry day (Accra time). */
function expiryEnd(med: Pick<Medicine, 'expiryDate'>): number {
  return new Date(`${med.expiryDate.slice(0, 10)}T00:00:00.000Z`).getTime() + DAY_MS;
}

export function isExpired(med: Pick<Medicine, 'expiryDate'>, now: Date = new Date()): boolean {
  return now.getTime() >= expiryEnd(med);
}

export function daysUntilExpiry(med: Pick<Medicine, 'expiryDate'>, now: Date = new Date()): number {
  return Math.floor((expiryEnd(med) - now.getTime()) / DAY_MS);
}

export function isExpiringSoon(
  med: Pick<Medicine, 'expiryDate'>,
  now: Date = new Date(),
  days = EXPIRY_WARNING_DAYS,
): boolean {
  return !isExpired(med, now) && daysUntilExpiry(med, now) <= days;
}

export function isOutOfStock(med: Pick<Medicine, 'stock'>): boolean {
  return med.stock <= 0;
}

export function isLowStock(med: Pick<Medicine, 'stock' | 'lowStockThreshold'>): boolean {
  return med.stock > 0 && med.stock <= med.lowStockThreshold;
}

/** Can a customer buy this right now? */
export function isSellable(med: Medicine, now: Date = new Date()): boolean {
  return med.active && !isExpired(med, now) && med.stock > 0;
}

export class InsufficientStockError extends Error {
  constructor(public medicineId: string, public available: number, public requested: number) {
    super(`Not enough stock for ${medicineId}: ${available} available, ${requested} requested`);
    this.name = 'InsufficientStockError';
  }
}

function totalsById(lines: StockLine[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.medicineId, (m.get(l.medicineId) ?? 0) + l.qty);
  return m;
}

/** Decrement stock for an order. Throws (and changes nothing) if any line can't be filled. */
export function reserveStock(medicines: Medicine[], lines: StockLine[]): Medicine[] {
  const need = totalsById(lines);
  for (const [id, qty] of need) {
    const med = medicines.find((m) => m.id === id);
    if (!med) throw new InsufficientStockError(id, 0, qty);
    if (med.stock < qty) throw new InsufficientStockError(id, med.stock, qty);
  }
  return medicines.map((m) => (need.has(m.id) ? { ...m, stock: m.stock - need.get(m.id)! } : m));
}

/** Put stock back (e.g. when an order is cancelled). Unknown medicines are ignored. */
export function restoreStock(medicines: Medicine[], lines: StockLine[]): Medicine[] {
  const back = totalsById(lines);
  return medicines.map((m) => (back.has(m.id) ? { ...m, stock: m.stock + back.get(m.id)! } : m));
}

export interface StockAlerts {
  outOfStock: Medicine[];
  lowStock: Medicine[];
  expiringSoon: Medicine[];
  expired: Medicine[];
}

export function stockAlerts(medicines: Medicine[], now: Date = new Date()): StockAlerts {
  return {
    outOfStock: medicines.filter(isOutOfStock),
    lowStock: medicines.filter(isLowStock),
    expiringSoon: medicines.filter((m) => isExpiringSoon(m, now)),
    expired: medicines.filter((m) => isExpired(m, now)),
  };
}
