import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Category, Medicine } from '../types';
import { categories, seedMedicines } from '../data/seed';
import { safeStorage, SCHEMA_VERSION } from '../lib/storage';

interface CatalogueState {
  medicines: Medicine[];
  categories: Category[];
  upsertMedicine: (m: Medicine) => void;
  setActive: (id: string, active: boolean) => void;
  restock: (id: string, qty: number) => void;
  deleteMedicine: (id: string) => void;
  replaceMedicines: (meds: Medicine[]) => void;
}

export const useCatalogueStore = create<CatalogueState>()(
  persist(
    (set) => ({
      medicines: seedMedicines(),
      categories,
      upsertMedicine: (m) =>
        set((s) => ({
          medicines: s.medicines.some((x) => x.id === m.id)
            ? s.medicines.map((x) => (x.id === m.id ? m : x))
            : [...s.medicines, m],
        })),
      setActive: (id, active) => set((s) => ({ medicines: s.medicines.map((m) => (m.id === id ? { ...m, active } : m)) })),
      restock: (id, qty) =>
        set((s) => ({
          medicines: s.medicines.map((m) => (m.id === id ? { ...m, stock: m.stock + Math.max(0, Math.floor(qty)) } : m)),
        })),
      deleteMedicine: (id) =>
        set((s) => ({
          medicines: s.medicines
            .filter((m) => m.id !== id)
            .map((m) => (m.alternativeIds.includes(id) ? { ...m, alternativeIds: m.alternativeIds.filter((a) => a !== id) } : m)),
        })),
      replaceMedicines: (medicines) => set({ medicines }),
    }),
    { name: 'group1:catalogue', version: SCHEMA_VERSION, storage: createJSONStorage(() => safeStorage) },
  ),
);

export function useMedicine(id: string | undefined): Medicine | undefined {
  return useCatalogueStore((s) => s.medicines.find((m) => m.id === id));
}
