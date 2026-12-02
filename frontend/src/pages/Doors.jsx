import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useEstado } from '../state.jsx';
import { useToast } from '../toast.jsx';
import { api } from '../api.js';
import { doorText, LOW } from '../util.js';

const DEMO_CODE = 'ESC-4821';

export default function Doors() {
  const { user } = useAuth();
  const { doors, ready, failed, refresh } = useEstado();
  const notify = useToast();
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => { setAdding(false); setCode(''); setErr(''); };
  const register = async e => {
    e.preventDefault();
    if (!code.trim()) return setErr('Informe o código da tranca.');
    setBusy(true);
    try {
      const r = await api('/portas', { method: 'POST', body: { code } });
      notify('ok', r.name + ' cadastrada com sucesso!');
      close(); refresh();
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <h2>Minhas Portas</h2>
      <p className="mut" style={{ marginTop: -6 }}>Bem-vindo de volta, {user.name}</p>

      {!ready && !failed && <div className="card mut">Carregando portas…</div>}
      {!ready && failed && <div className="card err">Não foi possível carregar as portas. O servidor pode estar iniciando ou com erro; tentando de novo…</div>}
      {ready && doors.length === 0 && <div className="card mut">Nenhuma porta cadastrada. Adicione uma abaixo.</div>}

      {doors.map(d => (
        <div key={d.id} className="card row">
          <div>
            <b>{d.locked ? '🔒' : '🔓'} {d.name}</b>
            <div className="mut">{d.place} · <span style={{ color: 'var(--ok)' }}>Online</span> · {doorText(d)}</div>
            <div className="mut">{d.noPower ? '🚫 Sem energia' : d.emerg ? '⚡ Emergência' : '🔌 Rede'} · {d.bat}%</div>
            <div className="bar slim"><i className={d.bat <= LOW ? 'low' : ''} style={{ width: d.bat + '%' }} /></div>
          </div>
          <Link className="btn" to={'/portas/' + d.id}>Abrir simulação</Link>
        </div>
      ))}

      {adding ? (
        <form className="card" onSubmit={register}>
          <b>Adicionar porta</b>
          <p className="mut">Digite o código da tranca (letras e números). Cada tranca tem um código próprio, impresso nela.</p>
          <div className="banner warn">Código para a demonstração: <b>{DEMO_CODE}</b></div>
          <input value={code} onChange={e => { setCode(e.target.value); setErr(''); }} placeholder="Ex.: ESC-4821" autoFocus />
          {err && <div className="err" role="alert">{err}</div>}
          <div className="row">
            <button type="button" onClick={close}>Cancelar</button>
            <button className="main" style={{ flex: 1 }} type="submit" disabled={busy}>{busy ? 'Cadastrando…' : 'Cadastrar'}</button>
          </div>
        </form>
      ) : (
        <button className="full dashed" onClick={() => setAdding(true)}>+ Adicionar Porta</button>
      )}
      <div className="mut center" style={{ marginTop: 12 }}>MODO DEMONSTRAÇÃO · tranca simulada</div>
    </div>
  );
}
