import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Auth from './pages/Auth.jsx';
import Doors from './pages/Doors.jsx';
import Simulation from './pages/Simulation.jsx';
import Alerts from './pages/Alerts.jsx';
import Profile from './pages/Profile.jsx';
import { useAuth } from './auth.jsx';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="mut center" style={{ padding: 40 }}>Carregando…</div>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/cadastro" element={<Auth mode="signup" />} />
        <Route element={<Protected />}>
          <Route element={<Layout />}>
            <Route index element={<Doors />} />
            <Route path="portas/:id" element={<Simulation />} />
            <Route path="alertas" element={<Alerts />} />
            <Route path="perfil" element={<Profile />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
