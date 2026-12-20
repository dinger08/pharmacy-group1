import { amountToFreeDelivery, deliveryFee, FREE_DELIVERY_THRESHOLD_PESEWAS, qualifiesForFreeDelivery } from '../../src/lib/delivery';
import zones from '../../src/data/deliveryZones.json';
import type { DeliveryZone } from '../../src/types';

const z = zones as DeliveryZone[];
const zone = (id: string) => z.find((x) => x.id === id)!;

describe('delivery', () => {
  it('has the 5 Accra zones with their fees', () => {
    expect(z.map((x) => x.feePesewas)).toEqual([1500, 2000, 2500, 3500, 4000]);
  });

  it('charges the zone fee below the threshold', () => {
    expect(deliveryFee('delivery', zone('east-legon'), 10000)).toBe(1500);
    expect(deliveryFee('delivery', zone('kasoa-weija'), 29999)).toBe(4000);
  });

  it('is free at exactly GH₵ 300 and above', () => {
    expect(FREE_DELIVERY_THRESHOLD_PESEWAS).toBe(30000);
    expect(qualifiesForFreeDelivery(29999)).toBe(false);
    expect(qualifiesForFreeDelivery(30000)).toBe(true);
    expect(deliveryFee('delivery', zone('spintex-tema'), 30000)).toBe(0);
    expect(deliveryFee('delivery', zone('spintex-tema'), 45000)).toBe(0);
  });

  it('pickup is always free', () => {
    expect(deliveryFee('pickup', undefined, 100)).toBe(0);
    expect(deliveryFee('pickup', zone('kasoa-weija'), 100)).toBe(0);
  });

  it('requires a zone for delivery', () => {
    expect(() => deliveryFee('delivery', undefined, 100)).toThrow();
  });

  it('computes amount left to free delivery', () => {
    expect(amountToFreeDelivery(25000)).toBe(5000);
    expect(amountToFreeDelivery(35000)).toBe(0);
  });
});
