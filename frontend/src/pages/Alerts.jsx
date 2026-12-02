import { useEffect, useState } from 'react';
import Banners from '../components/Banners.jsx';
import { useEstado } from '../state.jsx';
import { useToast } from '../toast.jsx';
import { api } from '../api.js';
import { fmtDay, fmtTime, ICON } from '../util.js';

export default function Alerts() {
  const { doors, events, alerts, markSeen, refresh } = useEstado();
  const notify = useToast();
  const [all, setAll] = useState(false);
  const list = all ? events : alerts;

  // Ao ver a aba, tudo que chegou conta como lido.
  useEffect(() => { markSeen(); }, [markSeen]);

  const clear = async () => {
    try { await api('/alertas', { method: 'DELETE' }); await refresh(); }
    catch (e) { notify('danger', e.message); }
  };

  return (
    <div>
      <div className="row">
        <h2>{all ? 'Atividade' : 'Alertas'}</h2>
        {alerts.length > 0 && <button onClick={clear}>Limpar alertas</button>}
      </div>
      <div className="tabs">
        <button className={'tab' + (!all ? ' on' : '')} onClick={() => setAll(false)}>Alertas</button>
        <button className={'tab' + (all ? ' on' : '')} onClick={() => setAll(true)}>Toda atividade</button>
      </div>
      <Banners doors={doors} />
      {list.length ? list.map(a => (
        <div key={a.id} className={'card alert ' + (a.type === 'tentativa' || a.type === 'info' ? '' : a.type)}>
          <div>{(ICON[a.type] || '🔔') + ' '}<b>{a.text}</b></div>
          <div className="mut">{fmtDay(a.createdAt)} {fmtTime(a.createdAt)}{a.door ? ' · ' + a.door : ''}</div>
        </div>
      )) : (
        <div className="card mut">
          {all ? 'Nenhuma atividade ainda.' : 'Nenhum alerta por enquanto. Na aba Simulação, clique várias vezes na porta trancada, simule uma queda de energia ou deixe a bateria baixar.'}
        </div>
      )}
    </div>
  );
}
