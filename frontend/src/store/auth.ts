import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Role, User } from '@/types';

interface AuthState {
  token: string | null;
  user: User | null;
  setSession: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'inmomind-auth' },
  ),
);

export function homeForRole(role?: Role): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'OWNER') return '/owner';
  return '/app';
}
