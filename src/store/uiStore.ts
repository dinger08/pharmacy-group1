import { create } from 'zustand';
import { setStorageErrorHandler } from '../lib/storage';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';
export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface UiState {
  toasts: Toast[];
  toast: (message: string, kind?: ToastKind, ms?: number) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useUiStore = create<UiState>((set, get) => ({
  toasts: [],
  toast: (message, kind = 'info', ms = 5000) => {
    // Avoid stacking identical messages.
    if (get().toasts.some((t) => t.message === message)) return;
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts, { id, kind, message }] }));
    if (ms > 0) setTimeout(() => get().dismiss(id), ms);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (message: string, kind?: ToastKind, ms?: number) => useUiStore.getState().toast(message, kind, ms);

setStorageErrorHandler((m) => toast(m, 'error', 8000));
