import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [timeoutMin, setTimeoutMin] = useState(15);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(null);
  const lastActivity = useRef(Date.now());
  const lastPing = useRef(Date.now());

  const applySession = (data) => {
    setUser(data.user);
    setPermissions(data.permissions);
    setTimeoutMin(data.sessionTimeoutMinutes);
  };

  const clearSession = useCallback((msg = '') => {
    localStorage.removeItem('token');
    setUser(null);
    setPermissions({});
    setNotice(msg);
  }, []);

  const refreshMe = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    applySession(data);
  }, []);

  const logout = useCallback(async (msg = '') => {
    try { await api.post('/auth/logout'); } catch { /* session may already be gone */ }
    clearSession(msg);
  }, [clearSession]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    lastActivity.current = Date.now();
    lastPing.current = Date.now();
    setNotice('');
    applySession(data);
  };

  // On page load: if a token exists, get the user + latest permissions
  useEffect(() => {
    if (!localStorage.getItem('token')) { setLoading(false); return; }
    refreshMe().catch(() => clearSession()).finally(() => setLoading(false));
  }, [refreshMe, clearSession]);

  // When the server returns 401 anywhere, log out with its message
  useEffect(() => {
    const handler = (e) => clearSession(e.detail || 'Your session has ended. Please log in again.');
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, [clearSession]);

  // SESSION TIMEOUT: track activity, count down, auto-logout
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const mark = () => { lastActivity.current = Date.now(); };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, mark));

    const timer = setInterval(() => {
      const idleMs = Date.now() - lastActivity.current;
      const left = Math.ceil((timeoutMin * 60 * 1000 - idleMs) / 1000);
      setSecondsLeft(left);

      if (left <= 0) {
        logout('Session timed out due to inactivity.');
        return;
      }
      // While the user is active: every 30s refresh permissions + keep the server session alive
      if (Date.now() - lastPing.current > 30000 && idleMs < 30000) {
        lastPing.current = Date.now();
        refreshMe().catch(() => {});
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, mark));
      clearInterval(timer);
    };
  }, [userId, timeoutMin, logout, refreshMe]);

  const can = (page, action = 'view') => !!permissions?.[page]?.[action];

  return (
    <AuthContext.Provider value={{ user, permissions, loading, notice, secondsLeft, login, logout, refreshMe, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);