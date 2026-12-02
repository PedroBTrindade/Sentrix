import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from './Logo.jsx';
import Banners from './Banners.jsx';
import { useTheme } from '../theme.jsx';
import { EstadoProvider, useEstado } from '../state.jsx';

function Shell() {
  const { theme, toggle } = useTheme();
  const { doors, unread, failed, ready } = useEstado();
  const loc = useLocation();
  const first = doors[0];
  const minBat = doors.length ? Math.min(...doors.map(d => d.bat)) : null;
  const emerg = doors.some(d => d.emerg);
  const simTo = first ? '/portas/' + first.id : '/';
  const simActive = loc.pathname.startsWith('/portas/');

  return (
    <>
      <div className="top">
        <Logo />
        <div className="top-actions">
          <button className="chip" onClick={toggle} aria-label="Alternar tema">{theme === 'dark' ? '☀' : '☾'}</button>
          {minBat !== null && <span className="chip">{(emerg ? '⚡ ' : '🔋 ') + minBat + '%'}</span>}
        </div>
      </div>
      <main>
        {ready && failed && <div className="banner bad">⚠️ Não foi possível atualizar os dados do servidor. Tentando de novo…</div>}
        <Banners doors={doors} />
        <Outlet />
      </main>
      <nav className="nav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'on' : '')}>🛡 Portas</NavLink>
        <NavLink to={simTo} className={() => (simActive ? 'on' : '')}>🚪 Simulação</NavLink>
        <NavLink to="/alertas" className={({ isActive }) => (isActive ? 'on' : '')}>🔔 Alertas{unread > 0 && !loc.pathname.startsWith('/alertas') ? ` (${unread})` : ''}</NavLink>
        <NavLink to="/perfil" className={({ isActive }) => (isActive ? 'on' : '')}>👤 Perfil</NavLink>
      </nav>
    </>
  );
}

export default function Layout() {
  return <EstadoProvider><Shell /></EstadoProvider>;
}
