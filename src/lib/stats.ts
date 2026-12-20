import type { Booking, Category, Medicine, Order } from '../types';
import { addDays, dayKey, formatShortDay, startOfDay, startOfWeek } from './dates';
import { isExpiringSoon, isLowStock } from './stock';

export interface DayPoint {
  day: string; // YYYY-MM-DD
  label: string; // "20 Dec"
  orders: number;
  revenuePesewas: number;
}

const isPaid = (o: Order) => o.payment.status === 'paid';

/** Last `days` days including today, with order counts (all non-cancelled) and paid revenue. */
export function dailySeries(orders: Order[], now: Date = new Date(), days = 14): DayPoint[] {
  const today = startOfDay(now);
  const points: DayPoint[] = Array.from({ length: days }, (_, i) => {
    const d = addDays(today, i - (days - 1));
    return { day: dayKey(d), label: formatShortDay(d), orders: 0, revenuePesewas: 0 };
  });
  const idx = new Map(points.map((p, i) => [p.day, i]));
  for (const o of orders) {
    const i = idx.get(dayKey(o.createdAt));
    if (i === undefined) continue;
    if (o.status !== 'CANCELLED') points[i].orders += 1;
    if (isPaid(o)) points[i].revenuePesewas += o.totalPesewas;
  }
  return points;
}

export interface CategoryRevenue {
  categoryId: string;
  name: string;
  revenuePesewas: number;
}

/** Paid line revenue by category (delivery fees excluded), highest first, zero categories dropped. */
export function revenueByCategory(orders: Order[], medicines: Medicine[], categories: Category[]): CategoryRevenue[] {
  const catOf = new Map(medicines.map((m) => [m.id, m.categoryId]));
  const totals = new Map<string, number>();
  for (const o of orders) {
    if (!isPaid(o)) continue;
    for (const l of o.lines) {
      const c = catOf.get(l.medicineId) ?? 'unknown';
      totals.set(c, (totals.get(c) ?? 0) + l.unitPricePesewas * l.qty);
    }
  }
  return categories
    .map((c) => ({ categoryId: c.id, name: c.name, revenuePesewas: totals.get(c.id) ?? 0 }))
    .filter((r) => r.revenuePesewas > 0)
    .sort((a, b) => b.revenuePesewas - a.revenuePesewas);
}

export interface TopMedicine {
  medicineId: string;
  name: string;
  units: number;
}

/** Top medicines by units sold across non-cancelled orders. */
export function topMedicines(orders: Order[], limit = 5): TopMedicine[] {
  const m = new Map<string, TopMedicine>();
  for (const o of orders) {
    if (o.status === 'CANCELLED') continue;
    for (const l of o.lines) {
      const cur = m.get(l.medicineId) ?? { medicineId: l.medicineId, name: l.nameSnapshot, units: 0 };
      cur.units += l.qty;
      m.set(l.medicineId, cur);
    }
  }
  return [...m.values()].sort((a, b) => b.units - a.units || a.name.localeCompare(b.name)).slice(0, limit);
}

export interface Kpis {
  todaysOrders: number;
  pendingRx: number;
  revenueThisWeekPesewas: number;
  todaysBookings: number;
  lowStock: number;
  expiringSoon: number;
}

export function computeKpis(orders: Order[], bookings: Booking[], medicines: Medicine[], now: Date = new Date()): Kpis {
  const today = dayKey(now);
  const weekStart = startOfWeek(now).getTime();
  return {
    todaysOrders: orders.filter((o) => dayKey(o.createdAt) === today).length,
    pendingRx: orders.filter((o) => o.status === 'PENDING_REVIEW').length,
    revenueThisWeekPesewas: orders
      .filter((o) => isPaid(o) && new Date(o.createdAt).getTime() >= weekStart)
      .reduce((s, o) => s + o.totalPesewas, 0),
    todaysBookings: bookings.filter((b) => b.status !== 'CANCELLED' && dayKey(b.start) === today).length,
    lowStock: medicines.filter(isLowStock).length,
    expiringSoon: medicines.filter((m) => isExpiringSoon(m, now)).length,
  };
}
