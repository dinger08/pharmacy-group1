import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { User } from '../types';
import { demoUsers } from '../data/seed';
import { generateId } from '../lib/ids';
import { safeStorage, SCHEMA_VERSION } from '../lib/storage';
import { validateGhanaPhone } from '../lib/phone';

interface AuthState {
  users: User[];
  currentUserId: string | null;
  login: (userId: string) => void;
  logout: () => void;
  /** Demo registration: name, email and phone only (no password). */
  register: (input: { name: string; email: string; phone: string }) => User;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: demoUsers,
      currentUserId: null,
      login: (userId) => set({ currentUserId: userId }),
      logout: () => set({ currentUserId: null }),
      register: ({ name, email, phone }) => {
        const n = name.trim();
        const e = email.trim().toLowerCase();
        if (n.length < 2) throw new Error('Please enter your full name.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('Please enter a valid email address.');
        if (get().users.some((u) => u.email.toLowerCase() === e)) throw new Error('An account with that email already exists. Use quick login instead.');
        const p = validateGhanaPhone(phone);
        if (!p.valid) throw new Error(p.error);
        const user: User = { id: generateId('u'), role: 'customer', name: n, email: e, phone: p.normalized, createdAt: new Date().toISOString() };
        set((s) => ({ users: [...s.users, user], currentUserId: user.id }));
        return user;
      },
    }),
    { name: 'group1:auth', version: SCHEMA_VERSION, storage: createJSONStorage(() => safeStorage) },
  ),
);

export function useCurrentUser(): User | null {
  return useAuthStore((s) => s.users.find((u) => u.id === s.currentUserId) ?? null);
}

export function getCurrentUser(): User | null {
  const s = useAuthStore.getState();
  return s.users.find((u) => u.id === s.currentUserId) ?? null;
}
