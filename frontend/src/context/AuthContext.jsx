import { createContext, useContext, useState, useCallback } from 'react';
import { api, clearToken, setToken } from '../api/client';
import { authenticate } from '../api/auth';
import { DEMO_MODE } from '../config/runtime';
import { MOCK_USERS } from '../data/mockData';

const AuthContext = createContext(null);
const AUTH_STORAGE_KEY = 'gmu.auth.user';

function loadStoredUser() {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || !parsed.role) return null;
    const { password: _password, ...safeUser } = parsed;
    return safeUser;
  } catch {
    return null;
  }
}

function storeUser(user) {
  if (typeof window === 'undefined') return;
  try {
    const { password: _password, ...safeUser } = user;
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safeUser));
  } catch {
    return;
  }
}

function clearStoredUser() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    return;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [showWelcome, setShowWelcome] = useState(false);

  const login = useCallback(async (identifier, password) => {
    const result = await authenticate({
      identifier,
      password,
      demoMode: DEMO_MODE,
      demoUsers: MOCK_USERS,
      request: async (id, secret) => {
        const response = await api.post('/auth/login', {
          identifier: String(id ?? '').trim(),
          password: secret,
        });
        return { user: response?.user, token: response?.token };
      },
    });

    if (!result.success) {
      clearToken();
      clearStoredUser();
      setUser(null);
      return { success: false, error: result.error };
    }

    if (result.token) {
      setToken(result.token);
    } else {
      clearToken();
    }
    setUser(result.user);
    storeUser(result.user);
    setShowWelcome(true);
    return { success: true, user: result.user, demo: result.demo };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      clearToken();
    }
    clearToken();
    clearStoredUser();
    setUser(null);
    setShowWelcome(false);
  }, []);

  const setWelcomeShown = useCallback((value) => {
    setShowWelcome(value);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: Boolean(user),
      showWelcome,
      login,
      logout,
      setWelcomeShown,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
