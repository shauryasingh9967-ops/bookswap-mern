import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/endpoints';
import { setAccessToken, refreshSession, setSessionExpiredHandler } from '../api/http';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know whether a session exists

  // On first load try to restore the session from the httpOnly refresh cookie.
  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    refreshSession().then((d) => setUser(d.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const handleAuth = (data) => { setAccessToken(data.accessToken); setUser(data.user); return data.user; };
  const login = useCallback(async (body) => handleAuth(await authApi.login(body)), []);
  const register = useCallback(async (body) => handleAuth(await authApi.register(body)), []);
  const logout = useCallback(async () => {
    try { await authApi.logout(); } finally { setAccessToken(null); setUser(null); }
  }, []);
  const updateProfile = useCallback(async (body) => { const d = await authApi.updateMe(body); setUser(d.user); return d.user; }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}
