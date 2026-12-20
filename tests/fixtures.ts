import type { Medicine, Order } from '../src/types';

export const NOW = new Date('2026-12-20T10:00:00.000Z'); // a Sunday

export function med(overrides: Partial<Medicine> = {}): Medicine {
  return {
    id: 'm1',
    brandName: 'Panadol',
    genericName: 'Paracetamol',
    strength: '500 mg',
    form: 'tablet',
    packSize: '24 tablets',
    categoryId: 'pain-fever',
    requiresPrescription: false,
    pricePesewas: 1500,
    stock: 50,
    lowStockThreshold: 10,
    expiryDate: '2028-01-31',
    manufacturer: 'Test',
    uses: [],
    dosageGuide: '',
    sideEffects: [],
    warnings: [],
    symptomTags: ['headache', 'fever'],
    alternativeIds: [],
    active: true,
    ...overrides,
  };
}

export function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 'G1-261220-0001',
    userId: 'u1',
    lines: [{ medicineId: 'm1', nameSnapshot: 'Panadol 500 mg', unitPricePesewas: 1500, qty: 2, requiresPrescription: false }],
    fulfilment: 'delivery',
    deliveryZoneId: 'east-legon',
    subtotalPesewas: 3000,
    deliveryFeePesewas: 1500,
    totalPesewas: 4500,
    payment: { method: 'momo', status: 'paid' },
    status: 'CONFIRMED',
    history: [{ status: 'CONFIRMED', at: NOW.toISOString(), by: 'system' }],
    createdAt: NOW.toISOString(),
    ...overrides,
  };
}
