import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../auth.jsx';
import { useTheme } from '../theme.jsx';

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const { user, login, signup: doSignup, guest } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', pass: '', pass2: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = k => e => { setF({ ...f, [k]: e.target.value }); setErr(''); };

  if (user) return <Navigate to="/" replace />;

  const run = async fn => {
    setBusy(true); setErr('');
    try { await fn(); nav('/', { replace: true }); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const submit = e => {
    e.preventDefault();
    const email = f.email.trim();
    if (signup) {
      if (!f.name.trim() || !email.includes('@')) return setErr('Preencha nome e e-mail válidos.');
      if (f.pass.length < 6) return setErr('A senha precisa ter ao menos 6 caracteres.');
      if (f.pass !== f.pass2) return setErr('As senhas não conferem.');
      return run(() => doSignup(f.name.trim(), email, f.pass));
    }
    if (!email || !f.pass) return setErr('Preencha e-mail e senha.');
    run(() => login(email, f.pass));
  };

  return (
    <div className="auth">
      <div className="right">
        <button type="button" className="chip" onClick={toggle}>{theme === 'dark' ? '☀ Modo claro' : '☾ Modo escuro'}</button>
      </div>
      <div className="logo-wrap"><Logo /></div>
      <p className="mut center">{signup ? 'Criar sua conta' : 'Controle de acesso inteligente'}</p>

      <form className="card" onSubmit={submit} noValidate>
        {signup && <>
          <label htmlFor="name">NOME COMPLETO</label>
          <input id="name" value={f.name} onChange={set('name')} placeholder="Seu nome" autoComplete="name" />
        </>}
        <label htmlFor="email">E-MAIL</label>
        <input id="email" type="email" value={f.email} onChange={set('email')} placeholder="seu@email.com" autoComplete="email" />
        <label htmlFor="pass">SENHA</label>
        <input id="pass" type="password" value={f.pass} onChange={set('pass')} placeholder="••••••" autoComplete={signup ? 'new-password' : 'current-password'} />
        {signup && <>
          <label htmlFor="pass2">CONFIRMAR SENHA</label>
          <input id="pass2" type="password" value={f.pass2} onChange={set('pass2')} placeholder="••••••" autoComplete="new-password" />
        </>}
        {err && <div className="err" role="alert">{err}</div>}
        <button className="main" type="submit" disabled={busy}>{busy ? 'Aguarde…' : signup ? 'Criar conta' : 'Entrar'}</button>
        <p className="mut center">
          {signup ? 'Já tem conta? ' : 'Não tem conta? '}
          <Link to={signup ? '/login' : '/cadastro'}>{signup ? 'Fazer login' : 'Criar conta'}</Link>
        </p>
      </form>

      {!signup && (
        <div className="card">
          <div className="mut" style={{ marginBottom: 10 }}>Conta de teste: demo@sentrix.com / 123456</div>
          <button className="full" disabled={busy} onClick={() => run(guest)}>Acesso demonstração (sem login)</button>
          {busy && <div className="mut" style={{ marginTop: 8 }}>O servidor gratuito pode levar alguns segundos para acordar…</div>}
        </div>
      )}
    </div>
  );
}
