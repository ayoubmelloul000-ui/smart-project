import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ouvert, setOuvert] = useState(false);

  function deconnexion() {
    logout();
    navigate('/login');
  }

  const lien = (to, texte) => (
    <NavLink to={to} end={to === '/'} onClick={() => setOuvert(false)}>
      {texte}
    </NavLink>
  );

  return (
    <div>
      <header className="navbar">
        <span className="logo">Smart Irrigation</span>
        <button className="menu-btn" onClick={() => setOuvert(!ouvert)}>
          Menu
        </button>
        <nav className={ouvert ? 'open' : ''}>
          {lien('/', 'Tableau de bord')}
          {lien('/alerts', 'Alertes')}
          {lien('/commands', 'Commandes')}
          {user.role === 'ADMIN' && (
            <>
              {lien('/admin/parcels', 'Parcelles')}
              {lien('/admin/devices', 'Equipements')}
              {lien('/admin/users', 'Utilisateurs')}
              {lien('/admin/stats', 'Statistiques')}
              {lien('/admin/audit', 'Audit')}
            </>
          )}
          {lien('/profile', 'Profil')}
          <button className="btn-small" onClick={deconnexion}>
            Deconnexion ({user.role})
          </button>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
