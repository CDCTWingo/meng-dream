'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

interface UserInfo {
  id: number;
  nickname: string;
  avatar: string;
  balance: number;
  xiakeUserId?: number;
}

interface AuthContextType {
  user: UserInfo | null;
  token: string | null;
  loading: boolean;
  login: (sessionKey: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  login: async () => false,
  logout: () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // 从 localStorage 恢复
  useEffect(() => {
    const savedToken = localStorage.getItem('meng_token');
    if (savedToken) {
      setToken(savedToken);
      // 验证并获取用户信息
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then(r => r.json())
        .then(data => {
          if (data.user) {
            setUser(data.user);
          } else {
            localStorage.removeItem('meng_token');
            setToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem('meng_token');
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // 处理 URL 中的 session_key
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionKey = params.get('session_key');
    if (sessionKey && !token) {
      login(sessionKey).then(() => {
        // 清理 URL 中的 session_key
        const url = new URL(window.location.href);
        url.searchParams.delete('session_key');
        window.history.replaceState({}, '', url.toString());
      });
    }
  }, []);

  const login = useCallback(async (sessionKey: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_key: sessionKey }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        return false;
      }
      localStorage.setItem('meng_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch {
      return false;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      }
    } catch {}
  }, [token]);

  const logout = useCallback(() => {
    localStorage.removeItem('meng_token');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
