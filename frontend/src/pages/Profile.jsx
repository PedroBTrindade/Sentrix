import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useTheme } from '../theme.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  return (
    <div>
      <h2>Perfil</h2>
      <div className="card"><b>{user.name}</b><div className="mut">{user.email}</div></div>
      <div className="card row">
        <div><b>Aparência</b><div className="mut">{theme === 'dark' ? 'Modo escuro (padrão)' : 'Modo claro'}</div></div>
        <button onClick={toggle}>{theme === 'dark' ? '☀ Claro' : '☾ Escuro'}</button>
      </div>
      <button className="main" onClick={() => { logout(); nav('/login', { replace: true }); }}>Sair da conta</button>
    </div>
  );
}
