import type { DeliveryZone, FulfilmentMethod } from '../types';

/** Free delivery when the subtotal is at least GH₵ 300. */
export const FREE_DELIVERY_THRESHOLD_PESEWAS = 30000;

export const STORE_ADDRESS = 'Group 1 Pharmacy (demo address), East Legon, Accra';
export const OPENING_HOURS_TEXT = ['Mon–Sat 8:00–20:00', 'Sun 12:00–18:00'];

export function qualifiesForFreeDelivery(subtotalPesewas: number): boolean {
  return subtotalPesewas >= FREE_DELIVERY_THRESHOLD_PESEWAS;
}

/** Delivery fee in pesewas. Pickup is always free. Delivery needs a zone. */
export function deliveryFee(
  method: FulfilmentMethod,
  zone: DeliveryZone | undefined,
  subtotalPesewas: number,
): number {
  if (method === 'pickup') return 0;
  if (!zone) throw new Error('A delivery zone is required for delivery orders');
  if (qualifiesForFreeDelivery(subtotalPesewas)) return 0;
  return zone.feePesewas;
}

export function amountToFreeDelivery(subtotalPesewas: number): number {
  return Math.max(0, FREE_DELIVERY_THRESHOLD_PESEWAS - subtotalPesewas);
}
