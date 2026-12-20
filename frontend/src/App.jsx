import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ParcelDetail from './pages/ParcelDetail.jsx';
import Alerts from './pages/Alerts.jsx';
import Commands from './pages/Commands.jsx';
import Profile from './pages/Profile.jsx';
import Users from './pages/admin/Users.jsx';
import Devices from './pages/admin/Devices.jsx';
import Parcels from './pages/admin/Parcels.jsx';
import Stats from './pages/admin/Stats.jsx';
import Audit from './pages/admin/Audit.jsx';

function Protected({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Chargement...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/parcels/:id" element={<ParcelDetail />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/commands" element={<Commands />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin/users" element={<Protected admin><Users /></Protected>} />
        <Route path="/admin/devices" element={<Protected admin><Devices /></Protected>} />
        <Route path="/admin/parcels" element={<Protected admin><Parcels /></Protected>} />
        <Route path="/admin/stats" element={<Protected admin><Stats /></Protected>} />
        <Route path="/admin/audit" element={<Protected admin><Audit /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
