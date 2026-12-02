import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Banners from '../components/Banners.jsx';
import DoorScene from '../components/DoorScene.jsx';
import { useEstado } from '../state.jsx';
import { useToast } from '../toast.jsx';
import { api } from '../api.js';
import { doorText, fmtTime, LOW } from '../util.js';

export default function Simulation() {
  const { id } = useParams();
  const nav = useNavigate();
  const notify = useToast();
  const { doors, events, ready, offset, mutate, patchDoor } = useEstado();
  const door = doors.find(d => String(d.id) === id);

  const [shaking, setShaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slider, setSlider] = useState(null); // valor local enquanto a pessoa arrasta
  const [now, setNow] = useState(Date.now());

  // Relógio local para a contagem regressiva do "Destravar 5 s".
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, []);

  if (!ready) return <div className="card mut">Carregando…</div>;
  if (!door) return <Navigate to="/" replace />;

  const act = async (path, body, method = 'POST') => {
    setBusy(true);
    try { return await mutate(() => api(path, { method, body })); }
    catch (e) { notify('danger', e.message); }
    finally { setBusy(false); }
  };
  const base = '/portas/' + door.id;

  // A tela reage na hora (sem esperar a rede); o servidor confirma em seguida.
  const clickDoor = () => {
    if (door.locked && !door.open) setShaking(true);
    else patchDoor(door.id, { open: !door.open });
    act(base + '/porta');
  };
  const toggleLock = () => {
    if (!door.noPower && !(door.open && !door.locked)) patchDoor(door.id, { locked: !door.locked, until: null });
    act(base + '/trancar', { locked: !door.locked });
  };
  const remaining = door.until ? Math.max(0, Math.ceil((door.until - (now + offset)) / 1000)) : 0;
  const bat = slider ?? door.bat;
  const log = events.filter(e => e.doorId === door.id).slice(0, 8);

  const remove = async () => {
    if (!window.confirm(`Remover "${door.name}" da sua conta?`)) return;
    const r = await act(base, undefined, 'DELETE');
    if (r) { notify('ok', door.name + ' removida.'); nav('/', { replace: true }); }
  };

  return (
    <div>
      <h2>Simulação da porta</h2>
      {doors.length > 1 && (
        <div className="tabs">
          {doors.map(d => <Link key={d.id} to={'/portas/' + d.id} className={'tab' + (d.id === door.id ? ' on' : '')}>{d.name}</Link>)}
        </div>
      )}
      <Banners doors={[door]} />

      <div className="card">
        <div className="mut center" style={{ marginTop: 0 }}>{door.name} · {door.place}</div>
        <DoorScene door={door} shaking={shaking} onShakeEnd={() => setShaking(false)} onClick={clickDoor} />
        <div className="floor" />
        <div className="status">{door.noPower ? 'Sem energia' : doorText(door)}</div>
        <p className="mut center" style={{ margin: '0 0 12px' }}>
          {door.locked && !door.open ? 'Porta trancada: clique nela para testar.' : 'Clique na porta para abrir ou fechar.'}
        </p>
        <button className="main" disabled={busy} onClick={toggleLock}>
          {door.locked ? '🔓 Destrancar' : '🔒 Trancar'}
        </button>
        {door.open && <p className="mut">Feche a porta antes de trancar.</p>}
        <button className="full" style={{ marginTop: 10 }} disabled={busy || door.open} onClick={() => act(base + '/abrir')}>
          {remaining > 0 ? `Destravada: trava em ${remaining} s` : 'Destravar por 5 s (aproximação)'}
        </button>
      </div>

      <div className="card">
        <div className="row"><b>Energia</b><span className="chip">{door.emerg ? '⚡ Emergência' : '🔌 Rede elétrica'}</span></div>
        <div className="bar"><i className={bat <= LOW ? 'low' : ''} style={{ width: bat + '%' }} /></div>
        <div className="mut">Bateria: {bat}%{door.emerg ? ' (descarregando)' : bat < 100 ? ' (carregando)' : ''}</div>
        <input
          type="range" min="0" max="100" value={bat} aria-label="Nível da bateria"
          onChange={e => setSlider(+e.target.value)}
          onPointerUp={async () => { const v = slider; if (v !== null) { await act(base + '/energia', { bat: v }); setSlider(null); } }}
          onKeyUp={async () => { const v = slider; if (v !== null) { await act(base + '/energia', { bat: v }); setSlider(null); } }}
        />
        <button className="full" disabled={busy} onClick={() => act(base + '/energia', { emerg: !door.emerg })}>
          {door.emerg ? 'Restaurar energia da rede' : 'Simular queda de energia'}
        </button>
      </div>

      <div className="card">
        <b>Histórico</b>
        {log.length ? (
          <ul className="log">
            {log.map(l => <li key={l.id}><span className="mut">{fmtTime(l.createdAt)} · </span>{l.text}</li>)}
          </ul>
        ) : <div className="mut">Nenhum evento ainda.</div>}
      </div>

      <button className="full danger-btn" disabled={busy} onClick={remove}>Remover esta porta</button>
    </div>
  );
}
