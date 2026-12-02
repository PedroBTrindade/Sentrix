import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!getToken());

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  // Valida o token salvo ao abrir o app.
  useEffect(() => {
    if (!getToken()) return;
    api('/me').then(setUser).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  // Qualquer 401 da API derruba a sessão.
  useEffect(() => {
    window.addEventListener('sx:unauthorized', logout);
    return () => window.removeEventListener('sx:unauthorized', logout);
  }, [logout]);

  const enter = res => { setToken(res.token); setUser(res.user); };
  const login = async (email, pass) => enter(await api('/login', { method: 'POST', body: { email, pass } }));
  const signup = async (name, email, pass) => enter(await api('/cadastro', { method: 'POST', body: { name, email, pass } }));
  const guest = async () => enter(await api('/visitante', { method: 'POST' }));

  return <Ctx.Provider value={{ user, loading, login, signup, guest, logout }}>{children}</Ctx.Provider>;
}
