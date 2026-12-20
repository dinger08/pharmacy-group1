import { create } from 'zustand';
import type { CartItem, Medicine } from '../types';
import { addToCart, mergeCarts, setCartQty } from '../lib/cart';
import { readJSON, removeItem, writeItem } from '../lib/storage';
import { useAuthStore } from './authStore';
import { useCatalogueStore } from './catalogueStore';

/** Carts are stored per user: group1:cart:<userId|guest>. */
export const cartKey = (owner: string) => `group1:cart:${owner}`;

interface CartState {
  owner: string;
  items: CartItem[];
  add: (med: Medicine, qty?: number) => void;
  setQty: (med: Medicine, qty: number) => void;
  remove: (medicineId: string) => void;
  replace: (items: CartItem[]) => void;
  clear: () => void;
  /** Switch to a user's cart (or guest). Logging in merges the guest cart into the user's cart. */
  switchOwner: (userId: string | null) => void;
  reload: () => void;
}

const initialOwner = useAuthStore.getState().currentUserId ?? 'guest';

export const useCartStore = create<CartState>((set, get) => ({
  owner: initialOwner,
  items: readJSON<CartItem[]>(cartKey(initialOwner), []),
  add: (med, qty = 1) => set((s) => ({ items: addToCart(s.items, med, qty) })),
  setQty: (med, qty) => set((s) => ({ items: setCartQty(s.items, med, qty) })),
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.medicineId !== id) })),
  replace: (items) => set({ items }),
  clear: () => set({ items: [] }),
  switchOwner: (userId) => {
    const next = userId ?? 'guest';
    const { owner, items } = get();
    if (next === owner) return;
    let nextItems = readJSON<CartItem[]>(cartKey(next), []);
    if (owner === 'guest' && next !== 'guest' && items.length > 0) {
      nextItems = mergeCarts(nextItems, items, useCatalogueStore.getState().medicines);
      removeItem(cartKey('guest'));
    }
    set({ owner: next, items: nextItems });
  },
  reload: () => set({ items: readJSON<CartItem[]>(cartKey(get().owner), []) }),
}));

useCartStore.subscribe((s, prev) => {
  if (s.items !== prev.items || s.owner !== prev.owner) writeItem(cartKey(s.owner), JSON.stringify(s.items));
});

// Keep the cart owner in sync with login/logout.
useAuthStore.subscribe((s, prev) => {
  if (s.currentUserId !== prev.currentUserId) useCartStore.getState().switchOwner(s.currentUserId);
});
