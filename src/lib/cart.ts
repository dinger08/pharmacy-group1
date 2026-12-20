import type { CartItem, Medicine } from '../types';
import { isExpired } from './stock';

export const DEFAULT_MAX_QTY_PER_ORDER = 10;

/** Most a customer may put in the cart for this medicine right now. */
export function maxQtyFor(med: Pick<Medicine, 'stock' | 'maxQtyPerOrder'>): number {
  return Math.max(0, Math.min(med.stock, med.maxQtyPerOrder ?? DEFAULT_MAX_QTY_PER_ORDER));
}

export function clampQty(med: Pick<Medicine, 'stock' | 'maxQtyPerOrder'>, qty: number): number {
  return Math.max(0, Math.min(Math.floor(qty), maxQtyFor(med)));
}

export interface ResolvedLine {
  medicine: Medicine;
  qty: number;
  lineTotalPesewas: number;
}

export function resolveCart(items: CartItem[], medicines: Medicine[]): ResolvedLine[] {
  const byId = new Map(medicines.map((m) => [m.id, m]));
  const out: ResolvedLine[] = [];
  for (const item of items) {
    const medicine = byId.get(item.medicineId);
    if (!medicine) continue;
    out.push({ medicine, qty: item.qty, lineTotalPesewas: medicine.pricePesewas * item.qty });
  }
  return out;
}

export function cartSubtotal(items: CartItem[], medicines: Medicine[]): number {
  return resolveCart(items, medicines).reduce((s, l) => s + l.lineTotalPesewas, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.qty, 0);
}

export function cartHasRx(items: CartItem[], medicines: Medicine[]): boolean {
  return resolveCart(items, medicines).some((l) => l.medicine.requiresPrescription);
}

/** Add qty of a medicine, respecting stock and per-order limits. */
export function addToCart(items: CartItem[], med: Medicine, qty = 1): CartItem[] {
  const existing = items.find((i) => i.medicineId === med.id);
  const next = clampQty(med, (existing?.qty ?? 0) + qty);
  if (next <= 0) return items.filter((i) => i.medicineId !== med.id);
  if (existing) return items.map((i) => (i.medicineId === med.id ? { ...i, qty: next } : i));
  return [...items, { medicineId: med.id, qty: next }];
}

export function setCartQty(items: CartItem[], med: Medicine, qty: number): CartItem[] {
  const next = clampQty(med, qty);
  if (next <= 0) return items.filter((i) => i.medicineId !== med.id);
  return items.map((i) => (i.medicineId === med.id ? { ...i, qty: next } : i));
}

export interface RevalidationResult {
  items: CartItem[];
  changes: string[];
}

/** Re-check a cart against current stock. Removes unavailable items and caps quantities. */
export function revalidateCart(
  items: CartItem[],
  medicines: Medicine[],
  now: Date = new Date(),
): RevalidationResult {
  const byId = new Map(medicines.map((m) => [m.id, m]));
  const out: CartItem[] = [];
  const changes: string[] = [];
  for (const item of items) {
    const med = byId.get(item.medicineId);
    if (!med) {
      changes.push('An item is no longer available and was removed.');
      continue;
    }
    const name = `${med.brandName} ${med.strength}`;
    if (!med.active) {
      changes.push(`${name} is no longer available and was removed.`);
      continue;
    }
    if (isExpired(med, now)) {
      changes.push(`${name} can't be sold (expired stock) and was removed.`);
      continue;
    }
    if (med.stock <= 0) {
      changes.push(`${name} is out of stock and was removed.`);
      continue;
    }
    const capped = clampQty(med, item.qty);
    if (capped < item.qty) {
      changes.push(`${name}: quantity reduced from ${item.qty} to ${capped} (limited stock).`);
    }
    out.push({ medicineId: item.medicineId, qty: capped });
  }
  return { items: out, changes };
}

/** Merge a guest cart into a user's cart on login, respecting limits. */
export function mergeCarts(userItems: CartItem[], guestItems: CartItem[], medicines: Medicine[]): CartItem[] {
  let merged = [...userItems];
  const byId = new Map(medicines.map((m) => [m.id, m]));
  for (const g of guestItems) {
    const med = byId.get(g.medicineId);
    if (!med) continue;
    merged = addToCart(merged, med, g.qty);
  }
  return merged;
}
