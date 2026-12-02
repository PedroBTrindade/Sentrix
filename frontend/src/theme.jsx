import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useTheme = () => useContext(Ctx);

const read = () => { try { return localStorage.getItem('sx_theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#060a14' : '#F1FFF5');
    try { localStorage.setItem('sx_theme', theme); } catch { /* ignore */ }
  }, [theme]);
  const toggle = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));
  return <Ctx.Provider value={{ theme, toggle }}>{children}</Ctx.Provider>;
}
