'use client';

import { useEffect, useState } from 'react';

export const CHRONOKAT_AUTH_STORAGE_KEY = 'chronokat:auth-state';

export interface ChronokatAuthState {
  isAuthenticated: boolean;
  displayName: string;
  email: string;
  cpf: string;
  age: string;
  updatedAt: string;
}

export const EMPTY_CHRONOKAT_AUTH: ChronokatAuthState = {
  isAuthenticated: false,
  displayName: '',
  email: '',
  cpf: '',
  age: '',
  updatedAt: '',
};

export function loadChronokatAuth(): ChronokatAuthState {
  if (typeof window === 'undefined') return EMPTY_CHRONOKAT_AUTH;

  try {
    const raw = localStorage.getItem(CHRONOKAT_AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_CHRONOKAT_AUTH;
    const parsed = JSON.parse(raw) as Partial<ChronokatAuthState>;
    return {
      isAuthenticated: !!parsed.isAuthenticated,
      displayName: parsed.displayName ?? '',
      email: parsed.email ?? '',
      cpf: parsed.cpf ?? '',
      age: parsed.age ?? '',
      updatedAt: parsed.updatedAt ?? '',
    };
  } catch {
    return EMPTY_CHRONOKAT_AUTH;
  }
}

export function saveChronokatAuth(auth: Omit<ChronokatAuthState, 'updatedAt'>) {
  if (typeof window === 'undefined') return;

  const next: ChronokatAuthState = {
    ...auth,
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(CHRONOKAT_AUTH_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: CHRONOKAT_AUTH_STORAGE_KEY }));
}

export function clearChronokatAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CHRONOKAT_AUTH_STORAGE_KEY);
  window.dispatchEvent(new StorageEvent('storage', { key: CHRONOKAT_AUTH_STORAGE_KEY }));
}

export function useChronokatAuth() {
  const [auth, setAuth] = useState<ChronokatAuthState>(EMPTY_CHRONOKAT_AUTH);

  useEffect(() => {
    const sync = () => setAuth(loadChronokatAuth());
    sync();

    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);

    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  return {
    auth,
    refreshAuth: () => setAuth(loadChronokatAuth()),
    login: (next: Omit<ChronokatAuthState, 'updatedAt'>) => {
      saveChronokatAuth(next);
      setAuth(loadChronokatAuth());
    },
    logout: () => {
      clearChronokatAuth();
      setAuth(EMPTY_CHRONOKAT_AUTH);
    },
  };
}
