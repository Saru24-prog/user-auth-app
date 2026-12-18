import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { PAGES } from './config';
import Login from './pages/Login';
import Layout from './components/Layout';
import PageView from './pages/PageView';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// After login: go to the first page this user can view
function Home() {
  const { can, user } = useAuth();
  const first = PAGES.find((p) => can(p, 'view'));
  if (first) return <Navigate to={`/pages/${first}`} replace />;
  if (user.role === 'admin') return <Navigate to="/admin/users" replace />;
  return <p>You don't have access to any pages yet. Please contact your admin.</p>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="pages/:page" element={<PageView />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}