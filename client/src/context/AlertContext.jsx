import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { alertsApi } from '../api/endpoints';
import { useAuth } from './AuthContext';

const AlertContext = createContext(null);
export const useAlerts = () => useContext(AlertContext);

// Notification bell data: latest alerts + unread count, refreshed every 45 seconds.
export function AlertProvider({ children }) {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    if (!user) { setAlerts([]); setUnread(0); return; }
    try { const d = await alertsApi.list(); setAlerts(d.alerts); setUnread(d.unread); } catch (_) { /* ignore transient errors */ }
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return undefined;
    const t = setInterval(load, 45000);
    return () => clearInterval(t);
  }, [load, user]);

  const markRead = async (id) => {
    setAlerts((a) => a.map((x) => (x._id === id ? { ...x, isRead: true } : x)));
    setUnread((n) => Math.max(0, n - 1));
    try { await alertsApi.read(id); } catch (_) { load(); }
  };
  const markAllRead = async () => {
    setAlerts((a) => a.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    try { await alertsApi.readAll(); } catch (_) { load(); }
  };

  return <AlertContext.Provider value={{ alerts, unread, reload: load, markRead, markAllRead }}>{children}</AlertContext.Provider>;
}
