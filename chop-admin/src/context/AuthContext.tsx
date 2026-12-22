import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { login, getMe } from '../api/auth';
import { setToken, getToken } from '../api/client';
import type { User } from '../types';

type AuthContextType = {
  user: User | null;
  loading: boolean;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
  isVendor: boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setUser(null);
      return;
    }
    try {
      const profile = await getMe();
      setUser(profile);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const doLogin = useCallback(async (email: string, password: string) => {
    const { accessToken, user: loggedInUser } = await login({ email, password });
    setToken(accessToken);
    setUser(loggedInUser);
    window.location.replace(
      loggedInUser.role === 'RESTAURANT_OWNER' || loggedInUser.role === 'RESTAURANT_MANAGER'
        ? '/vendor'
        : '/admin',
    );
  }, []);

  const doLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    window.location.replace('/login');
  }, []);

  const isAdmin = !!user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
  const isVendor = !!user && (user.role === 'RESTAURANT_OWNER' || user.role === 'RESTAURANT_MANAGER');

  const value: AuthContextType = {
    user,
    loading,
    ready: !loading,
    login: doLogin,
    logout: doLogout,
    isAdmin,
    isVendor,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
