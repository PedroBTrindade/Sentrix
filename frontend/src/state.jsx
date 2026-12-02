import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { useToast } from './toast.jsx';

const Ctx = createContext(null);
export const useEstado = () => useContext(Ctx);

const SEEN_KEY = 'sx_seen_alert';
const readSeen = () => { try { return Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { return 0; } };

/** Busca /api/estado a cada 1,5 s. O servidor calcula bateria e auto-trava na leitura. */
export function EstadoProvider({ children }) {
  const notify = useToast();
  const [doors, setDoors] = useState([]);
  const [events, setEvents] = useState([]);
  const [ready, setReady] = useState(false);
  const [offset, setOffset] = useState(0); // relógio do servidor - relógio local
  const [seen, setSeenState] = useState(readSeen);
  const lastEvent = useRef(null);
  const epoch = useRef(0); // muda a cada início/fim de ação: descarta leituras que começaram antes

  const refresh = useCallback(async () => {
    const mine = epoch.current;
    try {
      const e = await api('/estado');
      if (mine !== epoch.current) return; // resposta velha, uma ação aconteceu no meio
      setOffset(e.now - Date.now());
      setDoors(e.doors);
      setEvents(e.events);
      setReady(true);
      // Toast para alertas novos (o primeiro carregamento só marca o ponto de partida).
      const top = e.events.length ? e.events[0].id : 0;
      if (lastEvent.current !== null) {
        e.events.filter(x => x.id > lastEvent.current && x.alert).reverse()
          .forEach(x => notify(x.type === 'danger' ? 'danger' : x.type === 'warn' ? 'warn' : 'ok', x.text));
      }
      lastEvent.current = Math.max(lastEvent.current ?? 0, top);
    } catch { /* 401 é tratado no api.js; falha de rede tenta de novo no próximo ciclo */ }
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

  const alerts = events.filter(e => e.alert);
  const unread = alerts.filter(a => a.id > seen).length;
  const markSeen = useCallback(() => {
    const top = alerts.length ? alerts[0].id : 0;
    if (top > seen) { setSeenState(top); try { localStorage.setItem(SEEN_KEY, String(top)); } catch { /* ignore */ } }
  }, [alerts, seen]);

  return <Ctx.Provider value={{ doors, events, alerts, unread, markSeen, ready, offset, refresh, mutate, patchDoor }}>{children}</Ctx.Provider>;
}
