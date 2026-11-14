import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY, USER_KEY, setUnauthorizedHandler } from '../lib/api';
import { AuthContext } from './auth-context';

function readCachedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readCachedUser() : null));
  const [ready, setReady] = useState(!localStorage.getItem(TOKEN_KEY));

  const saveSession = useCallback((token, u) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('ct_tracking');
    setUser(null);
  }, []);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  // Re-validate the stored token on page load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then((res) => saveSession(null, res.data.user))
      .catch((err) => {
        if (err.response?.status === 401 || err.response?.status === 403) logout();
      })
      .finally(() => setReady(true));
  }, [saveSession, logout]);

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  }, [saveSession]);

  const register = useCallback(async (form) => {
    const res = await api.post('/auth/register', form);
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  }, [saveSession]);

  const updateUser = useCallback((u) => saveSession(null, u), [saveSession]);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateUser }),
    [user, ready, login, register, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
