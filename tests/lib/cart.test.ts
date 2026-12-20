import { addToCart, cartCount, cartHasRx, cartSubtotal, clampQty, maxQtyFor, mergeCarts, revalidateCart, setCartQty } from '../../src/lib/cart';
import { NOW, med } from '../fixtures';

const a = med({ id: 'a', pricePesewas: 1500, stock: 50 });
const b = med({ id: 'b', pricePesewas: 4500, stock: 3, requiresPrescription: true, maxQtyPerOrder: 2 });
const meds = [a, b];

describe('cart', () => {
  it('computes totals and counts', () => {
    const items = [{ medicineId: 'a', qty: 2 }, { medicineId: 'b', qty: 1 }];
    expect(cartSubtotal(items, meds)).toBe(7500);
    expect(cartCount(items)).toBe(3);
  });

  it('caps qty by stock, maxQtyPerOrder and default 10', () => {
    expect(maxQtyFor(a)).toBe(10);
    expect(maxQtyFor(b)).toBe(2);
    expect(maxQtyFor(med({ stock: 4 }))).toBe(4);
    expect(clampQty(b, 5)).toBe(2);
    let items = addToCart([], a, 7);
    items = addToCart(items, a, 7);
    expect(items).toEqual([{ medicineId: 'a', qty: 10 }]);
    expect(setCartQty(items, a, 0)).toEqual([]);
  });

  it('does not add out-of-stock items', () => {
    expect(addToCart([], med({ id: 'z', stock: 0 }), 1)).toEqual([]);
  });

  it('detects Rx items', () => {
    expect(cartHasRx([{ medicineId: 'a', qty: 1 }], meds)).toBe(false);
    expect(cartHasRx([{ medicineId: 'a', qty: 1 }, { medicineId: 'b', qty: 1 }], meds)).toBe(true);
  });

  it('revalidates when stock drops or items become unavailable', () => {
    const items = [
      { medicineId: 'a', qty: 8 },
      { medicineId: 'b', qty: 2 },
      { medicineId: 'c', qty: 1 },
      { medicineId: 'd', qty: 1 },
      { medicineId: 'gone', qty: 1 },
    ];
    const now = [
      { ...a, stock: 5 },
      b,
      med({ id: 'c', active: false }),
      med({ id: 'd', expiryDate: '2026-12-01' }),
    ];
    const r = revalidateCart(items, now, NOW);
    expect(r.items).toEqual([{ medicineId: 'a', qty: 5 }, { medicineId: 'b', qty: 2 }]);
    expect(r.changes).toHaveLength(4);
    expect(r.changes[0]).toMatch(/reduced from 8 to 5/);
  });

  it('reports no changes for a valid cart', () => {
    expect(revalidateCart([{ medicineId: 'a', qty: 1 }], meds, NOW).changes).toEqual([]);
  });

  it('merges guest cart into user cart within limits', () => {
    const merged = mergeCarts([{ medicineId: 'b', qty: 1 }], [{ medicineId: 'b', qty: 2 }, { medicineId: 'a', qty: 1 }], meds);
    expect(merged).toEqual([{ medicineId: 'b', qty: 2 }, { medicineId: 'a', qty: 1 }]);
  });
});
