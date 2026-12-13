'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Customer } from './types';
import { api, clearToken, getToken, setToken } from './api';

interface AuthContextValue {
  customer: Customer | null;
  loading: boolean;
  login: (token: string, customer: Customer) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!getToken()) {
      setCustomer(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.me();
      setCustomer(me);
    } catch {
      clearToken();
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // One-time session check against the token kept in localStorage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, []);

  const login = (token: string, c: Customer) => {
    setToken(token);
    setCustomer(c);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Even if the server call fails, drop the local session.
    }
    clearToken();
    setCustomer(null);
  };

  return (
    <AuthContext.Provider value={{ customer, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
