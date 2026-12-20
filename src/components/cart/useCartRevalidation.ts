import { useEffect, useRef } from 'react';
import { revalidateCart } from '../../lib/cart';
import { useCartStore } from '../../store/cartStore';
import { useCatalogueStore } from '../../store/catalogueStore';
import { toast } from '../../store/uiStore';

/** Re-check the cart against current stock once when a page opens; toasts what changed. */
export function useCartRevalidation() {
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const { items, replace } = useCartStore.getState();
    const r = revalidateCart(items, useCatalogueStore.getState().medicines);
    if (r.changes.length > 0) {
      replace(r.items);
      r.changes.forEach((c) => toast(c, 'warning', 8000));
    }
  }, []);
}
