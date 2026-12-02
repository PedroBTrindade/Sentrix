import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const id = useRef(0);
  const notify = useCallback((type, text) => {
    const k = ++id.current;
    setList(l => [...l.slice(-3), { k, type, text }]);
    setTimeout(() => setList(l => l.filter(x => x.k !== k)), 5000);
  }, []);
  return (
    <Ctx.Provider value={notify}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map(t => <div key={t.k} className={'toast ' + t.type}>{t.text}</div>)}
      </div>
    </Ctx.Provider>
  );
}
