'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { clearSession, getAccessToken, getStoredUser, setSession, type StoredUser } from './tokens';

interface AuthResponse {
  user: StoredUser;
  accessToken: string;
  refreshToken: string;
}

interface AuthContextValue {
  user: StoredUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
}

interface AuthState {
  isLoading: boolean;
  user: StoredUser | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ isLoading: true, user: null });

  useEffect(() => {
    // Hydrating from localStorage, which doesn't exist during SSR — this one-time
    // sync-on-mount is exactly the case react-hooks/set-state-in-effect can't tell
    // apart from an avoidable derived-state effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ isLoading: false, user: getAccessToken() ? getStoredUser() : null });
  }, []);

  async function login(email: string, password: string) {
    const data = await api.post<AuthResponse>('/auth/login', { email, password });
    setSession(data.accessToken, data.refreshToken, data.user);
    setState({ isLoading: false, user: data.user });
  }

  async function signup(email: string, password: string, fullName: string) {
    const data = await api.post<AuthResponse>('/auth/signup', { email, password, fullName });
    setSession(data.accessToken, data.refreshToken, data.user);
    setState({ isLoading: false, user: data.user });
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // best-effort — clear local session regardless
    }
    clearSession();
    setState({ isLoading: false, user: null });
  }

  return (
    <AuthContext.Provider value={{ user: state.user, isLoading: state.isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
