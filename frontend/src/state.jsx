import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { useToast } from './toast.jsx';

const Ctx = createContext(null);
export const useEstado = () => useContext(Ctx);

const SEEN_KEY = 'sx_seen_alert';
const readSeen = () => { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; } };
const toastType = t => (t === 'danger' || t === 'suspeita' ? 'danger' : t === 'warn' ? 'warn' : 'ok');

/** Busca /api/estado a cada 1,5 s. O servidor calcula bateria, auto-trava e dispara os alertas. */
export function EstadoProvider({ children }) {
  const notify = useToast();
  const [doors, setDoors] = useState([]);
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0); // relógio do servidor - relógio local
  const [seen, setSeenState] = useState(readSeen);
  const lastAlert = useRef(null);
  const epoch = useRef(0); // muda a cada início/fim de ação: descarta leituras que começaram antes

  const refresh = useCallback(async () => {
    const mine = epoch.current;
    try {
      const e = await api('/estado');
      if (mine !== epoch.current) return; // resposta velha, uma ação aconteceu no meio
      setOffset(e.now - Date.now());
      setDoors(e.doors);
      setEvents(e.events);
      setAlerts(e.alerts);
      setReady(true);
      setFailed(false);
      // Toast para cada alerta novo (o primeiro carregamento só marca o ponto de partida).
      const top = e.alerts.length ? e.alerts[0].id : 0;
      if (lastAlert.current !== null) {
        e.alerts.filter(x => x.id > lastAlert.current).reverse().forEach(x => notify(toastType(x.type), x.text));
      }
      lastAlert.current = Math.max(lastAlert.current ?? 0, top);
    } catch { if (mine === epoch.current) setFailed(true); /* 401 é tratado no api.js; tenta de novo no próximo ciclo */ }
  }, [notify]);

  /** Roda uma ação (POST/DELETE) e depois ressincroniza com o servidor, mesmo se der erro. */
  const mutate = useCallback(async fn => {
    epoch.current++;
    try { return await fn(); }
    finally { epoch.current++; await refresh(); }
  }, [refresh]);

  /** Atualização otimista: a tela responde na hora; o refresh seguinte confirma ou desfaz. */
  const patchDoor = useCallback((id, patch) => setDoors(ds => ds.map(d => (d.id === id ? { ...d, ...patch } : d))), []);

  useEffect(() => {
    refresh();
    const i = setInterval(refresh, 1500);
    return () => clearInterval(i);
  }, [refresh]);

  const unread = alerts.filter(a => a.id > seen).length;
  const topAlert = alerts.length ? alerts[0].id : 0;
  const markSeen = useCallback(() => {
    if (topAlert > seen) { setSeenState(topAlert); try { localStorage.setItem(SEEN_KEY, String(topAlert)); } catch { /* ignore */ } }
  }, [topAlert, seen]);

  return <Ctx.Provider value={{ doors, events, alerts, unread, markSeen, ready, failed, offset, refresh, mutate, patchDoor }}>{children}</Ctx.Provider>;
}
