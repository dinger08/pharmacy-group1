import { daysUntilExpiry, InsufficientStockError, isExpired, isExpiringSoon, isLowStock, isOutOfStock, reserveStock, restoreStock, stockAlerts } from '../../src/lib/stock';
import { NOW, med } from '../fixtures';

describe('stock', () => {
  const meds = [med({ id: 'a', stock: 5 }), med({ id: 'b', stock: 2 })];

  it('reserves stock', () => {
    const r = reserveStock(meds, [{ medicineId: 'a', qty: 3 }, { medicineId: 'b', qty: 2 }]);
    expect(r.map((m) => m.stock)).toEqual([2, 0]);
    expect(meds[0].stock).toBe(5); // pure
  });

  it('refuses to over-reserve and changes nothing', () => {
    expect(() => reserveStock(meds, [{ medicineId: 'a', qty: 1 }, { medicineId: 'b', qty: 3 }])).toThrow(InsufficientStockError);
    expect(() => reserveStock(meds, [{ medicineId: 'nope', qty: 1 }])).toThrow(InsufficientStockError);
  });

  it('sums duplicate lines when reserving', () => {
    expect(() => reserveStock(meds, [{ medicineId: 'b', qty: 2 }, { medicineId: 'b', qty: 1 }])).toThrow();
  });

  it('restores stock', () => {
    expect(restoreStock(meds, [{ medicineId: 'a', qty: 3 }]).map((m) => m.stock)).toEqual([8, 2]);
  });

  it('detects low and out of stock using the threshold', () => {
    expect(isLowStock(med({ stock: 10, lowStockThreshold: 10 }))).toBe(true);
    expect(isLowStock(med({ stock: 11, lowStockThreshold: 10 }))).toBe(false);
    expect(isLowStock(med({ stock: 0 }))).toBe(false);
    expect(isOutOfStock(med({ stock: 0 }))).toBe(true);
  });

  it('detects expiry within 90 days and expired', () => {
    // NOW = 2026-12-20 10:00 UTC
    expect(isExpired(med({ expiryDate: '2026-12-19' }), NOW)).toBe(true);
    expect(isExpired(med({ expiryDate: '2026-12-20' }), NOW)).toBe(false); // valid until end of day
    expect(daysUntilExpiry(med({ expiryDate: '2027-03-20' }), NOW)).toBe(90);
    expect(isExpiringSoon(med({ expiryDate: '2027-03-20' }), NOW)).toBe(true);
    expect(isExpiringSoon(med({ expiryDate: '2027-03-21' }), NOW)).toBe(false);
    expect(isExpiringSoon(med({ expiryDate: '2026-12-19' }), NOW)).toBe(false); // expired, not "soon"
  });

  it('builds alerts', () => {
    const a = stockAlerts(
      [med({ id: 'out', stock: 0 }), med({ id: 'low', stock: 3 }), med({ id: 'soon', expiryDate: '2027-01-10' }), med({ id: 'exp', expiryDate: '2026-01-01' })],
      NOW,
    );
    expect(a.outOfStock.map((m) => m.id)).toEqual(['out']);
    expect(a.lowStock.map((m) => m.id)).toEqual(['low']);
    expect(a.expiringSoon.map((m) => m.id)).toEqual(['soon']);
    expect(a.expired.map((m) => m.id)).toEqual(['exp']);
  });
});
